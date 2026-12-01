import React from 'react';
import { useRetention } from '../../context/RetentionContext';
import {
  TrendingUp,
  ShieldCheck,
  DollarSign,
  PieChart,
  ArrowUpRight,
  BarChart3,
  Award,
  CheckCircle2,
} from 'lucide-react';

export const ImpactView: React.FC = () => {
  const { customers, campaigns } = useRetention();

  // Aggregate business impact metrics
  const totalPreservedARR = campaigns.reduce((sum, c) => sum + c.revenuePreserved, 542000);
  const totalLostARR = 78000;
  const customersSaved = 22;
  const churnReductionRate = 3.8; // percentage point reduction

  // Most effective actions ranking
  const actionEffectiveness = [
    {
      action: 'Executive Sponsor Alignment Calls',
      savedCount: 9,
      revenuePreserved: 240000,
      winRate: 88,
    },
    {
      action: 'Dedicated Solutions Architect Escalation',
      savedCount: 7,
      revenuePreserved: 175000,
      winRate: 79,
    },
    {
      action: 'Targeted Renewal Discount (10-15%)',
      savedCount: 4,
      revenuePreserved: 82000,
      winRate: 64,
    },
    {
      action: 'Automated Adoption Workflows',
      savedCount: 2,
      revenuePreserved: 45000,
      winRate: 48,
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Retention Impact &amp; ROI
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Measurable business outcomes, preserved recurring revenue, and intervention effectiveness.
        </p>
      </div>

      {/* Top Impact KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-400">Total Revenue Preserved</span>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-700 mt-1.5">
            ${(totalPreservedARR / 1000).toFixed(0)}k
          </p>
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-semibold mt-1">
            <ArrowUpRight className="w-3 h-3" />
            +$112k this quarter
          </span>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-400">Accounts Saved</span>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5">{customersSaved}</p>
          <p className="text-[11px] text-slate-400 mt-1">From critical churn trajectories</p>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-400">Net Churn Rate Trend</span>
          <p className="text-2xl sm:text-3xl font-bold text-blue-700 mt-1.5">1.4%</p>
          <span className="inline-flex items-center gap-1 text-[11px] text-blue-600 font-semibold mt-1">
            <TrendingUp className="w-3 h-3" />
            Down from 5.2% prior year
          </span>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-400">Retention Program ROI</span>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5">14.2x</p>
          <p className="text-[11px] text-slate-400 mt-1">Preserved ARR vs intervention costs</p>
        </div>
      </div>

      {/* Saved vs Lost Revenue Comparison */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Saved vs. Lost Revenue Ratio</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Comparison of preserved annual contract value against unavoidable account attrition.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-emerald-700">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Preserved: ${totalPreservedARR.toLocaleString()} (87%)
            </span>
            <span className="flex items-center gap-1.5 text-rose-700">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              Lost: ${totalLostARR.toLocaleString()} (13%)
            </span>
          </div>
        </div>

        {/* Visual Bar Ratio */}
        <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
          <div style={{ width: '87%' }} className="h-full bg-emerald-500" />
          <div style={{ width: '13%' }} className="h-full bg-rose-500" />
        </div>
      </div>

      {/* Most Effective Retention Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Most Effective Retention Interventions</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ranked by successful account turnaround and aggregate preserved ARR.
          </p>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Intervention Type</th>
                <th className="py-3 px-3 text-center">Success Rate</th>
                <th className="py-3 px-3 text-center">Accounts Saved</th>
                <th className="py-3 px-4 text-right">Revenue Preserved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {actionEffectiveness.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-slate-900 flex items-center gap-2">
                    <Award className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>{item.action}</span>
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                      {item.winRate}%
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-center font-bold text-slate-900">
                    {item.savedCount} accounts
                  </td>
                  <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                    ${item.revenuePreserved.toLocaleString()}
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
