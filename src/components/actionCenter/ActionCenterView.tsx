import React, { useMemo } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { Customer } from '../../types/retention';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  Sparkles,
  DollarSign,
  Users,
  ShieldCheck,
  ChevronRight,
  Headphones,
  Gift,
  GraduationCap,
  UserCheck,
  ArrowRight,
  UploadCloud,
  UserPlus,
} from 'lucide-react';

export const ActionCenterView: React.FC = () => {
  const {
    customers,
    orgSettings,
    openExecutionModal,
    viewCustomer360,
    setCurrentTab,
    openOnboarding,
    openAddCustomer,
  } = useRetention();

  const {
    criticalCount,
    totalAtRiskCount,
    totalRevenueAtRisk,
    customersSavedCount,
    priorityList,
    opportunities,
    totalAccounts,
    healthyCount,
    monitorCount,
    atRiskCount,
    healthyPct,
    monitorPct,
    atRiskPct,
    criticalPct,
  } = useMemo(() => {
    let crit = 0;
    let risk = 0;
    let mon = 0;
    let hlth = 0;
    let revAtRisk = 0;
    let saved = 0;

    let personalCount = 0;
    let personalRev = 0;
    let supportCount = 0;
    let supportRev = 0;
    let offerCount = 0;
    let offerRev = 0;
    let workshopCount = 0;
    let workshopRev = 0;

    // Track top 4 highest churn probability in O(N) without sorting entire array
    const top4: Customer[] = [];

    for (const c of customers) {
      if (c.riskLevel === 'critical') crit++;
      else if (c.riskLevel === 'at-risk') risk++;
      else if (c.riskLevel === 'monitor') mon++;
      else hlth++;

      revAtRisk += c.revenueAtRisk || 0;
      for (const a of c.pastActions) {
        if (a.outcome === 'saved') saved++;
      }

      const type = c.recommendedAction.type;
      if (type === 'personal-outreach' || type === 'executive-sponsor-call') {
        personalCount++;
        personalRev += c.customerValue;
      } else if (type === 'support-intervention') {
        supportCount++;
        supportRev += c.customerValue;
      } else if (type === 'retention-offer') {
        offerCount++;
        offerRev += c.customerValue;
      } else {
        workshopCount++;
        workshopRev += c.customerValue;
      }

      if (top4.length < 4 || c.churnProbability > top4[top4.length - 1].churnProbability) {
        top4.push(c);
        top4.sort((a, b) => b.churnProbability - a.churnProbability);
        if (top4.length > 4) top4.pop();
      }
    }

    const total = customers.length || 1;
    return {
      criticalCount: crit,
      totalAtRiskCount: crit + risk,
      totalRevenueAtRisk: revAtRisk,
      customersSavedCount: saved,
      priorityList: top4,
      opportunities: [
        {
          id: 'personal-outreach',
          title: 'Personal Outreach',
          icon: UserCheck,
          count: personalCount,
          revenue: personalRev,
          action: 'Executive check-ins & proactive workflow reviews',
          tagColor: 'text-blue-700 bg-blue-50 border-blue-200/60',
        },
        {
          id: 'support-intervention',
          title: 'Support Intervention',
          icon: Headphones,
          count: supportCount,
          revenue: supportRev,
          action: 'Fast-track engineering triage for blocked tickets',
          tagColor: 'text-indigo-700 bg-indigo-50 border-indigo-200/60',
        },
        {
          id: 'retention-offer',
          title: 'Retention Offer',
          icon: Gift,
          count: offerCount,
          revenue: offerRev,
          action: 'Targeted concession or multi-year price protection',
          tagColor: 'text-purple-700 bg-purple-50 border-purple-200/60',
        },
        {
          id: 'onboarding-workshop',
          title: 'Onboarding Workshop',
          icon: GraduationCap,
          count: workshopCount,
          revenue: workshopRev,
          action: 'Live product training & workflow enablement sessions',
          tagColor: 'text-slate-700 bg-slate-100 border-slate-200',
        },
      ],
      totalAccounts: customers.length || 1,
      healthyCount: hlth,
      monitorCount: mon,
      atRiskCount: risk,
      healthyPct: Math.round((hlth / total) * 100),
      monitorPct: Math.round((mon / total) * 100),
      atRiskPct: Math.round((risk / total) * 100),
      criticalPct: Math.round((crit / total) * 100),
    };
  }, [customers]);

  const currency = orgSettings.currency || '$';

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Welcome & Primary Context */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {orgSettings.name} · Action Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Monitor high-risk accounts, view ML churn drivers, and execute retention actions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-view-risk-center"
            onClick={() => setCurrentTab('risk-center')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap"
          >
            <span>Open Risk Center</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      </div>

      {/* Primary KPI Strip - Exactly 4 focused cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Customers at Risk */}
        <div className="p-4 sm:p-5 rounded-xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Customers at Risk</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-slate-900">{totalAtRiskCount}</span>
            <span className="text-xs text-amber-600 font-medium">Needs review</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Accounts above {orgSettings.riskThresholdAtRisk || 50}% churn probability
          </p>
        </div>

        {/* Critical Customers */}
        <div className="p-4 sm:p-5 rounded-xl bg-white border border-rose-200/80 shadow-xs bg-rose-50/20">
          <div className="flex items-center justify-between text-rose-700 text-xs font-medium">
            <span>Critical Customers</span>
            <AlertOctagon className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-rose-900">{criticalCount}</span>
            <span className="text-xs px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-700 font-semibold">
              High priority
            </span>
          </div>
          <p className="text-[11px] text-rose-600/80 mt-1">
            Above {orgSettings.riskThresholdCritical || 80}% churn probability
          </p>
        </div>

        {/* Revenue at Risk */}
        <div className="p-4 sm:p-5 rounded-xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Revenue at Risk</span>
            <DollarSign className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-slate-900">
              {currency}
              {(totalRevenueAtRisk / 1000).toFixed(0)}k
            </span>
            <span className="text-xs text-slate-500 font-medium">ARR</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Across high-priority accounts</p>
        </div>

        {/* Customers Saved */}
        <div className="p-4 sm:p-5 rounded-xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Customers Saved</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-emerald-700">{customersSavedCount}</span>
            <span className="text-xs text-emerald-600 font-medium">Retained</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Saved via executed actions</p>
        </div>
      </div>

      {/* Today's Priorities - Spacious, readable cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Today&apos;s Priorities</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Highest-urgency accounts ranked by churn probability and ARR at risk.
            </p>
          </div>
          <button
            id="btn-view-all-customers"
            onClick={() => setCurrentTab('customers')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 hover:underline"
          >
            <span>View all ({customers.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-3">
          {customers.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
              <p className="text-sm font-bold text-slate-900">No Customer Dataset Loaded</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Your workspace dataset is currently empty. Upload a CSV file of customer accounts or add a customer manually to compute churn risk.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={openOnboarding}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Import Customer CSV</span>
                </button>
                <button
                  type="button"
                  onClick={openAddCustomer}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                  <span>Add Customer Manually</span>
                </button>
              </div>
            </div>
          ) : priorityList.map((customer) => {
            const isCritical = customer.riskLevel === 'critical';
            return (
              <div
                key={customer.id}
                id={`priority-card-${customer.id}`}
                className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs hover:border-slate-300 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Left: Customer Info & Risk Drivers */}
                <div className="space-y-2.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-700">
                      {customer.logoText}
                    </div>
                    <div>
                      <span className="text-sm font-bold text-slate-900">{customer.name}</span>
                      <span className="text-xs text-slate-500 ml-2">({customer.company})</span>
                    </div>

                    <div className="flex items-center gap-1.5 ml-auto sm:ml-0">
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          isCritical
                            ? 'bg-rose-50 text-rose-700 border border-rose-200/60'
                            : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                        }`}
                      >
                        {customer.churnProbability}% churn risk · {isCritical ? 'Critical' : 'At Risk'}
                      </span>
                      <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums">
                        {currency}
                        {customer.customerValue.toLocaleString()} value
                      </span>
                    </div>
                  </div>

                  {/* 1-3 Primary Risk Reasons */}
                  <div className="bg-slate-50/80 rounded-lg p-2.5 border border-slate-100">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Risk Drivers
                    </p>
                    <ul className="space-y-1">
                      {customer.primaryRiskReasons.slice(0, 3).map((reason, idx) => (
                        <li key={idx} className="text-xs text-slate-700 flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* AI Recommended Action Notice */}
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Recommended:</span>
                    <span className="text-blue-700 font-medium bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                      {customer.recommendedAction.title}
                    </span>
                  </div>
                </div>

                {/* Right: Primary & Secondary Actions */}
                <div className="flex items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
                  <button
                    id={`btn-take-action-${customer.id}`}
                    onClick={() => openExecutionModal(customer)}
                    className="flex-1 sm:flex-initial px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-xs"
                  >
                    Take Action
                  </button>

                  <button
                    id={`btn-view-customer-${customer.id}`}
                    onClick={() => viewCustomer360(customer.id)}
                    className="flex-1 sm:flex-initial px-3 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                  >
                    View Customer
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Retention Opportunities - Clean Actionable Categories */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Retention Opportunities</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Interventions grouped by action type to streamline team focus.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {opportunities.map((opp) => {
            const Icon = opp.icon;
            return (
              <div
                key={opp.id}
                className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-slate-700">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">
                      {opp.count} {opp.count === 1 ? 'Customer' : 'Customers'}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">{opp.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{opp.action}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs tabular-nums">
                  <span className="text-slate-400">Potential ARR:</span>
                  <span className="font-bold text-slate-800">
                    {currency}
                    {(opp.revenue / 1000).toFixed(0)}k
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Retention Health - Compact, Simple Visual Distribution */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Overall Retention Health</h2>
            <p className="text-xs text-slate-500">Distribution across current active customer base.</p>
          </div>
          <span className="text-xs font-medium text-slate-600">{totalAccounts} total monitored accounts</span>
        </div>

        {/* Segmented Distribution Bar */}
        <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
          <div
            style={{ width: `${healthyPct}%` }}
            className="h-full bg-emerald-500 transition-all"
            title={`Healthy: ${healthyPct}% (${healthyCount})`}
          />
          <div
            style={{ width: `${monitorPct}%` }}
            className="h-full bg-blue-400 transition-all"
            title={`Monitor: ${monitorPct}% (${monitorCount})`}
          />
          <div
            style={{ width: `${atRiskPct}%` }}
            className="h-full bg-amber-400 transition-all"
            title={`At Risk: ${atRiskPct}% (${atRiskCount})`}
          />
          <div
            style={{ width: `${criticalPct}%` }}
            className="h-full bg-rose-500 transition-all"
            title={`Critical: ${criticalPct}% (${criticalCount})`}
          />
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="text-slate-600 font-medium">Healthy ({healthyPct}%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
            <span className="text-slate-600 font-medium">Monitor ({monitorPct}%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="text-slate-600 font-medium">At Risk ({atRiskPct}%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span className="text-slate-600 font-medium">Critical ({criticalPct}%)</span>
          </div>
        </div>
      </section>
    </div>
  );
};
