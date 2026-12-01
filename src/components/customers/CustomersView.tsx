import React, { useState, useMemo } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { Customer, RiskLevel } from '../../types/retention';
import {
  Search,
  Filter,
  ArrowUpDown,
  ChevronRight,
  ShieldAlert,
  Sparkles,
  ExternalLink,
  Plus,
} from 'lucide-react';

export const CustomersView: React.FC = () => {
  const { customers, viewCustomer360, openExecutionModal, openOnboarding } = useRetention();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRiskFilter, setSelectedRiskFilter] = useState<RiskLevel | 'all'>('all');
  const [sortBy, setSortBy] = useState<'risk' | 'value' | 'lastActivity'>('risk');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const filteredCustomers = useMemo(() => {
    let result = [...customers];

    // Search
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.company.toLowerCase().includes(q) ||
          c.industry.toLowerCase().includes(q)
      );
    }

    // Risk Filter
    if (selectedRiskFilter !== 'all') {
      result = result.filter((c) => c.riskLevel === selectedRiskFilter);
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'risk') {
        comparison = b.churnProbability - a.churnProbability;
      } else if (sortBy === 'value') {
        comparison = b.customerValue - a.customerValue;
      } else if (sortBy === 'lastActivity') {
        comparison = (b.usage.daysInactive || 0) - (a.usage.daysInactive || 0);
      }
      return sortOrder === 'desc' ? comparison : -comparison;
    });

    return result;
  }, [customers, searchTerm, selectedRiskFilter, sortBy, sortOrder]);

  const handleSortToggle = (field: 'risk' | 'value' | 'lastActivity') => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const getRiskBadge = (level: RiskLevel, prob: number) => {
    switch (level) {
      case 'critical':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/60">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            {prob}% Critical
          </span>
        );
      case 'at-risk':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/60">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            {prob}% At Risk
          </span>
        );
      case 'monitor':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200/60">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            {prob}% Monitor
          </span>
        );
      case 'healthy':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {prob}% Healthy
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header & Meta */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Customer Directory
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Browse all monitored accounts, monitor health signals, and initiate retention interventions.
          </p>
        </div>

        <button
          id="btn-directory-add-customer"
          onClick={openOnboarding}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Upload Customer CSV</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="directory-search-input"
            type="text"
            placeholder="Search accounts or companies..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Risk Level Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          <span className="text-xs text-slate-400 mr-1 hidden sm:inline">Health:</span>
          {(['all', 'critical', 'at-risk', 'monitor', 'healthy'] as const).map((lvl) => (
            <button
              key={lvl}
              id={`filter-risk-${lvl}`}
              onClick={() => setSelectedRiskFilter(lvl)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors ${
                selectedRiskFilter === lvl
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
              }`}
            >
              {lvl === 'all' ? 'All Accounts' : lvl.replace('-', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4 sm:px-6">Customer</th>
                <th className="py-3 px-3">
                  <button
                    onClick={() => handleSortToggle('risk')}
                    className="flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Churn Risk</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">
                  <button
                    onClick={() => handleSortToggle('value')}
                    className="flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Customer Value</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">Revenue at Risk</th>
                <th className="py-3 px-3">
                  <button
                    onClick={() => handleSortToggle('lastActivity')}
                    className="flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Last Activity</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">Recommended Action</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No customers match the current criteria.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    id={`customer-row-${customer.id}`}
                    className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                    onClick={() => viewCustomer360(customer.id)}
                  >
                    {/* Customer */}
                    <td className="py-3.5 px-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-700 shrink-0">
                          {customer.logoText}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                            {customer.name}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">{customer.company}</p>
                        </div>
                      </div>
                    </td>

                    {/* Churn Risk */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {getRiskBadge(customer.riskLevel, customer.churnProbability)}
                    </td>

                    {/* Customer Value */}
                    <td className="py-3.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                      ${customer.customerValue.toLocaleString()}
                    </td>

                    {/* Revenue at Risk */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {customer.revenueAtRisk > 0 ? (
                        <span className="font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-100">
                          ${customer.revenueAtRisk.toLocaleString()}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-medium">$0</span>
                      )}
                    </td>

                    {/* Last Activity */}
                    <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">
                      {customer.lastActivityDate}
                    </td>

                    {/* Recommended Action */}
                    <td className="py-3.5 px-3 max-w-xs">
                      <span className="text-blue-700 font-medium truncate block bg-blue-50/80 px-2 py-0.5 rounded text-[11px] border border-blue-100/60">
                        {customer.recommendedAction.title}
                      </span>
                    </td>

                    {/* Actions */}
                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-2">
                        <button
                          id={`btn-act-${customer.id}`}
                          onClick={() => openExecutionModal(customer)}
                          className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-medium text-[11px] shadow-xs transition-colors"
                        >
                          Act
                        </button>
                        <button
                          id={`btn-360-${customer.id}`}
                          onClick={() => viewCustomer360(customer.id)}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100 transition-colors"
                          title="View Customer 360"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Directory Footer summary */}
        <div className="p-3 bg-slate-50/60 border-t border-slate-200 text-xs text-slate-500 flex items-center justify-between">
          <span>Showing {filteredCustomers.length} of {customers.length} total customer accounts</span>
          <span className="font-medium text-slate-700">Click any row to open Customer 360 Profile</span>
        </div>
      </div>
    </div>
  );
};
