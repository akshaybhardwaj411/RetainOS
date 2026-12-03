import React, { useState, useMemo } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { predictCustomerChurn } from '../../utils/churnModel';
import {
  ArrowLeft,
  Sparkles,
  TrendingDown,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  BrainCircuit,
  Pencil,
  Trash2,
} from 'lucide-react';

export const Customer360View: React.FC = () => {
  const {
    selectedCustomer,
    setCurrentTab,
    customer360SubTab,
    setCustomer360SubTab,
    previousTabLabel,
    goBack,
    openExecutionStep,
    viewAiActionsForCustomer,
    openEditCustomer,
    promptDeleteCustomer,
    orgSettings,
    churnModel,
    updateActionOutcome,
  } = useRetention();

  const activeTab = customer360SubTab;
  const setActiveTab = setCustomer360SubTab;
  const [aiExplanation, setAiExplanation] = useState<{
    summary: string;
    keyDrivers: string[];
    recommendedIntervention: string;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const currency = orgSettings.currency || '$';

  const mlPrediction = useMemo(() => {
    if (!selectedCustomer || !churnModel) return null;
    return predictCustomerChurn(
      selectedCustomer,
      churnModel,
      orgSettings.riskThresholdCritical || 80,
      orgSettings.riskThresholdAtRisk || 50
    );
  }, [selectedCustomer, churnModel, orgSettings.riskThresholdCritical, orgSettings.riskThresholdAtRisk]);

  if (!selectedCustomer) {
    return (
      <div className="p-8 text-center text-slate-500">
        <p>No customer selected.</p>
        <button
          type="button"
          onClick={() => setCurrentTab('customers')}
          className="mt-3 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg"
        >
          Return to Customer Directory
        </button>
      </div>
    );
  }

  const c = selectedCustomer;
  const isCritical = c.riskLevel === 'critical';

  const handleGenerateRiskExplanation = async () => {
    setAiLoading(true);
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
          },
          riskReasons: c.primaryRiskReasons,
          mlContributions: mlPrediction?.contributions.slice(0, 4),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.message || 'Unable to generate AI risk explanation.');
        return;
      }
      setAiExplanation(data);
    } catch {
      setAiError('Network error while contacting Gemini AI risk service.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          id="btn-back-to-customers"
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            {previousTabLabel && previousTabLabel !== 'Customer 360'
              ? `Back to ${previousTabLabel}`
              : 'Back'}
          </span>
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => openEditCustomer(c)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-xs whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5 text-slate-500" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => promptDeleteCustomer(c)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors shadow-xs whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
            <span>Delete</span>
          </button>
          <button
            id="btn-360-ai-actions"
            type="button"
            onClick={() => viewAiActionsForCustomer(c.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-xs whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>AI Recommendation</span>
          </button>
          <button
            id="btn-360-take-action"
            type="button"
            onClick={() => openExecutionStep(c)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-xs whitespace-nowrap"
          >
            <span>Execute Action</span>
          </button>
        </div>
      </div>

      {/* Customer Summary Header Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-base font-bold text-slate-800 shrink-0">
              {c.logoText}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900">{c.name}</h1>
                <span className="text-xs text-slate-500">· {c.company}</span>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full tabular-nums ${
                    isCritical
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : c.riskLevel === 'at-risk'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {c.churnProbability}% Churn Risk ({c.riskLevel.toUpperCase()})
                </span>
              </div>

              <p className="text-xs text-slate-500 mt-1">
                {c.contactRole} · <span className="text-slate-600 font-medium">{c.contactEmail}</span> ·{' '}
                {c.industry}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 lg:gap-6 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 tabular-nums">
            <div>
              <span className="text-[11px] font-medium text-slate-400 block">Account Value</span>
              <span className="text-base font-bold text-slate-900">
                {currency}
                {c.customerValue.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-400 block">Plan</span>
              <span className="text-sm font-semibold text-slate-800">{c.subscription.planName}</span>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-400 block">Renewal Date</span>
              <span className="text-sm font-semibold text-slate-800">{c.subscription.renewalDate}</span>
            </div>
          </div>
        </div>

        {/* 4 Clean Tabs */}
        <div className="flex items-center gap-1 border-t border-slate-100 mt-5 pt-3 overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'usage-risk', label: 'Usage & Risk Factors' },
            { id: 'support-timeline', label: `Support & Timeline (${c.supportTickets.length})` },
            { id: 'past-actions', label: `Actions Taken (${c.pastActions.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              id={`tab-360-${tab.id}`}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-50 text-blue-700 border border-blue-200/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs font-medium text-slate-400">Account Status</span>
              <p className="text-lg font-bold text-slate-900 mt-1 capitalize">{c.riskLevel}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Last active: {c.lastActivityDate}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs font-medium text-slate-400">Churn Probability</span>
              <p className="text-lg font-bold text-rose-700 mt-1">{c.churnProbability}%</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {churnModel ? churnModel.algorithm : 'ML Model Inactive'}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs font-medium text-slate-400">Annual Value</span>
              <p className="text-lg font-bold text-slate-900 mt-1">
                {currency}
                {c.customerValue.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 capitalize">{c.subscription.billingCycle} billing</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs font-medium text-slate-400">Revenue at Risk</span>
              <p className="text-lg font-bold text-rose-700 mt-1">
                {currency}
                {c.revenueAtRisk.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Renewal exposure</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Account Summary</h2>
            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-lg border border-slate-100">
              {aiExplanation?.summary || c.aiSummary}
            </p>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-slate-800">Recommended Action:</span>
                <span className="text-xs font-medium text-blue-700 ml-2">{c.recommendedAction.title}</span>
              </div>
              <button
                type="button"
                onClick={() => openExecutionStep(c)}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                Execute Action
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Usage & Risk Factors */}
      {activeTab === 'usage-risk' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Why this customer is at risk</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  ML feature attribution &amp; telemetry factors behind the {c.churnProbability}% churn score.
                </p>
              </div>
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleGenerateRiskExplanation}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 disabled:opacity-60 text-blue-700 text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
              >
                {aiLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{aiLoading ? 'Analyzing...' : 'Explain Risk with Gemini AI'}</span>
              </button>
            </div>

            {aiError && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(aiExplanation?.keyDrivers || c.primaryRiskReasons).map((reason, idx) => (
                <div key={idx} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                    <span>Factor #{idx + 1}</span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1">{reason}</p>
                </div>
              ))}
            </div>

            {mlPrediction && (
              <div className="pt-2 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <BrainCircuit className="w-4 h-4 text-blue-600" />
                  <span>Logistic Regression Feature Breakdown</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 tabular-nums">
                  {mlPrediction.contributions.slice(0, 6).map((item) => (
                    <div
                      key={item.key}
                      className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-semibold text-slate-800 truncate">{item.label}</p>
                        <p className="text-[11px] text-slate-500">{item.rawValue}</p>
                      </div>
                      <span
                        className={`font-mono font-semibold shrink-0 ${
                          item.direction === 'increases-risk' ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {item.contribution >= 0 ? '+' : ''}
                        {item.contribution}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="p-4 rounded-xl border border-blue-200/80 bg-blue-50/40 space-y-1.5">
              <h3 className="text-xs font-bold text-blue-900">Recommended Strategy</h3>
              <p className="text-xs text-blue-800 leading-relaxed">
                {aiExplanation?.recommendedIntervention || c.recommendedAction.rationale}
              </p>
              <p className="text-xs font-semibold text-blue-900 pt-1">
                Expected Impact: {c.recommendedAction.expectedImpact}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900">Product Usage &amp; Subscription</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500">Weekly Active Users</span>
                <p className="text-xl font-bold text-slate-900 mt-1">{c.usage.weeklyActiveUsers}</p>
                <span className="inline-flex items-center gap-1 text-[11px] text-rose-600 font-semibold mt-0.5">
                  <TrendingDown className="w-3 h-3" />
                  {c.usage.wauChangePercent}% vs prior month
                </span>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500">Days Inactive</span>
                <p className="text-xl font-bold text-rose-700 mt-1">{c.usage.daysInactive} days</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Since last activity</p>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500">Feature Adoption</span>
                <p className="text-xl font-bold text-slate-900 mt-1">{c.usage.coreFeatureAdoptionPercent}%</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Core module usage</p>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500">Seat Utilization</span>
                <p className="text-xl font-bold text-slate-900 mt-1">{c.usage.licenseUtilizationPercent}%</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {c.subscription.seatsAssigned} of {c.subscription.seatsTotal} seats
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Support & Timeline */}
      {activeTab === 'support-timeline' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900">Support Tickets</h2>
            {c.supportTickets.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No open support tickets for this customer.
              </p>
            ) : (
              <div className="space-y-3">
                {c.supportTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{ticket.id}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            ticket.severity === 'urgent'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {ticket.severity}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400">{ticket.createdAt}</span>
                    </div>
                    <p className="text-xs text-slate-700">{ticket.title}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900">Activity Timeline</h2>
            <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {c.timeline.map((event) => (
                <div key={event.id} className="relative">
                  <div className="absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full bg-white border-2 border-blue-600" />
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-slate-900">{event.title}</span>
                      <span className="text-slate-400">{event.date}</span>
                    </div>
                    <p className="text-xs text-slate-600">{event.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Actions Taken */}
      {activeTab === 'past-actions' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Retention Actions Taken</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Log of retention actions executed for this customer. Update outcomes as renewals close.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openExecutionStep(c)}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs whitespace-nowrap"
            >
              Log New Action
            </button>
          </div>

          {c.pastActions.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              No retention actions logged for this customer yet.
            </p>
          ) : (
            <div className="space-y-3">
              {c.pastActions.map((action) => (
                <div
                  key={action.id}
                  className="p-4 rounded-lg border border-slate-200 bg-white space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900">{action.title}</span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold capitalize ${
                          action.outcome === 'saved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : action.outcome === 'churned'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {action.outcome}
                      </span>
                      {action.outcome !== 'saved' && (
                        <button
                          type="button"
                          onClick={() => updateActionOutcome(c.id, action.id, 'saved')}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold transition-colors"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Mark Saved</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">{action.notes}</p>
                  <div className="text-[11px] text-slate-400 flex items-center gap-3 pt-1">
                    <span>Date: {action.date}</span>
                    <span>By: {action.executedBy}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
