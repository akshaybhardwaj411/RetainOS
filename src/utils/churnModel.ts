import { Customer, RiskLevel } from '../types/retention';

export interface ChurnFeatureVector {
  daysInactive: number;
  openTickets: number;
  wauDrop: number; // positive = drop severity (e.g. -64% -> 64)
  lowAdoption: number; // 100 - coreFeatureAdoptionPercent
  lowUtilization: number; // 100 - licenseUtilizationPercent
  valueRiskLog: number; // normalized log ARR factor
}

export interface FeatureContribution {
  key: keyof ChurnFeatureVector;
  label: string;
  rawValue: string;
  weight: number;
  contribution: number; // log-odds contribution
  impactPercent: number; // normalized % share of risk push
  direction: 'increases-risk' | 'reduces-risk';
}

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  rocAuc: number;
  sampleCount: number;
  positiveCount: number;
  confusionMatrix: {
    tp: number;
    fp: number;
    tn: number;
    fn: number;
  };
  lossHistory: number[];
}

export interface ChurnModelState {
  algorithm: string;
  version: string;
  trainedAt: string;
  trainingSource: 'Trained on Workspace Dataset';
  bias: number;
  weights: Record<keyof ChurnFeatureVector, number>;
  means: Record<keyof ChurnFeatureVector, number>;
  stds: Record<keyof ChurnFeatureVector, number>;
  metrics: ModelMetrics;
}

export const FEATURE_LABELS: Record<keyof ChurnFeatureVector, string> = {
  daysInactive: 'Days Inactive',
  openTickets: 'Open Support Tickets',
  wauDrop: 'Usage Velocity Drop',
  lowAdoption: 'Feature Adoption Gap',
  lowUtilization: 'License Underutilization',
  valueRiskLog: 'Contract Exposure Factor',
};

/**
 * Uncalibrated behavioral scoring coefficients used only to assign an initial
 * risk estimate when the user has not yet trained the Logistic Regression model
 * on their own dataset. No fake evaluation metrics are stored or exposed.
 */
const HEURISTIC_SCORING_CONFIG: {
  bias: number;
  weights: Record<keyof ChurnFeatureVector, number>;
  means: Record<keyof ChurnFeatureVector, number>;
  stds: Record<keyof ChurnFeatureVector, number>;
} = {
  bias: -0.35,
  weights: {
    daysInactive: 1.42,
    openTickets: 1.18,
    wauDrop: 0.94,
    lowAdoption: 0.72,
    lowUtilization: 0.56,
    valueRiskLog: 0.18,
  },
  means: {
    daysInactive: 15,
    openTickets: 1.2,
    wauDrop: 12,
    lowAdoption: 42,
    lowUtilization: 38,
    valueRiskLog: 10.4,
  },
  stds: {
    daysInactive: 14,
    openTickets: 1.3,
    wauDrop: 28,
    lowAdoption: 22,
    lowUtilization: 24,
    valueRiskLog: 0.9,
  },
};

function sigmoid(z: number): number {
  const clamped = Math.max(-18, Math.min(18, z));
  return 1 / (1 + Math.exp(-clamped));
}

export function extractFeaturesFromInputs(input: {
  daysInactive: number;
  openTickets: number;
  wauChangePercent: number;
  coreFeatureAdoptionPercent: number;
  licenseUtilizationPercent: number;
  arr: number;
}): ChurnFeatureVector {
  return {
    daysInactive: Math.max(0, Math.min(180, input.daysInactive)),
    openTickets: Math.max(0, Math.min(20, input.openTickets)),
    wauDrop: Math.max(-50, Math.min(100, -input.wauChangePercent)),
    lowAdoption: Math.max(0, Math.min(100, 100 - input.coreFeatureAdoptionPercent)),
    lowUtilization: Math.max(0, Math.min(100, 100 - input.licenseUtilizationPercent)),
    valueRiskLog: Math.log(Math.max(1000, input.arr)),
  };
}

export function extractCustomerFeatures(customer: Customer): ChurnFeatureVector {
  return extractFeaturesFromInputs({
    daysInactive: customer.usage?.daysInactive ?? 0,
    openTickets: customer.supportTickets?.filter((t) => t.status !== 'resolved').length ?? 0,
    wauChangePercent: customer.usage?.wauChangePercent ?? 0,
    coreFeatureAdoptionPercent: customer.usage?.coreFeatureAdoptionPercent ?? 60,
    licenseUtilizationPercent: customer.usage?.licenseUtilizationPercent ?? 65,
    arr: customer.customerValue || customer.subscription?.arr || 12000,
  });
}

export function predictChurnFromFeatures(
  features: ChurnFeatureVector,
  model: ChurnModelState | null,
  criticalCutoff = 80,
  atRiskCutoff = 50
): {
  probability: number;
  riskLevel: RiskLevel;
  logOdds: number;
  contributions: FeatureContribution[];
} {
  const params = model ?? HEURISTIC_SCORING_CONFIG;
  const keys = Object.keys(params.weights) as (keyof ChurnFeatureVector)[];
  let z = params.bias;

  const rawContribs: Array<{
    key: keyof ChurnFeatureVector;
    contribution: number;
    rawValue: string;
    weight: number;
  }> = [];

  for (const key of keys) {
    const std = params.stds[key] || 1;
    const norm = (features[key] - params.means[key]) / std;
    const contrib = params.weights[key] * norm;
    z += contrib;

    let rawValue = '';
    if (key === 'daysInactive') rawValue = `${Math.round(features[key])} days`;
    else if (key === 'openTickets') rawValue = `${Math.round(features[key])} open`;
    else if (key === 'wauDrop') {
      const wauChange = Math.round(-features[key]);
      rawValue = `${wauChange > 0 ? '+' : ''}${wauChange}% WAU`;
    } else if (key === 'lowAdoption') rawValue = `${Math.round(100 - features[key])}% adopted`;
    else if (key === 'lowUtilization') rawValue = `${Math.round(100 - features[key])}% seats used`;
    else rawValue = `${Math.round(Math.exp(features[key])).toLocaleString()} ARR`;

    rawContribs.push({
      key,
      contribution: contrib,
      rawValue,
      weight: params.weights[key],
    });
  }

  const probFloat = sigmoid(z);
  const probability = Math.max(4, Math.min(97, Math.round(probFloat * 100)));

  let riskLevel: RiskLevel = 'healthy';
  if (probability >= criticalCutoff) riskLevel = 'critical';
  else if (probability >= atRiskCutoff) riskLevel = 'at-risk';
  else if (probability >= 30) riskLevel = 'monitor';

  const totalAbs = rawContribs.reduce((s, item) => s + Math.abs(item.contribution), 0) || 1;
  const contributions: FeatureContribution[] = rawContribs
    .map((item) => ({
      key: item.key,
      label: FEATURE_LABELS[item.key],
      rawValue: item.rawValue,
      weight: item.weight,
      contribution: Number(item.contribution.toFixed(3)),
      impactPercent: Math.round((Math.abs(item.contribution) / totalAbs) * 100),
      direction: (item.contribution >= 0 ? 'increases-risk' : 'reduces-risk') as
        | 'increases-risk'
        | 'reduces-risk',
    }))
    .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));

  return {
    probability,
    riskLevel,
    logOdds: Number(z.toFixed(3)),
    contributions,
  };
}

export function predictCustomerChurn(
  customer: Customer,
  model: ChurnModelState | null,
  criticalCutoff = 80,
  atRiskCutoff = 50
) {
  const features = extractCustomerFeatures(customer);
  return predictChurnFromFeatures(features, model, criticalCutoff, atRiskCutoff);
}

/**
 * Trains an L2-regularized Logistic Regression classifier via Gradient Descent
 * solely on the user's active dataset and evaluates Accuracy, Precision, Recall,
 * F1, ROC-AUC, and Confusion Matrix from that dataset.
 */
export function trainChurnModelOnDataset(
  customers: Customer[],
  atRiskCutoff = 50,
  epochs = 140,
  learningRate = 0.25,
  l2Lambda = 0.015
): ChurnModelState | null {
  if (customers.length < 4) {
    return null;
  }

  // Cap training sample to keep browser instant even on 25k CSV rows
  const sample = customers.length > 2500 ? customers.slice(0, 2500) : customers;
  const keys = Object.keys(FEATURE_LABELS) as (keyof ChurnFeatureVector)[];

  const vectors = sample.map((c) => extractCustomerFeatures(c));
  const labels = sample.map((c) => (c.churnProbability >= atRiskCutoff ? 1 : 0));

  const means: Record<keyof ChurnFeatureVector, number> = {
    daysInactive: 0,
    openTickets: 0,
    wauDrop: 0,
    lowAdoption: 0,
    lowUtilization: 0,
    valueRiskLog: 0,
  };
  const stds: Record<keyof ChurnFeatureVector, number> = {
    daysInactive: 1,
    openTickets: 1,
    wauDrop: 1,
    lowAdoption: 1,
    lowUtilization: 1,
    valueRiskLog: 1,
  };

  for (const key of keys) {
    const sum = vectors.reduce((acc, v) => acc + v[key], 0);
    const mean = sum / vectors.length;
    const variance =
      vectors.reduce((acc, v) => acc + Math.pow(v[key] - mean, 2), 0) / vectors.length;
    means[key] = Number(mean.toFixed(3));
    stds[key] = Math.max(0.001, Number(Math.sqrt(variance).toFixed(3)));
  }

  const normalized = vectors.map((v) => {
    const row: Record<keyof ChurnFeatureVector, number> = {
      daysInactive: 0,
      openTickets: 0,
      wauDrop: 0,
      lowAdoption: 0,
      lowUtilization: 0,
      valueRiskLog: 0,
    };
    for (const key of keys) {
      row[key] = (v[key] - means[key]) / stds[key];
    }
    return row;
  });

  // Deterministic 80/20 train/validation split (fallback to full set if tiny)
  const splitIdx = sample.length >= 10 ? Math.floor(sample.length * 0.8) : sample.length;
  const trainX = normalized.slice(0, splitIdx);
  const trainY = labels.slice(0, splitIdx);
  const evalX = sample.length >= 10 ? normalized.slice(splitIdx) : normalized;
  const evalY = sample.length >= 10 ? labels.slice(splitIdx) : labels;

  // Initialize parameters from zero so weights are learned purely from user data
  let bias = 0;
  const weights: Record<keyof ChurnFeatureVector, number> = {
    daysInactive: 0,
    openTickets: 0,
    wauDrop: 0,
    lowAdoption: 0,
    lowUtilization: 0,
    valueRiskLog: 0,
  };
  const lossHistory: number[] = [];
  const n = trainX.length || 1;

  for (let epoch = 0; epoch < epochs; epoch++) {
    let gradBias = 0;
    const gradWeights: Record<keyof ChurnFeatureVector, number> = {
      daysInactive: 0,
      openTickets: 0,
      wauDrop: 0,
      lowAdoption: 0,
      lowUtilization: 0,
      valueRiskLog: 0,
    };
    let totalLoss = 0;

    for (let i = 0; i < n; i++) {
      let z = bias;
      for (const key of keys) {
        z += weights[key] * trainX[i][key];
      }
      const pred = sigmoid(z);
      const y = trainY[i];
      const err = pred - y;

      gradBias += err;
      for (const key of keys) {
        gradWeights[key] += err * trainX[i][key];
      }

      const safePred = Math.max(1e-6, Math.min(1 - 1e-6, pred));
      totalLoss += -(y * Math.log(safePred) + (1 - y) * Math.log(1 - safePred));
    }

    bias -= learningRate * (gradBias / n);
    for (const key of keys) {
      const regTerm = l2Lambda * weights[key];
      weights[key] -= learningRate * (gradWeights[key] / n + regTerm);
    }

    if (epoch === 0 || epoch === 25 || epoch === 50 || epoch === 80 || epoch === 110 || epoch === epochs - 1) {
      lossHistory.push(Number((totalLoss / n).toFixed(3)));
    }
  }

  for (const key of keys) {
    weights[key] = Number(weights[key].toFixed(3));
  }
  bias = Number(bias.toFixed(3));

  // Evaluate on held-out split
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  const evalPairs: Array<{ prob: number; label: number }> = [];

  for (let i = 0; i < evalX.length; i++) {
    let z = bias;
    for (const key of keys) {
      z += weights[key] * evalX[i][key];
    }
    const prob = sigmoid(z);
    const predLabel = prob >= 0.5 ? 1 : 0;
    const actual = evalY[i];
    evalPairs.push({ prob, label: actual });

    if (predLabel === 1 && actual === 1) tp++;
    else if (predLabel === 1 && actual === 0) fp++;
    else if (predLabel === 0 && actual === 0) tn++;
    else fn++;
  }

  const totalEval = evalX.length || 1;
  const accuracy = Number((((tp + tn) / totalEval) * 100).toFixed(1));
  const precision = tp + fp > 0 ? Number(((tp / (tp + fp)) * 100).toFixed(1)) : 0;
  const recall = tp + fn > 0 ? Number(((tp / (tp + fn)) * 100).toFixed(1)) : 0;
  const f1Score =
    precision + recall > 0
      ? Number(((2 * precision * recall) / (precision + recall)).toFixed(1))
      : 0;

  // Compute empirical ROC-AUC via pairwise concordance
  const positives = evalPairs.filter((p) => p.label === 1);
  const negatives = evalPairs.filter((p) => p.label === 0);
  let rocAuc = 0.5;
  if (positives.length > 0 && negatives.length > 0) {
    let concordant = 0;
    for (const pos of positives) {
      for (const neg of negatives) {
        if (pos.prob > neg.prob) concordant += 1;
        else if (pos.prob === neg.prob) concordant += 0.5;
      }
    }
    rocAuc = Number((concordant / (positives.length * negatives.length)).toFixed(2));
  }

  return {
    algorithm: 'L2-Regularized Logistic Regression',
    version: `LR-6F · ${sample.length.toLocaleString()} rows`,
    trainedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    trainingSource: 'Trained on Workspace Dataset',
    bias,
    weights,
    means,
    stds,
    metrics: {
      accuracy,
      precision,
      recall,
      f1Score,
      rocAuc,
      sampleCount: sample.length,
      positiveCount: labels.filter((l) => l === 1).length,
      confusionMatrix: { tp, fp, tn, fn },
      lossHistory,
    },
  };
}
