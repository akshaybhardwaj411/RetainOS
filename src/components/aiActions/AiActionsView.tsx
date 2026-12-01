import React, { useState } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { ActionType } from '../../types/retention';
import {
  Sparkles,
  ChevronDown,
  ArrowRight,
  ShieldAlert,
  AlertTriangle,
  History,
  CheckCircle2,
  HelpCircle,
  TrendingUp,
} from 'lucide-react';

export const AiActionsView: React.FC = () => {
  const {
    customers,
    selectedCustomerId,
    setSelectedCustomerId,
    selectedCustomer,
    openExecutionModal,
  } = useRetention();

  const c = selectedCustomer || customers[0];

  // Action options if the user wants to choose a different action
  const [chosenActionType, setChosenActionType] = useState<ActionType>(
    c.recommendedAction.type
  );
  const [showDifferentActionMenu, setShowDifferentActionMenu] = useState(false);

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
      desc: 'Provide targeted renewal discount, extended terms, or tier add-on.',
    },
    {
      type: 'automated-campaign',
      label: 'Automated Campaign',
      desc: 'Enroll account into tailored re-engagement workflow sequence.',
    },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100 mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next Best Action Advisor</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            AI Action Recommendations
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Explainable retention recommendations designed to support decision-making, not replace human judgment.
          </p>
        </div>

        {/* Customer Selector Dropdown */}
        <div className="flex items-center gap-2">
          <label htmlFor="select-customer-ai-action" className="text-xs font-medium text-slate-500 whitespace-nowrap">
            Customer:
          </label>
          <select
            id="select-customer-ai-action"
            value={c.id}
            onChange={(e) => {
              setSelectedCustomerId(e.target.value);
              const nextCust = customers.find((cust) => cust.id === e.target.value);
              if (nextCust) setChosenActionType(nextCust.recommendedAction.type);
            }}
            className="text-xs font-semibold bg-white border border-slate-200 rounded-lg py-2 px-3 text-slate-800 shadow-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {customers.map((cust) => (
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
              <p className="text-xs text-slate-500">{c.company} · ${c.customerValue.toLocaleString()} ARR</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-[11px] font-medium text-slate-400 block">Churn Probability</span>
              <span className="text-xl font-extrabold text-rose-700">{c.churnProbability}%</span>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                c.riskLevel === 'critical'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {c.riskLevel}
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Section 1: Why is this customer at risk? (3-5 drivers) */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center">
                1
              </span>
              <h3 className="text-sm font-bold text-slate-900">Why this customer is at risk</h3>
            </div>
            <p className="text-xs text-slate-600 pl-7">{c.aiSummary}</p>

            <div className="pl-7 space-y-2 pt-1">
              {c.primaryRiskReasons.map((driver, index) => (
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

          {/* Section 2: Recommended Action & Rationale */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">
                2
              </span>
              <h3 className="text-sm font-bold text-slate-900">Recommended Action</h3>
            </div>

            <div className="pl-7">
              <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-blue-900">
                    {c.recommendedAction.title}
                  </span>
                  <span className="text-xs font-semibold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                    Est. Success Rate: {c.recommendedAction.successProbability}%
                  </span>
                </div>

                <p className="text-xs text-blue-800 leading-relaxed">
                  <strong>Why this action:</strong> {c.recommendedAction.rationale}
                </p>

                <div className="pt-2 text-xs text-blue-900 flex items-center gap-1.5 font-medium">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                  <span>
                    <strong>Expected Impact:</strong> {c.recommendedAction.expectedImpact}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Previous Actions */}
          <div className="space-y-2.5 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center">
                3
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
                      className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs flex items-center justify-between"
                    >
                      <div>
                        <span className="font-semibold text-slate-800">{act.title}</span>
                        <p className="text-slate-500 text-[11px] mt-0.5">{act.notes}</p>
                      </div>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-medium">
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
                className="w-full sm:w-auto px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center justify-between gap-2 transition-colors"
              >
                <span>Action: {actionOptions.find((o) => o.type === chosenActionType)?.label}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {/* Dropdown Options */}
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
              onClick={() => openExecutionModal(c, chosenActionType)}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors flex items-center justify-center gap-2"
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
