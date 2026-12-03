import React, { useState, useMemo, useEffect } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { ActionType } from '../../types/retention';
import { predictCustomerChurn } from '../../utils/churnModel';
import {
  Sparkles,
  ChevronDown,
  ArrowRight,
  AlertTriangle,
  TrendingUp,
  RefreshCw,
  BrainCircuit,
  UploadCloud,
  UserPlus,
} from 'lucide-react';

interface AiRiskAnalysis {
  summary: string;
  keyDrivers: string[];
  recommendedIntervention: string;
  confidenceNote?: string;
}

export const AiActionsView: React.FC = () => {
  const {
    customers,
    setSelectedCustomerId,
    selectedCustomer,
    openExecutionStep,
    openOnboarding,
    openAddCustomer,
    setCurrentTab,
    orgSettings,
    churnModel,
  } = useRetention();

  const currency = orgSettings.currency || '$';
  const c = selectedCustomer || customers[0];

  const selectorCustomers = useMemo(() => {
    const top = [...customers]
      .sort((a, b) => b.churnProbability - a.churnProbability)
      .slice(0, 100);
    if (c && !top.some((item) => item.id === c.id)) {
      top.unshift(c);
    }
    return top;
  }, [customers, c?.id]);

  const [chosenActionType, setChosenActionType] = useState<ActionType>(
    c?.recommendedAction.type ?? 'personal-outreach'
  );
  const [showDifferentActionMenu, setShowDifferentActionMenu] = useState(false);

  // On-demand Gemini AI explanation state cached per customer ID
  const [aiCache, setAiCache] = useState<Record<string, AiRiskAnalysis>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    if (!c) return;
    setChosenActionType(c.recommendedAction.type);
    setAiError('');
  }, [c?.id, c?.recommendedAction.type]);

  const mlEvaluation = useMemo(() => {
    if (!c || !churnModel) return null;
    return predictCustomerChurn(
      c,
      churnModel,
      orgSettings.riskThresholdCritical || 80,
      orgSettings.riskThresholdAtRisk || 50
    );
  }, [c, churnModel, orgSettings.riskThresholdCritical, orgSettings.riskThresholdAtRisk]);

  if (!c) {
    return (
      <div className="max-w-3xl mx-auto py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <h1 className="text-lg font-bold text-slate-900">No Customer Dataset Loaded</h1>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Import a customer CSV file or add customer accounts manually to generate AI risk explanations and retention recommendations.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={openOnboarding}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Import Customer CSV</span>
            </button>
            <button
              type="button"
              onClick={openAddCustomer}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5 text-blue-600" />
              <span>Add Customer Manually</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeAiResult = aiCache[c.id];

  const handleAnalyzeWithGemini = async () => {
    setIsAnalyzing(true);
    setAiError('');
    try {
      const res = await fetch('/api/ai/explain-risk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: c.name,
          company: c.company,
          churnProbability: c.churnProbability,
          metrics: {
            arr: c.customerValue,
            daysInactive: c.usage.daysInactive,
            wauChangePercent: c.usage.wauChangePercent,
            coreFeatureAdoptionPercent: c.usage.coreFeatureAdoptionPercent,
            licenseUtilizationPercent: c.usage.licenseUtilizationPercent,
            openTickets: c.supportTickets.filter((t) => t.status !== 'resolved').length,
          },
          riskReasons: c.primaryRiskReasons,
          mlContributions: (mlEvaluation?.contributions || []).slice(0, 4).map((item) => ({
            feature: item.label,
            value: item.rawValue,
            direction: item.direction,
            impactPercent: item.impactPercent,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.message || 'Unable to generate AI risk explanation right now.');
        return;
      }
      setAiCache((prev) => ({ ...prev, [c.id]: data as AiRiskAnalysis }));
    } catch {
      setAiError('Network error while contacting Gemini AI risk service.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const actionOptions: { type: ActionType; label: string; desc: string }[] = [
    {
      type: 'personal-outreach',
      label: 'Personal Outreach',
      desc: 'High-touch 1-on-1 check-in with executive sponsor or key champion.',
    },
    {
      type: 'executive-sponsor-call',
      label: 'Executive Sponsor Call',
      desc: 'VP-to-VP or C-level strategic alignment and relationship reboot.',
    },
    {
      type: 'support-intervention',
      label: 'Support Intervention',
      desc: 'Escalate open technical tickets directly to solutions architects.',
    },
    {
      type: 'retention-offer',
      label: 'Retention Offer & Concession',
      desc: 'Provide targeted renewal discount, extended terms, or seat add-on.',
    },
    {
      type: 'onboarding-workshop',
      label: 'Onboarding Workshop',
      desc: 'Schedule a live workflow enablement and team training session.',
    },
  ];

  const displayedSummary = activeAiResult?.summary || c.aiSummary;
  const displayedDrivers =
    activeAiResult?.keyDrivers && activeAiResult.keyDrivers.length > 0
      ? activeAiResult.keyDrivers
      : c.primaryRiskReasons;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100 mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ML + Gemini AI Advisor</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            AI Action Recommendations
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Combine logistic regression feature weights with on-demand Gemini root-cause analysis.
          </p>
        </div>

        {/* Customer Selector Dropdown */}
        <div className="flex items-center gap-2">
          <label
            htmlFor="select-customer-ai-action"
            className="text-xs font-medium text-slate-500 whitespace-nowrap"
          >
            Customer:
          </label>
          <select
            id="select-customer-ai-action"
            value={c.id}
            onChange={(e) => setSelectedCustomerId(e.target.value)}
            className="text-xs font-semibold bg-white border border-slate-200 rounded-lg py-2 px-3 text-slate-800 shadow-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {selectorCustomers.map((cust) => (
              <option key={cust.id} value={cust.id}>
                {cust.name} ({cust.company}) — {cust.churnProbability}% Risk
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Action Recommendation Card */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {/* Risk Banner */}
        <div className="p-5 sm:p-6 bg-slate-50/70 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-800 text-sm shadow-xs">
              {c.logoText}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">{c.name}</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {c.company} · {currency}
                {c.customerValue.toLocaleString()} ARR
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              id="btn-analyze-risk-gemini"
              type="button"
              disabled={isAnalyzing}
              onClick={handleAnalyzeWithGemini}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 disabled:opacity-60 text-blue-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {isAnalyzing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {isAnalyzing
                  ? 'Analyzing...'
                  : activeAiResult
                  ? 'Refresh AI Analysis'
                  : 'Analyze with Gemini AI'}
              </span>
            </button>

            <div className="text-right tabular-nums">
              <span className="text-[11px] font-medium text-slate-400 block">Churn Probability</span>
              <span className="text-xl font-extrabold text-rose-700">{c.churnProbability}%</span>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                c.riskLevel === 'critical'
                  ? 'bg-rose-100 text-rose-800'
                  : c.riskLevel === 'at-risk'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {c.riskLevel}
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {aiError && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{aiError} Showing baseline account telemetry and ML contributions below.</span>
            </div>
          )}

          {/* Section 1: Why is this customer at risk? */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h3 className="text-sm font-bold text-slate-900">Why this customer is at risk</h3>
              </div>
              {activeAiResult && (
                <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  Live Gemini Analysis
                </span>
              )}
            </div>

            <p className="text-xs text-slate-700 leading-relaxed pl-7">{displayedSummary}</p>

            {activeAiResult?.confidenceNote && (
              <p className="text-[11px] text-slate-500 pl-7">{activeAiResult.confidenceNote}</p>
            )}

            <div className="pl-7 space-y-2 pt-1">
              {displayedDrivers.map((driver, index) => (
                <div
                  key={index}
                  className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
                  <span>{driver}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: ML Feature Attribution */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <BrainCircuit className="w-4 h-4 text-blue-600" />
                  <span>
                    ML Model Feature Attribution ({churnModel ? churnModel.version : 'Model Inactive'})
                  </span>
                </h3>
              </div>
              {mlEvaluation && (
                <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                  Model Score: {mlEvaluation.probability}% · z = {mlEvaluation.logOdds}
                </span>
              )}
            </div>

            {mlEvaluation ? (
              <div className="pl-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5 tabular-nums">
                {mlEvaluation.contributions.slice(0, 4).map((item) => (
                  <div
                    key={item.key}
                    className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">{item.label}</p>
                      <p className="text-[11px] text-slate-500">{item.rawValue}</p>
                    </div>
                    <span
                      className={`font-mono font-semibold ${
                        item.direction === 'increases-risk' ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {item.contribution >= 0 ? '+' : ''}
                      {item.contribution} ({item.impactPercent}%)
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="pl-7">
                <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/60 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
                  <span>ML churn prediction model is currently deleted. Train or restore it to view feature weights.</span>
                  <button
                    type="button"
                    onClick={() => setCurrentTab('risk-center')}
                    className="font-semibold text-blue-700 hover:underline whitespace-nowrap"
                  >
                    Open Risk Center →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Recommended Action & Rationale */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">
                3
              </span>
              <h3 className="text-sm font-bold text-slate-900">Recommended Action</h3>
            </div>

            <div className="pl-7">
              <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-blue-900">
                    {c.recommendedAction.title}
                  </span>
                  <span className="text-xs font-semibold text-blue-700 bg-blue-100 px-2 py-0.5 rounded tabular-nums shrink-0">
                    Est. Success Rate: {c.recommendedAction.successProbability}%
                  </span>
                </div>

                <p className="text-xs text-blue-800 leading-relaxed">
                  <strong>Why this action:</strong>{' '}
                  {activeAiResult?.recommendedIntervention || c.recommendedAction.rationale}
                </p>

                <div className="pt-2 text-xs text-blue-900 flex items-center gap-1.5 font-medium">
                  <TrendingUp className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    <strong>Expected Impact:</strong> {c.recommendedAction.expectedImpact}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Previous Actions */}
          <div className="space-y-2.5 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center">
                4
              </span>
              <h3 className="text-sm font-bold text-slate-900">Previous Actions Taken</h3>
            </div>

            <div className="pl-7">
              {c.pastActions.length === 0 ? (
                <p className="text-xs text-slate-400 bg-slate-50 p-3 rounded-lg border border-slate-100">
                  No previous interventions on record for this account.
                </p>
              ) : (
                <div className="space-y-2">
                  {c.pastActions.map((act) => (
                    <div
                      key={act.id}
                      className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs flex items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-semibold text-slate-800">{act.title}</span>
                        <p className="text-slate-500 text-[11px] mt-0.5">{act.notes}</p>
                      </div>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-medium capitalize shrink-0">
                        {act.outcome}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Action Execution Controls */}
          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative">
              <button
                id="btn-choose-different-action"
                type="button"
                onClick={() => setShowDifferentActionMenu(!showDifferentActionMenu)}
                className="w-full sm:w-auto px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center justify-between gap-2 transition-colors whitespace-nowrap"
              >
                <span>Action: {actionOptions.find((o) => o.type === chosenActionType)?.label}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showDifferentActionMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowDifferentActionMenu(false)}
                  />
                  <div className="absolute left-0 bottom-full mb-1.5 w-72 sm:w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-2 space-y-1">
                    <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 uppercase">
                      Select Intervening Action
                    </div>
                    {actionOptions.map((opt) => (
                      <button
                        key={opt.type}
                        type="button"
                        onClick={() => {
                          setChosenActionType(opt.type);
                          setShowDifferentActionMenu(false);
                        }}
                        className={`w-full p-2 text-left rounded-lg transition-colors text-xs ${
                          chosenActionType === opt.type
                            ? 'bg-blue-50 text-blue-700 font-semibold'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <p>{opt.label}</p>
                        <p className="text-[10px] text-slate-400 font-normal">{opt.desc}</p>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <button
              id="btn-execute-recommended-action"
              type="button"
              onClick={() => openExecutionStep(c, chosenActionType)}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>Execute Action</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
