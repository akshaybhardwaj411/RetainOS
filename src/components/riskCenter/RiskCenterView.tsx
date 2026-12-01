import React, { useState, useMemo } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { RiskLevel } from '../../types/retention';
import {
  ShieldAlert,
  Filter,
  DollarSign,
  AlertTriangle,
  AlertOctagon,
  ArrowUpDown,
  SlidersHorizontal,
  ChevronRight,
  TrendingDown,
  Layers,
  Sparkles,
} from 'lucide-react';

export const RiskCenterView: React.FC = () => {
  const { customers, viewCustomer360, openExecutionModal } = useRetention();

  // Filters state
  const [filterRiskLevel, setFilterRiskLevel] = useState<RiskLevel | 'all'>('all');
  const [filterIndustry, setFilterIndustry] = useState<string>('all');
  const [filterMinArr, setFilterMinArr] = useState<number>(0);
  const [filterMinInactivity, setFilterMinInactivity] = useState<number>(0);

  // Distinct industries
  const industries = useMemo(() => {
    const set = new Set(customers.map((c) => c.industry));
    return Array.from(set);
  }, [customers]);

  const atRiskList = useMemo(() => {
    return customers.filter((c) => {
      if (filterRiskLevel !== 'all' && c.riskLevel !== filterRiskLevel) return false;
      if (filterIndustry !== 'all' && c.industry !== filterIndustry) return false;
      if (c.customerValue < filterMinArr) return false;
      if ((c.usage.daysInactive || 0) < filterMinInactivity) return false;
      return true;
    });
  }, [customers, filterRiskLevel, filterIndustry, filterMinArr, filterMinInactivity]);

  // Aggregate metrics
  const totalRevenueAtRisk = atRiskList.reduce((sum, c) => sum + (c.revenueAtRisk || 0), 0);
  const criticalCount = atRiskList.filter((c) => c.riskLevel === 'critical').length;
  const atRiskCount = atRiskList.filter((c) => c.riskLevel === 'at-risk').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Risk Center
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Prioritize, segment, and filter customer accounts vulnerable to churn.
        </p>
      </div>

      {/* Summary KPI Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs">
          <span className="text-xs font-medium text-slate-400">Total Filtered Revenue at Risk</span>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            ${totalRevenueAtRisk.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Across {atRiskList.length} matching accounts</p>
        </div>

        <div className="bg-white border border-rose-200/80 rounded-xl p-4 sm:p-5 shadow-xs bg-rose-50/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-700">Critical Priority Accounts</span>
            <AlertOctagon className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-rose-900 mt-1">{criticalCount}</p>
          <p className="text-[11px] text-rose-600/80 mt-0.5">&gt;80% churn probability</p>
        </div>

        <div className="bg-white border border-amber-200/80 rounded-xl p-4 sm:p-5 shadow-xs bg-amber-50/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-700">At Risk (50–80%)</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-amber-900 mt-1">{atRiskCount}</p>
          <p className="text-[11px] text-amber-700/80 mt-0.5">Early intervention window active</p>
        </div>
      </div>

      {/* High-Precision Risk Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <SlidersHorizontal className="w-4 h-4 text-slate-500" />
            <span>Risk Prioritization Filters</span>
          </div>
          <button
            onClick={() => {
              setFilterRiskLevel('all');
              setFilterIndustry('all');
              setFilterMinArr(0);
              setFilterMinInactivity(0);
            }}
            className="text-xs text-blue-600 hover:underline font-medium"
          >
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {/* Risk Level */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Risk Level
            </label>
            <select
              id="filter-risk-level-select"
              value={filterRiskLevel}
              onChange={(e) => setFilterRiskLevel(e.target.value as any)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Levels</option>
              <option value="critical">Critical Only (&gt;80%)</option>
              <option value="at-risk">At Risk (50–80%)</option>
              <option value="monitor">Monitor (30–50%)</option>
              <option value="healthy">Healthy (&lt;30%)</option>
            </select>
          </div>

          {/* Industry */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Industry Segment
            </label>
            <select
              id="filter-industry-select"
              value={filterIndustry}
              onChange={(e) => setFilterIndustry(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Industries</option>
              {industries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>

          {/* Minimum ARR */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Minimum Contract ARR
            </label>
            <select
              id="filter-arr-select"
              value={filterMinArr}
              onChange={(e) => setFilterMinArr(Number(e.target.value))}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value={0}>Any ARR ($0+)</option>
              <option value={30000}>Enterprise Tier (&gt;$30,000)</option>
              <option value={50000}>High-Value (&gt;$50,000)</option>
              <option value={75000}>Strategic Key Accounts (&gt;$75,000)</option>
            </select>
          </div>

          {/* Inactivity Window */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Telemetry Inactivity
            </label>
            <select
              id="filter-inactivity-select"
              value={filterMinInactivity}
              onChange={(e) => setFilterMinInactivity(Number(e.target.value))}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value={0}>Any activity status</option>
              <option value={7}>Inactive &gt;7 days</option>
              <option value={14}>Inactive &gt;14 days</option>
              <option value={30}>Critical drop &gt;30 days</option>
            </select>
          </div>
        </div>
      </div>

      {/* Prioritized Risk Queue */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Prioritized Accounts ({atRiskList.length})
          </h2>
          <span className="text-xs text-slate-400">Ranked by churn severity</span>
        </div>

        {atRiskList.length === 0 ? (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-slate-400 text-xs">
            No accounts match the selected risk filters.
          </div>
        ) : (
          <div className="space-y-2.5">
            {atRiskList.map((customer) => {
              const isCrit = customer.riskLevel === 'critical';
              return (
                <div
                  key={customer.id}
                  className={`p-4 rounded-xl border bg-white shadow-xs hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    isCrit ? 'border-rose-200' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{customer.name}</span>
                      <span className="text-xs text-slate-500">· {customer.company}</span>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          isCrit
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {customer.churnProbability}% Churn Risk
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      Value: <strong className="text-slate-800">${customer.customerValue.toLocaleString()}</strong> · Inactive for{' '}
                      <strong>{customer.usage.daysInactive} days</strong> · {customer.industry}
                    </p>

                    <div className="flex flex-wrap gap-2 text-xs text-slate-600 pt-0.5">
                      {customer.primaryRiskReasons.slice(0, 2).map((r, i) => (
                        <span key={i} className="bg-slate-50 px-2 py-0.5 rounded border border-slate-100 text-[11px]">
                          • {r}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => openExecutionModal(customer)}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs"
                    >
                      Take Action
                    </button>
                    <button
                      onClick={() => viewCustomer360(customer.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold"
                    >
                      View 360
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
