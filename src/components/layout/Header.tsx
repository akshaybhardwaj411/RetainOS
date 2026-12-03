import React, { useState, useMemo } from 'react';
import { useRetention } from '../../context/RetentionContext';
import {
  Menu,
  Search,
  UploadCloud,
  X,
  Settings,
  ArrowLeft,
} from 'lucide-react';

interface HeaderProps {
  setMobileOpen: (open: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({ setMobileOpen }) => {
  const {
    currentTab,
    setCurrentTab,
    openOnboarding,
    customers,
    viewCustomer360,
    orgSettings,
    currentUser,
    canGoBack,
    previousTabLabel,
    goBack,
  } = useRetention();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const currency = orgSettings.currency || '$';

  const { filteredSearchResults, totalSearchMatches } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { filteredSearchResults: [], totalSearchMatches: 0 };

    const matches = [];
    let total = 0;
    for (const c of customers) {
      if (
        c.name.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q)
      ) {
        total++;
        if (matches.length < 15) matches.push(c);
      }
    }
    return { filteredSearchResults: matches, totalSearchMatches: total };
  }, [customers, searchQuery]);

  const getBreadcrumbTitle = () => {
    switch (currentTab) {
      case 'action-center':
        return 'Action Center';
      case 'customers':
        return 'Customer Directory';
      case 'customer-360':
        return 'Customer 360 Profile';
      case 'risk-center':
        return 'Risk Center';
      case 'ai-actions':
        return 'AI Next Best Action';
      case 'action-execution':
        return 'Retention Action Execution';
      case 'impact':
        return 'Impact Dashboard';
      case 'settings':
        return 'Settings';
      default:
        return 'Overview';
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          id="btn-mobile-menu"
          type="button"
          onClick={() => setMobileOpen(true)}
          className="lg:hidden p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors"
          aria-label="Open Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        {canGoBack && (
          <button
            id="btn-header-go-back"
            type="button"
            onClick={goBack}
            title={previousTabLabel ? `Back to ${previousTabLabel}` : 'Go back'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md border border-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        )}

        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-slate-400 hidden sm:inline">RetainAI</span>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <h2 className="text-sm font-semibold text-slate-800 truncate">{getBreadcrumbTitle()}</h2>
        </div>
      </div>

      {/* Global Search */}
      <div className="flex-1 max-w-md mx-2 relative hidden md:block">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="global-customer-search"
            type="text"
            placeholder="Search customers or companies..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            className="w-full pl-9 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Search Results Flyout */}
        {searchOpen && searchQuery.trim().length > 0 && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setSearchOpen(false)}
            />
            <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-slate-200 rounded-lg shadow-lg py-2 max-h-80 overflow-y-auto">
              <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tabular-nums">
                Matching Accounts ({totalSearchMatches.toLocaleString()})
              </div>
              {filteredSearchResults.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-slate-500">
                  No customers found matching &quot;{searchQuery}&quot;
                </div>
              ) : (
                filteredSearchResults.map((customer) => (
                  <button
                    key={customer.id}
                    id={`search-result-${customer.id}`}
                    onClick={() => {
                      viewCustomer360(customer.id);
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between group transition-colors"
                  >
                    <div>
                      <p className="text-xs font-medium text-slate-900 group-hover:text-blue-600 transition-colors">
                        {customer.name} · <span className="text-slate-500">{customer.company}</span>
                      </p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {customer.subscription.planName} · {currency}
                        {customer.customerValue.toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded-full tabular-nums ${
                        customer.riskLevel === 'critical'
                          ? 'bg-rose-50 text-rose-700'
                          : customer.riskLevel === 'at-risk'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {customer.churnProbability}% Risk
                    </span>
                  </button>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          id="btn-header-upload-csv"
          onClick={openOnboarding}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-xs whitespace-nowrap"
        >
          <UploadCloud className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Import CSV</span>
          <span className="sm:hidden">CSV</span>
        </button>

        <button
          id="btn-header-settings"
          onClick={() => setCurrentTab('settings')}
          title="Settings"
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap"
        >
          <Settings className="w-3.5 h-3.5 text-slate-500" />
          <span>{currentUser.name ? currentUser.name.split(' ')[0] : 'Settings'}</span>
        </button>
      </div>
    </header>
  );
};
