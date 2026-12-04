import { Customer, RiskLevel } from '../types/retention';
import {
  ChurnModelState,
  extractFeaturesFromInputs,
  predictChurnFromFeatures,
} from './churnModel';
import { deriveRecommendedAction } from './recommendedAction';

export interface ParsedCsvRow {
  name: string;
  company: string;
  email: string;
  industry: string;
  planName: string;
  arr: number;
  daysInactive: number;
  openTickets: number;
  churnProbability?: number;
}

export const MAX_CSV_IMPORT_ROWS = 25000;

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function findHeaderIndex(headers: string[], candidates: string[]): number {
  const normalized = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  for (const candidate of candidates) {
    const exact = normalized.findIndex((h) => h === candidate);
    if (exact !== -1) return exact;
  }
  for (const candidate of candidates) {
    const partial = normalized.findIndex((h) => h.includes(candidate));
    if (partial !== -1) return partial;
  }
  return -1;
}

function parseNumericValue(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  if (!cleaned) return null;
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseChurnSignal(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const lower = raw.trim().toLowerCase();
  if (!lower) return undefined;

  if (lower === 'yes' || lower === 'true' || lower === 'churned' || lower === '1') {
    return 86;
  }
  if (lower === 'no' || lower === 'false' || lower === 'active' || lower === 'retained' || lower === '0') {
    return 18;
  }

  const num = parseNumericValue(raw);
  if (num === null) return undefined;
  if (num > 0 && num < 1) return Math.round(num * 100);
  if (num >= 0 && num <= 100) return Math.round(num);
  return undefined;
}

function parseRowsRange(
  lines: string[],
  headers: string[],
  indices: {
    nameIdx: number;
    companyIdx: number;
    emailIdx: number;
    industryIdx: number;
    planIdx: number;
    arrIdx: number;
    inactiveIdx: number;
    ticketsIdx: number;
    churnIdx: number;
  },
  start: number,
  end: number,
  out: ParsedCsvRow[]
) {
  const {
    nameIdx,
    companyIdx,
    emailIdx,
    industryIdx,
    planIdx,
    arrIdx,
    inactiveIdx,
    ticketsIdx,
    churnIdx,
  } = indices;
  const isMrrHeader = arrIdx !== -1 && /mrr|monthly/i.test(headers[arrIdx]);

  for (let i = start; i < end; i++) {
    const line = lines[i];
    if (!line || !line.trim()) continue;

    const cols = splitCsvLine(line);
    if (cols.every((c) => !c)) continue;

    const rawName = (nameIdx !== -1 ? cols[nameIdx] : cols[0]) || `Customer ${i}`;
    const rawCompany =
      companyIdx !== -1 && companyIdx !== nameIdx && cols[companyIdx]
        ? cols[companyIdx]
        : cols[1] && nameIdx !== 1
        ? cols[1]
        : rawName;
    const rawEmail =
      emailIdx !== -1 && cols[emailIdx]
        ? cols[emailIdx]
        : `contact@${rawCompany.toLowerCase().replace(/[^a-z0-9]/g, '') || 'company'}.com`;
    const rawIndustry = industryIdx !== -1 && cols[industryIdx] ? cols[industryIdx] : 'B2B SaaS';
    const rawPlan = planIdx !== -1 && cols[planIdx] ? cols[planIdx] : 'Growth';

    let arrNum = 24000;
    if (arrIdx !== -1 && cols[arrIdx]) {
      const parsed = parseNumericValue(cols[arrIdx]);
      if (parsed !== null && parsed > 0) {
        arrNum = Math.round(isMrrHeader ? parsed * 12 : parsed);
      }
    }

    let daysInactive = 7;
    if (inactiveIdx !== -1 && cols[inactiveIdx]) {
      const parsedDays = parseNumericValue(cols[inactiveIdx]);
      if (parsedDays !== null && parsedDays >= 0) {
        daysInactive = Math.min(365, Math.round(parsedDays));
      }
    }

    let openTickets = 0;
    if (ticketsIdx !== -1 && cols[ticketsIdx]) {
      const parsedTickets = parseNumericValue(cols[ticketsIdx]);
      if (parsedTickets !== null && parsedTickets >= 0) {
        openTickets = Math.min(50, Math.round(parsedTickets));
      }
    }

    const explicitChurn = churnIdx !== -1 ? parseChurnSignal(cols[churnIdx]) : undefined;

    out.push({
      name: rawName,
      company: rawCompany,
      email: rawEmail,
      industry: rawIndustry,
      planName: rawPlan,
      arr: arrNum,
      daysInactive,
      openTickets,
      churnProbability: explicitChurn,
    });
  }
}

function getHeaderIndices(headers: string[]) {
  return {
    nameIdx: findHeaderIndex(headers, ['customername', 'contactname', 'name', 'accountname', 'customerid', 'customer']),
    companyIdx: findHeaderIndex(headers, ['company', 'organization', 'org', 'account']),
    emailIdx: findHeaderIndex(headers, ['email', 'contactemail', 'mail']),
    industryIdx: findHeaderIndex(headers, ['industry', 'sector', 'vertical', 'geography']),
    planIdx: findHeaderIndex(headers, ['plan', 'tier', 'subscription', 'contract']),
    arrIdx: findHeaderIndex(headers, ['arr', 'annualrecurringrevenue', 'mrr', 'monthlycharges', 'totalcharges', 'balance', 'value', 'revenue', 'amount']),
    inactiveIdx: findHeaderIndex(headers, ['daysinactive', 'inactive', 'lastactive', 'lastlogin', 'recency']),
    ticketsIdx: findHeaderIndex(headers, ['opentickets', 'tickets', 'supportcalls', 'support']),
    churnIdx: findHeaderIndex(headers, ['churnprobability', 'churnrisk', 'churn', 'exited', 'risk']),
  };
}

export function parseCsvText(csvText: string): ParsedCsvRow[] {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]);
  const indices = getHeaderIndices(headers);
  const limit = Math.min(lines.length, MAX_CSV_IMPORT_ROWS + 1);
  const rows: ParsedCsvRow[] = [];

  parseRowsRange(lines, headers, indices, 1, limit, rows);
  return rows;
}

export async function parseCsvTextAsync(
  csvText: string
): Promise<{ rows: ParsedCsvRow[]; totalDetectedRows: number; truncated: boolean }> {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { rows: [], totalDetectedRows: 0, truncated: false };
  }

  const totalDetectedRows = lines.length - 1;
  const truncated = totalDetectedRows > MAX_CSV_IMPORT_ROWS;
  const limit = Math.min(lines.length, MAX_CSV_IMPORT_ROWS + 1);

  const headers = splitCsvLine(lines[0]);
  const indices = getHeaderIndices(headers);
  const rows: ParsedCsvRow[] = [];

  const CHUNK_SIZE = 1500;
  for (let start = 1; start < limit; start += CHUNK_SIZE) {
    const end = Math.min(start + CHUNK_SIZE, limit);
    parseRowsRange(lines, headers, indices, start, end, rows);
    if (end < limit) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  return { rows, totalDetectedRows, truncated };
}

export async function buildCustomersFromCsvRowsAsync(
  rows: ParsedCsvRow[],
  criticalCutoff = 80,
  atRiskCutoff = 50,
  currency = '$',
  model: ChurnModelState | null = null
): Promise<Customer[]> {
  const customers: Customer[] = new Array(rows.length);
  const batchTs = Date.now();
  const CHUNK_SIZE = 1500;

  for (let start = 0; start < rows.length; start += CHUNK_SIZE) {
    const end = Math.min(start + CHUNK_SIZE, rows.length);
    for (let idx = start; idx < end; idx++) {
      customers[idx] = buildSingleCustomer(rows[idx], idx, batchTs, criticalCutoff, atRiskCutoff, currency, model);
    }
    if (end < rows.length) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  return customers;
}

export function buildCustomersFromCsvRows(
  rows: ParsedCsvRow[],
  criticalCutoff = 80,
  atRiskCutoff = 50,
  currency = '$',
  model: ChurnModelState | null = null
): Customer[] {
  const batchTs = Date.now();
  return rows.map((row, idx) =>
    buildSingleCustomer(row, idx, batchTs, criticalCutoff, atRiskCutoff, currency, model)
  );
}

function buildSingleCustomer(
  row: ParsedCsvRow,
  idx: number,
  batchTs: number,
  criticalCutoff: number,
  atRiskCutoff: number,
  currency: string,
  model: ChurnModelState | null
): Customer {
  const wauChangePercent = row.daysInactive > 14 ? -Math.min(72, Math.round(row.daysInactive * 1.4)) : 6;
  const coreFeatureAdoptionPercent = Math.max(18, 88 - row.daysInactive);
  const licenseUtilizationPercent = Math.max(22, 90 - row.daysInactive);

  const features = extractFeaturesFromInputs({
    daysInactive: row.daysInactive,
    openTickets: row.openTickets,
    wauChangePercent,
    coreFeatureAdoptionPercent,
    licenseUtilizationPercent,
    arr: row.arr,
  });
  const mlPrediction = predictChurnFromFeatures(features, model, criticalCutoff, atRiskCutoff);

  let computedScore = mlPrediction.probability;
  if (row.churnProbability !== undefined) {
    if (row.churnProbability >= 50) {
      computedScore = Math.min(96, Math.max(58, Math.round(row.churnProbability + (idx % 23) - 11 + (row.openTickets * 3))));
    } else {
      computedScore = Math.max(12, Math.min(48, Math.round(row.churnProbability + (idx % 19) - 9 + (row.daysInactive / 2))));
    }
  }

  let riskLevel: RiskLevel = 'healthy';
  if (computedScore >= criticalCutoff) riskLevel = 'critical';
  else if (computedScore >= atRiskCutoff) riskLevel = 'at-risk';
  else if (computedScore >= 30) riskLevel = 'monitor';

  const topMlDrivers = mlPrediction.contributions
    .filter((c) => c.direction === 'increases-risk')
    .slice(0, 2)
    .map((c) => `${c.label}: ${c.rawValue} (+${c.impactPercent}% weight)`);

  const reasons: string[] = [];
  if (row.daysInactive >= 14) reasons.push(`Inactive for ${row.daysInactive} days across core workflows`);
  if (row.openTickets > 0) reasons.push(`${row.openTickets} unresolved support ticket${row.openTickets > 1 ? 's' : ''}`);
  if (reasons.length === 0 && topMlDrivers.length > 0 && computedScore >= atRiskCutoff) {
    reasons.push(...topMlDrivers);
  }
  if (reasons.length === 0) {
    reasons.push(
      computedScore >= atRiskCutoff
        ? 'Elevated churn risk signal detected from behavioral metrics'
        : 'Steady usage and healthy account engagement'
    );
  }

  const topDriver = mlPrediction.contributions.find(
    (c) => c.direction === 'increases-risk'
  )?.key;

  const recommendedAction = deriveRecommendedAction({
    name: row.name,
    company: row.company,
    planName: row.planName,
    arr: row.arr,
    currency,
    daysInactive: row.daysInactive,
    openTickets: row.openTickets,
    wauChangePercent,
    coreFeatureAdoptionPercent,
    licenseUtilizationPercent,
    churnProbability: computedScore,
    riskLevel,
    topDriver,
  });

  const initials =
    row.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || 'CU';

  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  const renewalDate = nextYear.toISOString().split('T')[0];
  const startDate = new Date().toISOString().split('T')[0];

  return {
    id: `cust-csv-${batchTs}-${idx}`,
    name: row.name,
    company: row.company,
    logoText: initials,
    contactEmail: row.email,
    contactRole: 'Primary Contact',
    industry: row.industry,
    companySize: '50-200 employees',
    riskLevel,
    churnProbability: computedScore,
    customerValue: row.arr,
    revenueAtRisk: riskLevel === 'healthy' ? 0 : Math.round(row.arr * (computedScore / 100)),
    lastActivityDate: row.daysInactive === 0 ? 'Today' : `${row.daysInactive} days ago`,
    primaryRiskReasons: reasons,
    aiSummary: `${row.company} scored ${computedScore}% churn risk with ${row.daysInactive} days inactive and ${row.openTickets} open tickets.`,
    recommendedAction,
    usage: {
      weeklyActiveUsers: Math.max(2, 24 - Math.floor(row.daysInactive / 2)),
      wauChangePercent,
      daysInactive: row.daysInactive,
      coreFeatureAdoptionPercent,
      licenseUtilizationPercent,
      monthlyLogins: Math.max(4, 95 - row.daysInactive * 2),
      previousMonthLogins: 92,
    },
    subscription: {
      planName: row.planName,
      arr: row.arr,
      currency,
      billingCycle: 'annual',
      status: riskLevel === 'critical' ? 'at-risk' : 'active',
      renewalDate,
      startDate,
      seatsTotal: 25,
      seatsAssigned: Math.max(4, 22 - Math.floor(row.daysInactive / 3)),
    },
    supportTickets: Array.from({ length: Math.min(row.openTickets, 3) }).map((_, tIdx) => ({
      id: `TKT-${1040 + idx * 10 + tIdx}`,
      title: `Open support issue #${tIdx + 1}`,
      severity: riskLevel === 'critical' ? 'urgent' : 'medium',
      status: 'open',
      createdAt: `${Math.max(1, row.daysInactive - 2)} days ago`,
    })),
    timeline: [
      {
        id: `tl-csv-${batchTs}-${idx}`,
        date: 'Today',
        type: 'contract-change',
        title: 'Imported via CSV',
        description: `Account ${row.company} imported and scored at ${computedScore}% churn risk.`,
      },
    ],
    pastActions: [],
  };
}

export const CSV_HEADER_TEMPLATE = `name,company,email,industry,plan,arr,days_inactive,open_tickets\n`;
