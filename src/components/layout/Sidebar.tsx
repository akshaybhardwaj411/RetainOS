import React, { useMemo } from 'react';
import { useRetention, NavigationTab } from '../../context/RetentionContext';
import {
  ShieldAlert,
  Users,
  Compass,
  Sparkles,
  BarChart3,
  Settings,
  Building2,
  LogOut,
  UploadCloud,
  LogIn,
  Zap,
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
    currentUser,
    logout,
    openAuthModal,
    isAuthenticated,
    openOnboarding,
    customers,
  } = useRetention();

  const { criticalCount, atRiskCount } = useMemo(() => {
    let crit = 0;
    let risk = 0;
    for (const c of customers) {
      if (c.riskLevel === 'critical') crit++;
      else if (c.riskLevel === 'at-risk') risk++;
    }
    return { criticalCount: crit, atRiskCount: risk };
  }, [customers]);

  const primaryNavItems: {
    id: NavigationTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
    badgeColor?: string;
    alsoActiveFor?: NavigationTab[];
  }[] = [
    {
      id: 'action-center',
      label: 'Action Center',
      icon: Compass,
      badge: criticalCount > 0 ? criticalCount : undefined,
      badgeColor: 'bg-rose-100 text-rose-700',
    },
    {
      id: 'customers',
      label: 'Customers',
      icon: Users,
      badge: customers.length,
      alsoActiveFor: ['customer-360'],
    },
    {
      id: 'risk-center',
      label: 'Risk Center',
      icon: ShieldAlert,
      badge: criticalCount + atRiskCount,
      badgeColor: 'bg-amber-100 text-amber-700',
    },
    {
      id: 'ai-actions',
      label: 'AI Next Best Action',
      icon: Sparkles,
    },
    {
      id: 'action-execution',
      label: 'Action Execution',
      icon: Zap,
    },
    {
      id: 'impact',
      label: 'Impact',
      icon: BarChart3,
    },
  ];

  const handleNavClick = (tab: NavigationTab) => {
    setCurrentTab(tab);
    setMobileOpen(false);
  };

  return (
    <>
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
        {/* Brand & Active Organization */}
        <div className="p-4 border-b border-slate-200/80 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-semibold text-sm shadow-xs shrink-0">
              <ShieldAlert className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-sm font-bold text-slate-900 leading-tight truncate">
                RetainAI
              </h1>
              <p className="text-xs text-slate-500 truncate">Customer Retention</p>
            </div>
          </div>

          <div className="mt-3 px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200/90 flex items-center gap-2 min-w-0">
            <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="text-xs font-semibold text-slate-800 truncate">
              {currentOrganization.name}
            </span>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <div>
            <div className="px-2 mb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Workflow
            </div>
            <nav className="space-y-1">
              {primaryNavItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  currentTab === item.id || Boolean(item.alsoActiveFor?.includes(currentTab));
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
                        className={`text-xs px-1.5 py-0.5 rounded-full font-medium tabular-nums ${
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
              Configuration
            </div>
            <nav className="space-y-1">
              <button
                id="nav-link-settings"
                onClick={() => handleNavClick('settings')}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all ${
                  currentTab === 'settings'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <Settings
                  className={`w-4 h-4 shrink-0 ${
                    currentTab === 'settings' ? 'text-white' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">Settings</span>
              </button>
            </nav>
          </div>

          {/* Quick CSV Import Card */}
          <div className="p-3 bg-white border border-slate-200 rounded-lg">
            <div className="flex items-start gap-2.5">
              <UploadCloud className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-slate-800">Import CSV Dataset</p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Upload a customer CSV file to update churn scores.
                </p>
                <button
                  id="btn-sidebar-import"
                  onClick={openOnboarding}
                  className="mt-2 text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1"
                >
                  Upload CSV →
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* User Profile Footer */}
        <div className="p-3 border-t border-slate-200 bg-white">
          {isAuthenticated ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold shrink-0">
                  {currentUser.avatar ||
                    (currentUser.name || 'US')
                      .split(' ')
                      .filter(Boolean)
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">{currentUser.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{currentOrganization.name}</p>
                </div>
              </div>
              <button
                id="btn-sidebar-logout"
                title="Sign out"
                onClick={logout}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors shrink-0"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              id="btn-sidebar-login"
              onClick={() => openAuthModal('signin')}
              className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs flex items-center justify-center gap-2"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
