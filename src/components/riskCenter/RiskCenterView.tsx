import React, { useState, useMemo, useEffect } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { RiskLevel } from '../../types/retention';
import {
  FEATURE_LABELS,
  ChurnFeatureVector,
  extractFeaturesFromInputs,
  predictChurnFromFeatures,
  predictCustomerChurn,
} from '../../utils/churnModel';
import {
  AlertTriangle,
  AlertOctagon,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  BrainCircuit,
  RefreshCw,
  Activity,
  ShieldAlert,
  Search,
  UploadCloud,
  Sparkles,
  Database,
  Settings,
  UserPlus,
} from 'lucide-react';

const PAGE_SIZE = 25;

type QueueSortOption = 'risk' | 'revenueAtRisk' | 'arr' | 'inactivity';

export const RiskCenterView: React.FC = () => {
  const {
    customers,
    viewCustomer360,
    viewAiActionsForCustomer,
    openExecutionStep,
    openOnboarding,
    openAddCustomer,
    orgSettings,
    churnModel,
    retrainChurnModel,
    setCurrentTab,
    riskSubView,
    setRiskSubView,
  } = useRetention();

  const currency = orgSettings.currency || '$';
  const criticalCutoff = orgSettings.riskThresholdCritical || 80;
  const atRiskCutoff = orgSettings.riskThresholdAtRisk || 50;

  const activeView = riskSubView;
  const setActiveView = setRiskSubView;

  // Queue filters & search/sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<QueueSortOption>('revenueAtRisk');
  const [filterRiskLevel, setFilterRiskLevel] = useState<RiskLevel | 'all'>('all');
  const [filterIndustry, setFilterIndustry] = useState<string>('all');
  const [filterMinArr, setFilterMinArr] = useState<number>(0);
  const [filterMinInactivity, setFilterMinInactivity] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState(1);

  // What-If ML Simulator state
  const [simDaysInactive, setSimDaysInactive] = useState<number>(28);
  const [simOpenTickets, setSimOpenTickets] = useState<number>(2);
  const [simWauChange, setSimWauChange] = useState<number>(-42);
  const [simFeatureAdoption, setSimFeatureAdoption] = useState<number>(38);
  const [simSeatUtil, setSimSeatUtil] = useState<number>(46);
  const [simArr, setSimArr] = useState<number>(52000);

  const simPrediction = useMemo(() => {
    const vector = extractFeaturesFromInputs({
      daysInactive: simDaysInactive,
      openTickets: simOpenTickets,
      wauChangePercent: simWauChange,
      coreFeatureAdoptionPercent: simFeatureAdoption,
      licenseUtilizationPercent: simSeatUtil,
      arr: simArr,
    });
    return predictChurnFromFeatures(vector, churnModel, criticalCutoff, atRiskCutoff);
  }, [
    simDaysInactive,
    simOpenTickets,
    simWauChange,
    simFeatureAdoption,
    simSeatUtil,
    simArr,
    churnModel,
    criticalCutoff,
    atRiskCutoff,
  ]);

  const loadCustomerIntoSimulator = (customerId: string) => {
    const target = customers.find((c) => c.id === customerId);
    if (!target) return;
    setSimDaysInactive(target.usage.daysInactive);
    setSimOpenTickets(target.supportTickets.filter((t) => t.status !== 'resolved').length);
    setSimWauChange(target.usage.wauChangePercent);
    setSimFeatureAdoption(target.usage.coreFeatureAdoptionPercent);
    setSimSeatUtil(target.usage.licenseUtilizationPercent);
    setSimArr(target.customerValue);
  };

  // Distinct industries
  const industries = useMemo(() => {
    const set = new Set(customers.map((c) => c.industry));
    return Array.from(set);
  }, [customers]);

  // Global risk distribution across all loaded customers
  const portfolioCounts = useMemo(() => {
    let critical = 0;
    let atRisk = 0;
    let monitor = 0;
    let healthy = 0;
    for (const c of customers) {
      if (c.riskLevel === 'critical') critical++;
      else if (c.riskLevel === 'at-risk') atRisk++;
      else if (c.riskLevel === 'monitor') monitor++;
      else healthy++;
    }
    return { critical, atRisk, monitor, healthy, total: customers.length };
  }, [customers]);

  const atRiskList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (q) {
          const matches =
            c.name.toLowerCase().includes(q) ||
            c.company.toLowerCase().includes(q) ||
            c.contactEmail.toLowerCase().includes(q) ||
            c.primaryRiskReasons.some((r) => r.toLowerCase().includes(q));
          if (!matches) return false;
        }
        if (filterRiskLevel !== 'all' && c.riskLevel !== filterRiskLevel) return false;
        if (filterIndustry !== 'all' && c.industry !== filterIndustry) return false;
        if (c.customerValue < filterMinArr) return false;
        if ((c.usage.daysInactive || 0) < filterMinInactivity) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'revenueAtRisk') {
          const revDiff = (b.revenueAtRisk || 0) - (a.revenueAtRisk || 0);
          if (revDiff !== 0) return revDiff;
          return b.churnProbability - a.churnProbability;
        }
        if (sortBy === 'arr') return b.customerValue - a.customerValue;
        if (sortBy === 'inactivity') return (b.usage.daysInactive || 0) - (a.usage.daysInactive || 0);
        const probDiff = b.churnProbability - a.churnProbability;
        if (probDiff !== 0) return probDiff;
        return (b.revenueAtRisk || 0) - (a.revenueAtRisk || 0);
      });
  }, [
    customers,
    searchQuery,
    sortBy,
    filterRiskLevel,
    filterIndustry,
    filterMinArr,
    filterMinInactivity,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    sortBy,
    filterRiskLevel,
    filterIndustry,
    filterMinArr,
    filterMinInactivity,
    customers.length,
  ]);

  const { totalRevenueAtRisk, criticalCount, atRiskCount } = useMemo(() => {
    let rev = 0;
    let crit = 0;
    let risk = 0;
    for (const c of atRiskList) {
      rev += c.revenueAtRisk || 0;
      if (c.riskLevel === 'critical') crit++;
      else if (c.riskLevel === 'at-risk') risk++;
    }
    return { totalRevenueAtRisk: rev, criticalCount: crit, atRiskCount: risk };
  }, [atRiskList]);

  const totalPages = Math.max(1, Math.ceil(atRiskList.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRiskList = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return atRiskList.slice(start, start + PAGE_SIZE);
  }, [atRiskList, safePage]);

  const sortedWeights = useMemo(() => {
    if (!churnModel) return [];
    const keys = Object.keys(churnModel.weights) as (keyof ChurnFeatureVector)[];
    const maxAbs = Math.max(0.1, ...keys.map((k) => Math.abs(churnModel.weights[k])));
    return keys
      .map((key) => ({
        key,
        label: FEATURE_LABELS[key],
        weight: churnModel.weights[key],
        barPct: Math.round((Math.abs(churnModel.weights[key]) / maxAbs) * 100),
      }))
      .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
  }, [churnModel]);

  const maxLoss = Math.max(0.1, ...(churnModel?.metrics.lossHistory || [0.7]));

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    filterRiskLevel !== 'all' ||
    filterIndustry !== 'all' ||
    filterMinArr > 0 ||
    filterMinInactivity > 0 ||
    sortBy !== 'revenueAtRisk';

  const resetAllFilters = () => {
    setSearchQuery('');
    setSortBy('revenueAtRisk');
    setFilterRiskLevel('all');
    setFilterIndustry('all');
    setFilterMinArr(0);
    setFilterMinInactivity(0);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Risk Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Prioritize at-risk accounts, inspect ML churn drivers, and train or restore the prediction model.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <div className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200">
            <button
              id="btn-risk-tab-queue"
              type="button"
              onClick={() => setActiveView('queue')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'queue'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>At-Risk Queue</span>
            </button>
            <button
              id="btn-risk-tab-ml"
              type="button"
              onClick={() => setActiveView('ml-model')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'ml-model'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              <span>ML Churn Model</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCurrentTab('settings')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            title="Manage dataset and model in Settings"
          >
            <Settings className="w-3.5 h-3.5 text-slate-500" />
            <span>Data &amp; Model Settings</span>
          </button>
        </div>
      </div>

      {activeView === 'queue' && (
        <>
          {/* Untrained / Deleted ML Model Alert Banner */}
          {churnModel === null && customers.length > 0 && (
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-950 space-y-0.5">
                  <p className="font-bold">ML churn prediction model not trained yet</p>
                  <p className="text-amber-800">
                    {customers.length >= 4
                      ? `Train Logistic Regression directly on your ${customers.length.toLocaleString()} customer accounts to unlock learned weights and evaluation metrics.`
                      : `Add or import at least 4 customer accounts (${customers.length}/4 loaded) to train your custom Logistic Regression model.`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={customers.length < 4}
                  onClick={retrainChurnModel}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Train Model on Dataset
                </button>
              </div>
            </div>
          )}

          {/* Empty Dataset State */}
          {customers.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
              <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-500">
                <Database className="w-5 h-5" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h2 className="text-base font-bold text-slate-900">No Customer Dataset Loaded</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Upload your customer CSV dataset or add customer records manually to calculate churn risk and train the prediction model.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  id="btn-risk-empty-import"
                  onClick={openOnboarding}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Import Customer CSV</span>
                </button>
                <button
                  type="button"
                  id="btn-risk-empty-add"
                  onClick={openAddCustomer}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                  <span>Add Customer Manually</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Summary KPI Ribbon */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
                <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
                  <span className="text-xs font-medium text-slate-500">Filtered Revenue at Risk</span>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {currency}
                    {totalRevenueAtRisk.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Across {atRiskList.length.toLocaleString()} matching accounts
                  </p>
                </div>

                <div className="bg-rose-50/30 border border-rose-200 rounded-xl p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-700">Critical Priority Accounts</span>
                    <AlertOctagon className="w-4 h-4 text-rose-600" />
                  </div>
                  <p className="text-2xl font-bold text-rose-900 mt-1">{criticalCount.toLocaleString()}</p>
                  <p className="text-[11px] text-rose-700/80 mt-0.5">
                    &ge;{criticalCutoff}% churn probability
                  </p>
                </div>

                <div className="bg-amber-50/30 border border-amber-200 rounded-xl p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-800">
                      At Risk ({atRiskCutoff}–{criticalCutoff - 1}%)
                    </span>
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  </div>
                  <p className="text-2xl font-bold text-amber-900 mt-1">{atRiskCount.toLocaleString()}</p>
                  <p className="text-[11px] text-amber-800/80 mt-0.5">Early intervention window</p>
                </div>
              </div>

              {/* Portfolio Risk Tier Quick-Filter Strip */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-900">Portfolio Risk Distribution</span>
                  <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                    {(
                      [
                        { id: 'all' as const, label: 'All', count: portfolioCounts.total },
                        { id: 'critical' as const, label: 'Critical', count: portfolioCounts.critical },
                        { id: 'at-risk' as const, label: 'At Risk', count: portfolioCounts.atRisk },
                        { id: 'monitor' as const, label: 'Monitor', count: portfolioCounts.monitor },
                        { id: 'healthy' as const, label: 'Healthy', count: portfolioCounts.healthy },
                      ] as const
                    ).map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setFilterRiskLevel(tier.id)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          filterRiskLevel === tier.id
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {tier.label} ({tier.count.toLocaleString()})
                      </button>
                    ))}
                  </div>
                </div>

                {portfolioCounts.total > 0 && (
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                    <div
                      style={{ width: `${(portfolioCounts.critical / portfolioCounts.total) * 100}%` }}
                      className="h-full bg-rose-500"
                      title={`Critical: ${portfolioCounts.critical}`}
                    />
                    <div
                      style={{ width: `${(portfolioCounts.atRisk / portfolioCounts.total) * 100}%` }}
                      className="h-full bg-amber-400"
                      title={`At Risk: ${portfolioCounts.atRisk}`}
                    />
                    <div
                      style={{ width: `${(portfolioCounts.monitor / portfolioCounts.total) * 100}%` }}
                      className="h-full bg-blue-500"
                      title={`Monitor: ${portfolioCounts.monitor}`}
                    />
                    <div
                      style={{ width: `${(portfolioCounts.healthy / portfolioCounts.total) * 100}%` }}
                      className="h-full bg-emerald-500"
                      title={`Healthy: ${portfolioCounts.healthy}`}
                    />
                  </div>
                )}
              </div>

              {/* High-Precision Risk Search & Filter Bar */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                    <span>Search &amp; Prioritization Filters</span>
                  </div>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="text-xs text-blue-600 hover:underline font-semibold"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
                  <div className="lg:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Search Account or Risk Signal
                    </label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="risk-queue-search"
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Customer, company, email, or driver..."
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-2 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Sort Queue By
                    </label>
                    <select
                      id="sort-risk-queue-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as QueueSortOption)}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                    >
                      <option value="revenueAtRisk">Highest Revenue at Risk (Default)</option>
                      <option value="risk">Highest Churn Risk</option>
                      <option value="arr">Highest Contract ARR</option>
                      <option value="inactivity">Most Days Inactive</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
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

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Min ARR
                      </label>
                      <select
                        id="filter-arr-select"
                        value={filterMinArr}
                        onChange={(e) => setFilterMinArr(Number(e.target.value))}
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value={0}>Any</option>
                        <option value={30000}>{currency}30k+</option>
                        <option value={50000}>{currency}50k+</option>
                        <option value={75000}>{currency}75k+</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Inactivity
                      </label>
                      <select
                        id="filter-inactivity-select"
                        value={filterMinInactivity}
                        onChange={(e) => setFilterMinInactivity(Number(e.target.value))}
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value={0}>Any</option>
                        <option value={7}>&gt;7d</option>
                        <option value={14}>&gt;14d</option>
                        <option value={30}>&gt;30d</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Prioritized Risk Queue */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-bold text-slate-900 tabular-nums">
                      Prioritized Accounts ({atRiskList.length.toLocaleString()})
                    </h2>
                    {sortBy === 'revenueAtRisk' && (
                      <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200/80 px-2.5 py-0.5 rounded-full">
                        Grouped &amp; ordered by highest revenue at risk
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">
                    {churnModel
                      ? `Scored by ${churnModel.algorithm} (${churnModel.version})`
                      : 'ML model inactive — showing stored account risk scores'}
                  </span>
                </div>

                {atRiskList.length === 0 ? (
                  <div className="p-8 bg-white border border-slate-200 rounded-xl text-center space-y-2">
                    <p className="text-slate-600 text-xs font-medium">
                      No accounts match the selected filters.
                    </p>
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Clear active filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {paginatedRiskList.map((customer, idx) => {
                      const rankNum = (safePage - 1) * PAGE_SIZE + idx + 1;
                      const isCrit = customer.riskLevel === 'critical';
                      const openTicketsCount = customer.supportTickets.filter(
                        (t) => t.status !== 'resolved'
                      ).length;
                      const topMlDriver = churnModel
                        ? predictCustomerChurn(
                            customer,
                            churnModel,
                            criticalCutoff,
                            atRiskCutoff
                          ).contributions.find((item) => item.direction === 'increases-risk')
                        : null;

                      return (
                        <div
                          key={customer.id}
                          className={`p-4 rounded-xl border bg-white hover:border-slate-300 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                            isCrit ? 'border-rose-200' : 'border-slate-200'
                          }`}
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-md tabular-nums">
                                #{rankNum}
                              </span>
                              <span className="text-sm font-bold text-slate-900">{customer.name}</span>
                              <span className="text-slate-400">·</span>
                              <span className="text-slate-600 font-medium">{customer.company}</span>
                              <span className="text-slate-400">·</span>
                              <span className="font-bold text-xs px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200/80 tabular-nums">
                                At Risk: {currency}{(customer.revenueAtRisk || 0).toLocaleString()}
                              </span>
                              <span
                                className={`font-semibold tabular-nums px-2 py-0.5 rounded-md text-xs ${
                                  isCrit
                                    ? 'bg-rose-100 text-rose-800'
                                    : customer.riskLevel === 'at-risk'
                                    ? 'bg-amber-100 text-amber-800'
                                    : customer.riskLevel === 'monitor'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {customer.churnProbability}% Churn Risk ({customer.riskLevel})
                              </span>
                            </div>

                            <p className="text-xs text-slate-500 tabular-nums">
                              ARR:{' '}
                              <strong className="text-slate-800">
                                {currency}
                                {customer.customerValue.toLocaleString()}
                              </strong>{' '}
                              · At Risk:{' '}
                              <strong className="text-rose-700">
                                {currency}
                                {(customer.revenueAtRisk || 0).toLocaleString()}
                              </strong>{' '}
                              · Inactive <strong>{customer.usage.daysInactive}d</strong> · Open tickets:{' '}
                              <strong>{openTicketsCount}</strong> · {customer.industry}
                            </p>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 pt-0.5">
                              {topMlDriver && (
                                <span className="font-medium text-blue-700 tabular-nums">
                                  ML Driver: {topMlDriver.label} ({topMlDriver.rawValue}, +
                                  {topMlDriver.impactPercent}%)
                                </span>
                              )}
                              {customer.primaryRiskReasons.slice(0, 2).map((r, i) => (
                                <span key={i} className="text-slate-600">
                                  • {r}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            <button
                              type="button"
                              onClick={() => openExecutionStep(customer)}
                              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                            >
                              Take Action
                            </button>
                            <button
                              type="button"
                              onClick={() => viewAiActionsForCustomer(customer.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                            >
                              <Sparkles className="w-3 h-3 text-blue-600" />
                              <span>AI Advisor</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => viewCustomer360(customer.id)}
                              className="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                            >
                              View 360
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {totalPages > 1 && (
                      <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
                        <span className="tabular-nums">
                          Showing {(safePage - 1) * PAGE_SIZE + 1}–
                          {Math.min(safePage * PAGE_SIZE, atRiskList.length)} of{' '}
                          {atRiskList.length.toLocaleString()}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={safePage <= 1}
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            <span>Prev</span>
                          </button>
                          <span className="text-slate-700 font-semibold tabular-nums">
                            Page {safePage} of {totalPages.toLocaleString()}
                          </span>
                          <button
                            type="button"
                            disabled={safePage >= totalPages}
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
                          >
                            <span>Next</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}

      {activeView === 'ml-model' && (
        <>
          {churnModel === null ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto text-blue-600">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <div className="max-w-lg mx-auto space-y-1.5">
                <h2 className="text-base font-bold text-slate-900">No Trained ML Churn Model</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Train the L2-regularized Logistic Regression model directly on your workspace customer dataset ({customers.length.toLocaleString()} records loaded) to view real evaluation metrics, learned weights, and confusion matrix.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  id="btn-ml-empty-train"
                  type="button"
                  disabled={customers.length < 4}
                  onClick={retrainChurnModel}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {customers.length < 4
                      ? `Need ≥4 Accounts to Train (${customers.length} loaded)`
                      : `Train Model on Dataset (${customers.length.toLocaleString()} rows)`}
                  </span>
                </button>
                {customers.length < 4 && (
                  <>
                    <button
                      type="button"
                      onClick={openOnboarding}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      <UploadCloud className="w-3.5 h-3.5 text-blue-600" />
                      <span>Import CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={openAddCustomer}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                      <span>Add Customer</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Model Header & Training Controls */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <h2 className="text-base font-bold text-slate-900">{churnModel.algorithm}</h2>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono font-semibold text-blue-700">{churnModel.version}</span>
                  </div>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Source: <strong className="text-slate-700">{churnModel.trainingSource}</strong> ·{' '}
                    {churnModel.metrics.sampleCount.toLocaleString()} samples (
                    {churnModel.metrics.positiveCount.toLocaleString()} positive churn labels) · Bias{' '}
                    <span className="font-mono">{churnModel.bias}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    id="btn-train-churn-model"
                    type="button"
                    disabled={customers.length < 4}
                    onClick={retrainChurnModel}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retrain Model on Dataset ({customers.length.toLocaleString()})</span>
                  </button>
                </div>
              </div>

              {/* Model Evaluation Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
                {[
                  {
                    label: 'Accuracy',
                    value: `${churnModel.metrics.accuracy}%`,
                    hint: 'Overall correct predictions',
                  },
                  {
                    label: 'Precision',
                    value: `${churnModel.metrics.precision}%`,
                    hint: 'Flagged risks that truly churn',
                  },
                  {
                    label: 'Recall',
                    value: `${churnModel.metrics.recall}%`,
                    hint: 'Actual churners detected',
                  },
                  {
                    label: 'F1 Score',
                    value: `${churnModel.metrics.f1Score}%`,
                    hint: 'Precision & recall balance',
                  },
                  {
                    label: 'ROC-AUC',
                    value: churnModel.metrics.rocAuc.toFixed(2),
                    hint: 'Class separation quality (0–1)',
                  },
                ].map((m) => (
                  <div key={m.label} className="bg-white border border-slate-200 rounded-xl p-4">
                    <span className="text-xs font-medium text-slate-500">{m.label}</span>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{m.value}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{m.hint}</p>
                  </div>
                ))}
              </div>

              {/* Formula & Training Summary */}
              <div className="bg-blue-50/50 border border-blue-200/80 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h3 className="text-xs font-bold text-blue-950">
                    How Predictions Are Calculated (Sigmoid Classification)
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    Each customer&apos;s 6 behavioral metrics are standardized and multiplied by learned weights (β) via gradient descent, then passed through the sigmoid function to output a 0–100% churn probability.
                  </p>
                </div>
                <code className="text-xs font-mono bg-white px-3 py-1.5 rounded-lg border border-blue-200 text-blue-900 shrink-0">
                  P(Churn) = 1 / (1 + e^-(bias + Σ wᵢ·zᵢ))
                </code>
              </div>

              {/* Analytical Two-Column Workspace */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Feature Weights + Confusion Matrix & Loss */}
                <div className="lg:col-span-6 space-y-5">
                  {/* Feature Weights */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Learned Feature Weights (Standardized β)
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Gradient descent coefficients showing how strongly each behavioral signal drives churn probability.
                      </p>
                    </div>

                    <div className="space-y-3 tabular-nums">
                      {sortedWeights.map((item) => (
                        <div key={item.key} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-800">{item.label}</span>
                            <span
                              className={`font-mono font-semibold ${
                                item.weight >= 0 ? 'text-rose-700' : 'text-emerald-700'
                              }`}
                            >
                              {item.weight >= 0 ? '+' : ''}
                              {item.weight.toFixed(3)}
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${Math.max(8, item.barPct)}%` }}
                              className={`h-full rounded-full ${
                                item.weight >= 0 ? 'bg-blue-600' : 'bg-emerald-500'
                              }`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Confusion Matrix + Loss Curve */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Validation Confusion Matrix</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Evaluated on held-out validation split at {atRiskCutoff}% threshold.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 tabular-nums text-xs">
                      <div className="p-3.5 rounded-lg border border-emerald-200 bg-emerald-50/50">
                        <span className="text-[11px] font-semibold text-emerald-700">
                          True Positive (TP)
                        </span>
                        <p className="text-xl font-bold text-emerald-900 mt-0.5">
                          {churnModel.metrics.confusionMatrix.tp}
                        </p>
                        <p className="text-[11px] text-emerald-700/80">Correctly flagged at-risk</p>
                      </div>
                      <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/50">
                        <span className="text-[11px] font-semibold text-amber-700">
                          False Positive (FP)
                        </span>
                        <p className="text-xl font-bold text-amber-900 mt-0.5">
                          {churnModel.metrics.confusionMatrix.fp}
                        </p>
                        <p className="text-[11px] text-amber-700/80">Healthy flagged as risk</p>
                      </div>
                      <div className="p-3.5 rounded-lg border border-rose-200 bg-rose-50/50">
                        <span className="text-[11px] font-semibold text-rose-700">
                          False Negative (FN)
                        </span>
                        <p className="text-xl font-bold text-rose-900 mt-0.5">
                          {churnModel.metrics.confusionMatrix.fn}
                        </p>
                        <p className="text-[11px] text-rose-700/80">Missed churn signal</p>
                      </div>
                      <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
                        <span className="text-[11px] font-semibold text-slate-500">
                          True Negative (TN)
                        </span>
                        <p className="text-xl font-bold text-slate-900 mt-0.5">
                          {churnModel.metrics.confusionMatrix.tn}
                        </p>
                        <p className="text-[11px] text-slate-500">Correctly predicted retained</p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">Training Cross-Entropy Loss</span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          Final:{' '}
                          {churnModel.metrics.lossHistory[
                            churnModel.metrics.lossHistory.length - 1
                          ]?.toFixed(3)}
                        </span>
                      </div>
                      <div className="flex items-end gap-1.5 h-14 pt-2">
                        {churnModel.metrics.lossHistory.map((loss, idx) => (
                          <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                            <div
                              style={{ height: `${Math.max(14, Math.round((loss / maxLoss) * 100))}%` }}
                              className="w-full bg-blue-600/80 rounded-t-sm"
                              title={`Checkpoint ${idx + 1}: ${loss}`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Live What-If Churn Predictor Simulator */}
                <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-blue-600" />
                        <span>Live What-If Churn Simulator</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Adjust telemetry inputs to observe real-time sigmoid prediction and feature contributions.
                      </p>
                    </div>

                    {customers.length > 0 && (
                      <select
                        aria-label="Load customer telemetry into simulator"
                        onChange={(e) => {
                          if (e.target.value) loadCustomerIntoSimulator(e.target.value);
                        }}
                        defaultValue=""
                        className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium"
                      >
                        <option value="" disabled>
                          Load customer preset...
                        </option>
                        {customers.slice(0, 25).map((cust) => (
                          <option key={cust.id} value={cust.id}>
                            {cust.company} ({cust.churnProbability}%)
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Prediction Output Banner */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4 tabular-nums">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500">
                        Predicted Churn Probability
                      </span>
                      <div className="flex items-baseline gap-2.5 mt-1">
                        <span
                          className={`text-3xl font-extrabold ${
                            simPrediction.riskLevel === 'critical'
                              ? 'text-rose-700'
                              : simPrediction.riskLevel === 'at-risk'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {simPrediction.probability}%
                        </span>
                        <span className="text-xs font-mono text-slate-500">
                          z = {simPrediction.logOdds}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-bold uppercase ${
                        simPrediction.riskLevel === 'critical'
                          ? 'text-rose-700'
                          : simPrediction.riskLevel === 'at-risk'
                          ? 'text-amber-700'
                          : simPrediction.riskLevel === 'monitor'
                          ? 'text-blue-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {simPrediction.riskLevel}
                    </span>
                  </div>

                  {/* Interactive Sliders */}
                  <div className="space-y-3.5 text-xs tabular-nums">
                    <div>
                      <div className="flex justify-between font-semibold text-slate-700 mb-1">
                        <span>Days Inactive</span>
                        <span className="font-mono">{simDaysInactive} days</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={60}
                        value={simDaysInactive}
                        onChange={(e) => setSimDaysInactive(Number(e.target.value))}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-semibold text-slate-700 mb-1">
                        <span>Open Support Tickets</span>
                        <span className="font-mono">{simOpenTickets}</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={8}
                        value={simOpenTickets}
                        onChange={(e) => setSimOpenTickets(Number(e.target.value))}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-semibold text-slate-700 mb-1">
                        <span>Weekly Active User Change (%)</span>
                        <span className="font-mono">
                          {simWauChange > 0 ? '+' : ''}
                          {simWauChange}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-80}
                        max={40}
                        step={2}
                        value={simWauChange}
                        onChange={(e) => setSimWauChange(Number(e.target.value))}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <div className="flex justify-between font-semibold text-slate-700 mb-1">
                          <span>Feature Adoption</span>
                          <span className="font-mono">{simFeatureAdoption}%</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          value={simFeatureAdoption}
                          onChange={(e) => setSimFeatureAdoption(Number(e.target.value))}
                          className="w-full accent-blue-600 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between font-semibold text-slate-700 mb-1">
                          <span>Seat Utilization</span>
                          <span className="font-mono">{simSeatUtil}%</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          value={simSeatUtil}
                          onChange={(e) => setSimSeatUtil(Number(e.target.value))}
                          className="w-full accent-blue-600 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between font-semibold text-slate-700 mb-1">
                        <span>Annual Contract Value (ARR)</span>
                        <span className="font-mono">
                          {currency}
                          {simArr.toLocaleString()}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={5000}
                        max={150000}
                        step={5000}
                        value={simArr}
                        onChange={(e) => setSimArr(Number(e.target.value))}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Per-Feature Contribution Breakdown */}
                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    <h4 className="text-xs font-bold text-slate-800">
                      Real-Time Feature Contributions
                    </h4>
                    <div className="space-y-1.5 text-xs tabular-nums">
                      {simPrediction.contributions.slice(0, 5).map((item) => (
                        <div
                          key={item.key}
                          className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-100"
                        >
                          <span className="text-slate-700 font-medium">
                            {item.label} <span className="text-slate-400">({item.rawValue})</span>
                          </span>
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
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
