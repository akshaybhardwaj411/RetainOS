import React, { useMemo } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { ActionType } from '../../types/retention';
import { Award, ShieldCheck, Activity, Users } from 'lucide-react';

const ACTION_LABELS: Record<ActionType, string> = {
  'personal-outreach': 'Personal Outreach',
  'executive-sponsor-call': 'Executive Sponsor Call',
  'support-intervention': 'Support Intervention',
  'retention-offer': 'Retention Offer',
  'onboarding-workshop': 'Onboarding Workshop',
};

export const ImpactView: React.FC = () => {
  const { customers, orgSettings, setCurrentTab } = useRetention();
  const currency = orgSettings.currency || '$';

  const stats = useMemo(() => {
    let totalArr = 0;
    let totalAtRiskArr = 0;
    let totalActionsExecuted = 0;
    let savedAccountsCount = 0;
    let actionRevenueSaved = 0;

    const byType: Record<
      ActionType,
      { label: string; executed: number; saved: number; revenue: number }
    > = {
      'personal-outreach': { label: ACTION_LABELS['personal-outreach'], executed: 0, saved: 0, revenue: 0 },
      'support-intervention': { label: ACTION_LABELS['support-intervention'], executed: 0, saved: 0, revenue: 0 },
      'retention-offer': { label: ACTION_LABELS['retention-offer'], executed: 0, saved: 0, revenue: 0 },
      'onboarding-workshop': { label: ACTION_LABELS['onboarding-workshop'], executed: 0, saved: 0, revenue: 0 },
      'executive-sponsor-call': { label: ACTION_LABELS['executive-sponsor-call'], executed: 0, saved: 0, revenue: 0 },
    };

    for (const c of customers) {
      totalArr += c.customerValue || 0;
      if (c.riskLevel === 'critical' || c.riskLevel === 'at-risk') {
        totalAtRiskArr += c.revenueAtRisk || 0;
      }

      let customerSaved = false;
      for (const act of c.pastActions) {
        totalActionsExecuted++;
        const bucket = byType[act.actionType] || byType['personal-outreach'];
        bucket.executed++;
        if (act.outcome === 'saved') {
          customerSaved = true;
          bucket.saved++;
        }
        const impact = act.revenueImpact || 0;
        if (impact > 0) {
          bucket.revenue += impact;
          actionRevenueSaved += impact;
        }
      }
      if (customerSaved) savedAccountsCount++;
    }

    const totalProtected = actionRevenueSaved;
    const denominator = totalProtected + totalAtRiskArr || 1;
    const protectedPct = Math.round((totalProtected / denominator) * 100);
    const atRiskPct = Math.max(0, 100 - protectedPct);

    const breakdown = Object.values(byType).sort((a, b) => b.executed - a.executed || b.revenue - a.revenue);

    return {
      totalAccounts: customers.length,
      totalArr,
      totalAtRiskArr,
      totalActionsExecuted,
      savedAccountsCount,
      totalProtected,
      protectedPct,
      atRiskPct,
      breakdown,
    };
  }, [customers]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Impact Dashboard
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Live summary of accounts monitored, retention actions executed, and revenue protected.
        </p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Accounts</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {stats.totalAccounts.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {currency}
            {stats.totalArr.toLocaleString()} total annual revenue
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Actions Executed</span>
            <Activity className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {stats.totalActionsExecuted.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            Across {stats.breakdown.filter((b) => b.executed > 0).length} retention playbooks
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Accounts Saved</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-700 mt-1.5 tabular-nums">
            {stats.savedAccountsCount.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Confirmed retained after intervention</p>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Revenue Protected</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-700 mt-1.5 tabular-nums">
            {currency}
            {stats.totalProtected.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Annual revenue saved via actions</p>
        </div>
      </div>

      {/* Protected vs At-Risk Comparison */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Protected vs. At-Risk Revenue</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Calculated directly from your active customer dataset and logged interventions.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold tabular-nums flex-wrap">
            <span className="flex items-center gap-1.5 text-emerald-700">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Protected: {currency}
              {stats.totalProtected.toLocaleString()} ({stats.protectedPct}%)
            </span>
            <span className="flex items-center gap-1.5 text-rose-700">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              At Risk: {currency}
              {stats.totalAtRiskArr.toLocaleString()} ({stats.atRiskPct}%)
            </span>
          </div>
        </div>

        <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex">
          <div style={{ width: `${stats.protectedPct}%` }} className="h-full bg-emerald-500 transition-all" />
          <div style={{ width: `${stats.atRiskPct}%` }} className="h-full bg-rose-500 transition-all" />
        </div>
      </div>

      {/* Intervention Breakdown Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Retention Action Breakdown</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Summary of interventions executed across your customer accounts.
            </p>
          </div>
          {stats.totalActionsExecuted === 0 && (
            <button
              type="button"
              onClick={() => setCurrentTab('action-execution')}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
            >
              Execute an Action
            </button>
          )}
        </div>

        <div className="border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Intervention Type</th>
                <th className="py-3 px-3 text-center">Executed</th>
                <th className="py-3 px-3 text-center">Saved</th>
                <th className="py-3 px-4 text-right">Revenue Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 tabular-nums">
              {stats.breakdown.map((item) => (
                <tr key={item.label} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-slate-900 flex items-center gap-2">
                    <Award className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>{item.label}</span>
                  </td>
                  <td className="py-3.5 px-3 text-center font-medium text-slate-800">
                    {item.executed}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                      {item.saved}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                    {currency}
                    {item.revenue.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
