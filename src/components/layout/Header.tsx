import React, { useState } from 'react';
import { useRetention } from '../../context/RetentionContext';
import {
  Menu,
  Bell,
  Search,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  X,
  ExternalLink,
  Building2,
  Sliders,
  UserCheck,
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
    notifications,
    markAllNotificationsRead,
    isNotificationsOpen,
    setIsNotificationsOpen,
    viewCustomer360,
    currentOrganization,
    openOrgSetup,
    currentUser,
    openAuthModal,
    isAuthenticated,
  } = useRetention();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const unreadNotifCount = notifications.filter((n) => n.unread).length;

  const filteredSearchResults = searchQuery.trim()
    ? customers.filter(
        (c) =>
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.industry.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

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
        return 'AI Recommended Actions';
      case 'campaigns':
        return 'Retention Campaigns';
      case 'experiments':
        return 'Intervention Experiments';
      case 'impact':
        return 'Retention Impact & ROI';
      case 'integrations':
        return 'Integrations & Data Sources';
      case 'settings':
        return 'Platform Settings';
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

        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-slate-400 hidden sm:inline">Workspace</span>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <h2 className="text-sm font-semibold text-slate-800 truncate">{getBreadcrumbTitle()}</h2>
        </div>
      </div>

      {/* Center Search / Jump Bar */}
      <div className="flex-1 max-w-md mx-2 relative hidden md:block">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="global-customer-search"
            type="text"
            placeholder="Search customers, accounts, risk factors..."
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
              <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase">
                Matching Accounts ({filteredSearchResults.length})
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
                      <p className="text-[11px] text-slate-400">
                        {customer.subscription.planName} · ${customer.customerValue.toLocaleString()} ARR
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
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
        {/* Workspace Org Setup Shortcut */}
        <button
          id="btn-header-org-setup"
          onClick={() => openOrgSetup('edit')}
          title="Configure Organization Settings & Thresholds"
          className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/50 text-xs font-medium transition-colors"
        >
          <Building2 className="w-3.5 h-3.5 text-indigo-600" />
          <span className="truncate max-w-[120px]">{currentOrganization.name}</span>
          <span className="text-[10px] text-slate-400">Setup</span>
        </button>

        {/* Real-time sync status pill */}
        <div className="hidden 2xl:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-200/60">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Telemetry Active</span>
        </div>

        {/* Quick Demo Persona Switcher */}
        <button
          id="btn-header-persona"
          onClick={() => openAuthModal('personas')}
          title="Switch Active Persona & Roles"
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors"
        >
          <UserCheck className="w-3.5 h-3.5 text-slate-500" />
          <span className="truncate max-w-[100px]">{currentUser.name.split(' ')[0]}</span>
        </button>

        {/* Notifications Bell */}
        <div className="relative">
          <button
            id="btn-header-notifications"
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Alerts"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
            )}
          </button>

          {/* Notifications Dropdown */}
          {isNotificationsOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsNotificationsOpen(false)}
              />
              <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 z-50 bg-white border border-slate-200 rounded-xl shadow-xl p-3">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-800">Retention Alerts</span>
                    {unreadNotifCount > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                        {unreadNotifCount} new
                      </span>
                    )}
                  </div>
                  {unreadNotifCount > 0 && (
                    <button
                      onClick={markAllNotificationsRead}
                      className="text-[11px] text-blue-600 hover:underline font-medium"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        if (n.customerId) viewCustomer360(n.customerId);
                        setIsNotificationsOpen(false);
                      }}
                      className={`p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                        n.unread ? 'bg-rose-50/50 border-rose-100 hover:bg-rose-50' : 'bg-slate-50/70 border-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {n.level === 'critical' ? (
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-slate-800 leading-snug">{n.title}</p>
                          <p className="text-[10px] text-slate-400 mt-1">{n.time}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Quick CSV Data Ingestion CTA */}
        <button
          id="btn-header-upload-csv"
          onClick={openOnboarding}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-xs"
        >
          <UploadCloud className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Import Customer Data</span>
          <span className="sm:hidden">Import</span>
        </button>
      </div>
    </header>
  );
};
