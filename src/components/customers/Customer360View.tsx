import React, { useState } from 'react';
import { useRetention } from '../../context/RetentionContext';
import {
  ArrowLeft,
  Sparkles,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  DollarSign,
  TrendingDown,
  TrendingUp,
  Activity,
  LifeBuoy,
  Clock,
  History,
  Mail,
  User,
  ExternalLink,
  ChevronDown,
} from 'lucide-react';

export const Customer360View: React.FC = () => {
  const { selectedCustomer, setCurrentTab, openExecutionModal, viewAiActionsForCustomer } = useRetention();
  const [activeTab, setActiveTab] = useState<
    'overview' | 'ai-insight' | 'usage' | 'subscription' | 'support' | 'timeline' | 'past-actions'
  >('overview');

  if (!selectedCustomer) {
    return (
      <div className="p-8 text-center text-slate-500">
        <p>No customer selected.</p>
        <button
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

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Breadcrumb / Return */}
      <div className="flex items-center justify-between">
        <button
          id="btn-back-to-customers"
          onClick={() => setCurrentTab('customers')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Customers Directory</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            id="btn-360-ai-actions"
            onClick={() => viewAiActionsForCustomer(c.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>AI Action Rationale</span>
          </button>
          <button
            id="btn-360-take-action"
            onClick={() => openExecutionModal(c)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-xs"
          >
            <span>Execute Action</span>
          </button>
        </div>
      </div>

      {/* Top Customer Header Card */}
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
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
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

          {/* Quick Stats Pill Header */}
          <div className="flex flex-wrap items-center gap-4 lg:gap-6 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
            <div>
              <span className="text-[11px] font-medium text-slate-400 block">Customer Value</span>
              <span className="text-base font-bold text-slate-900">${c.customerValue.toLocaleString()} ARR</span>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-400 block">Subscription</span>
              <span className="text-sm font-semibold text-slate-800">{c.subscription.planName}</span>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-400 block">Contract Renewal</span>
              <span className="text-sm font-semibold text-slate-800">{c.subscription.renewalDate}</span>
            </div>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-1 border-t border-slate-100 mt-5 pt-3 overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'ai-insight', label: 'AI Risk Explanation' },
            { id: 'usage', label: 'Product Usage' },
            { id: 'subscription', label: 'Revenue & Subscription' },
            { id: 'support', label: `Support Tickets (${c.supportTickets.length})` },
            { id: 'timeline', label: 'Customer Timeline' },
            { id: 'past-actions', label: `Past Actions (${c.pastActions.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              id={`tab-360-${tab.id}`}
              onClick={() => setActiveTab(tab.id as any)}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs font-medium text-slate-400">Current Health</span>
              <p className="text-lg font-bold text-slate-900 mt-1 capitalize">{c.riskLevel}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Based on 14 weighted telemetry signals</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs font-medium text-slate-400">Churn Probability</span>
              <p className="text-lg font-bold text-rose-700 mt-1">{c.churnProbability}%</p>
              <p className="text-[11px] text-slate-500 mt-0.5">+18% shift over last 30 days</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs font-medium text-slate-400">Customer Value (ARR)</span>
              <p className="text-lg font-bold text-slate-900 mt-1">${c.customerValue.toLocaleString()}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{c.subscription.billingCycle} billed</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs font-medium text-slate-400">Revenue at Risk</span>
              <p className="text-lg font-bold text-rose-700 mt-1">${c.revenueAtRisk.toLocaleString()}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Immediate renewal exposure</p>
            </div>
          </div>

          {/* Quick Summary Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Retention Assessment</h2>
            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-lg border border-slate-100">
              {c.aiSummary}
            </p>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-slate-800">Prescribed Next Best Action:</span>
                <span className="text-xs font-medium text-blue-700 ml-2">{c.recommendedAction.title}</span>
              </div>
              <button
                onClick={() => openExecutionModal(c)}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                Execute Recommended Action
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: AI Insight */}
      {activeTab === 'ai-insight' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Churn Driver Analysis</span>
            </div>
            <h2 className="text-base font-bold text-slate-900">Why is this customer at risk?</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Natural-language synthesis generated from application usage, support tickets, and renewal timing.
            </p>
          </div>

          {/* Plain Language Synthesis */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 leading-relaxed">
            &ldquo;{c.aiSummary}&rdquo;
          </div>

          {/* Ranked Root Cause Factors */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Primary Negative Drivers
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {c.primaryRiskReasons.map((reason, idx) => (
                <div key={idx} className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                    <span>Signal #{idx + 1}</span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1">{reason}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Intervention Logic */}
          <div className="p-4 rounded-xl border border-blue-200/80 bg-blue-50/40 space-y-2">
            <h3 className="text-xs font-bold text-blue-900">Prescribed Intervention Logic</h3>
            <p className="text-xs text-blue-800 leading-relaxed">{c.recommendedAction.rationale}</p>
            <div className="pt-2 text-xs font-medium text-blue-900 flex items-center gap-2">
              <span className="px-2 py-0.5 bg-blue-100 rounded text-[11px] font-bold">
                Impact: {c.recommendedAction.expectedImpact}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Product Usage */}
      {activeTab === 'usage' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">Product Usage & Adoption</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Key operational metrics tracking telemetry and license adoption.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500">Weekly Active Users</span>
              <p className="text-xl font-bold text-slate-900 mt-1">{c.usage.weeklyActiveUsers}</p>
              <span className="inline-flex items-center gap-1 text-[11px] text-rose-600 font-semibold mt-0.5">
                <TrendingDown className="w-3 h-3" />
                {c.usage.wauChangePercent}% vs prior month
              </span>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500">Consecutive Inactive Days</span>
              <p className="text-xl font-bold text-rose-700 mt-1">{c.usage.daysInactive} days</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Zero admin sessions</p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500">Core Feature Adoption</span>
              <p className="text-xl font-bold text-slate-900 mt-1">{c.usage.coreFeatureAdoptionPercent}%</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Below 60% baseline</p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500">License Utilization</span>
              <p className="text-xl font-bold text-slate-900 mt-1">
                {c.usage.licenseUtilizationPercent}%
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {c.subscription.seatsAssigned} of {c.subscription.seatsTotal} seats
              </p>
            </div>
          </div>

          {/* Monthly comparison note */}
          <div className="p-3.5 rounded-lg border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>
              Total Logins: <strong>{c.usage.monthlyLogins}</strong> this month (down from{' '}
              <strong>{c.usage.previousMonthLogins}</strong> previous month)
            </span>
            <span className="text-slate-400">Data ingested via Segment</span>
          </div>
        </div>
      )}

      {/* Tab 4: Revenue & Subscription */}
      {activeTab === 'subscription' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">Revenue & Subscription</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Contract details, billing status, and renewal schedules.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-xs text-slate-400">Plan Tier</span>
              <p className="text-base font-bold text-slate-900">{c.subscription.planName}</p>
              <p className="text-xs text-slate-500 capitalize">{c.subscription.billingCycle} billing</p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-xs text-slate-400">Annual Contract Value</span>
              <p className="text-base font-bold text-slate-900">${c.subscription.arr.toLocaleString()}</p>
              <span className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium capitalize">
                Status: {c.subscription.status}
              </span>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-xs text-slate-400">Renewal Date</span>
              <p className="text-base font-bold text-slate-900">{c.subscription.renewalDate}</p>
              <p className="text-xs text-slate-500">Started: {c.subscription.startDate}</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Support Tickets */}
      {activeTab === 'support' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Support Activity</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unresolved technical friction items impacting customer satisfaction.
            </p>
          </div>

          {c.supportTickets.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              No open support tickets for this customer.
            </p>
          ) : (
            <div className="space-y-3">
              {c.supportTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="p-3.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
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
                      <span className="text-xs text-slate-400">Opened {ticket.createdAt}</span>
                    </div>
                    <p className="text-xs text-slate-700">{ticket.title}</p>
                  </div>

                  <div className="text-xs text-slate-500 shrink-0">
                    Assigned: <span className="font-semibold text-slate-800">{ticket.assignedTo || 'Unassigned'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 6: Customer Timeline */}
      {activeTab === 'timeline' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Chronological Event Timeline</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Key milestones, usage shifts, ticket logs, and administrative actions.
            </p>
          </div>

          <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
            {c.timeline.map((event) => (
              <div key={event.id} className="relative">
                <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-blue-600" />
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-900">{event.title}</span>
                    <span className="text-slate-400">{event.date}</span>
                  </div>
                  <p className="text-xs text-slate-600">{event.description}</p>
                  {event.author && (
                    <p className="text-[11px] text-slate-400 mt-1">Logged by: {event.author}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 7: Past Actions */}
      {activeTab === 'past-actions' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Previous Retention Interventions</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Audit trail of retention efforts taken by the customer success team.
              </p>
            </div>
            <button
              onClick={() => openExecutionModal(c)}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs"
            >
              Log New Action
            </button>
          </div>

          {c.pastActions.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              No previous retention interventions logged for this customer yet.
            </p>
          ) : (
            <div className="space-y-3">
              {c.pastActions.map((action) => (
                <div
                  key={action.id}
                  className="p-4 rounded-lg border border-slate-200 bg-white space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">{action.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold capitalize ${
                        action.outcome === 'saved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Outcome: {action.outcome}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{action.notes}</p>
                  <div className="text-[11px] text-slate-400 flex items-center gap-3 pt-1">
                    <span>Date: {action.date}</span>
                    <span>Executed by: {action.executedBy}</span>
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
