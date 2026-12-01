import React, { useState } from 'react';
import { useRetention, NavigationTab } from '../../context/RetentionContext';
import {
  ShieldAlert,
  Users,
  Compass,
  Sparkles,
  SendHorizontal,
  FlaskConical,
  BarChart3,
  Cable,
  Settings,
  Building2,
  ChevronDown,
  LogOut,
  UploadCloud,
  Check,
  Plus,
  Sliders,
  UserCheck,
  LogIn,
} from 'lucide-react';

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, setMobileOpen }) => {
  const {
    currentTab,
    setCurrentTab,
    currentOrganization,
    organizations,
    switchOrganization,
    openOrgSetup,
    currentUser,
    logout,
    openAuthModal,
    isAuthenticated,
    openOnboarding,
    customers,
  } = useRetention();

  const [orgDropdownOpen, setOrgDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const criticalCount = customers.filter((c) => c.riskLevel === 'critical').length;
  const atRiskCount = customers.filter((c) => c.riskLevel === 'at-risk').length;

  const primaryNavItems: { id: NavigationTab; label: string; icon: React.FC<{ className?: string }>; badge?: number; badgeColor?: string }[] = [
    { id: 'action-center', label: 'Action Center', icon: Compass, badge: criticalCount > 0 ? criticalCount : undefined, badgeColor: 'bg-rose-100 text-rose-700' },
    { id: 'customers', label: 'Customers', icon: Users, badge: customers.length },
    { id: 'risk-center', label: 'Risk Center', icon: ShieldAlert, badge: criticalCount + atRiskCount, badgeColor: 'bg-amber-100 text-amber-700' },
    { id: 'ai-actions', label: 'AI Actions', icon: Sparkles },
    { id: 'campaigns', label: 'Campaigns', icon: SendHorizontal },
    { id: 'experiments', label: 'Experiments', icon: FlaskConical },
    { id: 'impact', label: 'Impact', icon: BarChart3 },
  ];

  const secondaryNavItems: { id: NavigationTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'integrations', label: 'Integrations', icon: Cable },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNavClick = (tab: NavigationTab) => {
    setCurrentTab(tab);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:static top-0 left-0 bottom-0 z-50 w-64 bg-slate-50 border-r border-slate-200 flex flex-col transition-transform duration-200 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header & Organization Switcher */}
        <div className="p-4 border-b border-slate-200/80 bg-white relative">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-semibold text-sm shadow-xs">
              <ShieldAlert className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-sm font-bold text-slate-900 leading-tight truncate">
                RetentionOS
              </h1>
              <p className="text-xs text-slate-500 truncate">AI Customer Retention</p>
            </div>
          </div>

          {/* Organization Switcher Pill */}
          <div className="relative mt-3">
            <button
              id="org-switcher-pill"
              type="button"
              onClick={() => setOrgDropdownOpen(!orgDropdownOpen)}
              className="w-full p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200/90 flex items-center justify-between text-xs text-slate-800 transition-colors text-left group"
            >
              <div className="flex items-center gap-2 truncate min-w-0">
                <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <div className="truncate">
                  <span className="font-semibold block truncate leading-tight text-slate-900">
                    {currentOrganization.name}
                  </span>
                  <span className="text-[10px] text-slate-500 font-normal uppercase tracking-wider">
                    {currentOrganization.planTier || 'enterprise'} • {currentOrganization.membersCount || 1} seats
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 shrink-0 ml-1 transition-transform ${
                  orgDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Org Dropdown Menu */}
            {orgDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setOrgDropdownOpen(false)}
                />
                <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Organizations & Workspaces
                  </div>
                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                    {organizations.map((org) => {
                      const isActive = org.id === currentOrganization.id;
                      return (
                        <button
                          key={org.id}
                          id={`select-org-${org.id}`}
                          type="button"
                          onClick={() => {
                            switchOrganization(org.id);
                            setOrgDropdownOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-left flex items-center justify-between transition-colors ${
                            isActive ? 'bg-indigo-50/70 text-indigo-950 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="truncate pr-2">
                            <p className="text-xs font-medium truncate">{org.name}</p>
                            <p className="text-[10px] text-slate-400 truncate">{org.domain}</p>
                          </div>
                          {isActive && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-slate-100 mt-1 pt-1 px-1.5 space-y-0.5">
                    <button
                      id="btn-edit-active-org"
                      type="button"
                      onClick={() => {
                        setOrgDropdownOpen(false);
                        openOrgSetup('edit');
                      }}
                      className="w-full px-2.5 py-1.5 text-xs text-slate-700 hover:text-indigo-600 hover:bg-slate-50 rounded-lg flex items-center gap-2 transition"
                    >
                      <Sliders className="w-3.5 h-3.5 text-slate-400" />
                      <span>Workspace Setup & Rules</span>
                    </button>
                    <button
                      id="btn-create-new-org"
                      type="button"
                      onClick={() => {
                        setOrgDropdownOpen(false);
                        openOrgSetup('create');
                      }}
                      className="w-full px-2.5 py-1.5 text-xs text-indigo-600 font-medium hover:bg-indigo-50 rounded-lg flex items-center gap-2 transition"
                    >
                      <Plus className="w-3.5 h-3.5 text-indigo-600" />
                      <span>+ Create Organization</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Primary Navigation */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div>
            <div className="px-2 mb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Retention Operations
            </div>
            <nav className="space-y-1">
              {primaryNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-link-${item.id}`}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge !== undefined && (
                      <span
                        className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : item.badgeColor || 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div>
            <div className="px-2 mb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Platform & Data
            </div>
            <nav className="space-y-1">
              {secondaryNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-link-${item.id}`}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Quick Import Callout */}
          <div className="p-3 bg-white border border-slate-200 rounded-lg">
            <div className="flex items-start gap-2.5">
              <UploadCloud className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-slate-800">Add Customer Data</p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Upload CSV or sync telemetry to refresh churn scores.
                </p>
                <button
                  id="btn-sidebar-import"
                  onClick={openOnboarding}
                  className="mt-2 text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1"
                >
                  Import CSV data →
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* User Profile Footer */}
        <div className="p-3 border-t border-slate-200 bg-white relative">
          {isAuthenticated ? (
            <div className="relative">
              <div className="flex items-center justify-between">
                <button
                  id="user-profile-toggle"
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-80 transition cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold shrink-0">
                    {currentUser.avatar ||
                      currentUser.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{currentUser.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{currentUser.role}</p>
                  </div>
                </button>
                <button
                  id="btn-sidebar-logout"
                  title="Sign out"
                  onClick={logout}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              {/* User Dropdown Menu */}
              {userDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserDropdownOpen(false)}
                  />
                  <div className="absolute left-0 right-0 bottom-full mb-2 z-50 bg-white border border-slate-200 rounded-xl shadow-xl p-2 animate-in fade-in zoom-in-95 duration-150 space-y-1">
                    <div className="px-2.5 py-1.5 border-b border-slate-100 mb-1">
                      <p className="text-xs font-semibold text-slate-900">{currentUser.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
                    </div>
                    <button
                      id="btn-switch-persona-menu"
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        openAuthModal('personas');
                      }}
                      className="w-full px-2.5 py-1.5 text-xs text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg flex items-center gap-2 transition"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                      <span>Switch Demo Persona</span>
                    </button>
                    <button
                      id="btn-org-settings-menu"
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        openOrgSetup('edit');
                      }}
                      className="w-full px-2.5 py-1.5 text-xs text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg flex items-center gap-2 transition"
                    >
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      <span>Organization Setup</span>
                    </button>
                    <div className="border-t border-slate-100 pt-1">
                      <button
                        id="btn-signout-menu"
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          logout();
                        }}
                        className="w-full px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2 transition"
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-500" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button
              id="btn-sidebar-login"
              onClick={() => openAuthModal('signin')}
              className="w-full py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs flex items-center justify-center gap-2"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In to Workspace</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};

