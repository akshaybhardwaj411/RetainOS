import React, { useState, useEffect } from 'react';
import { useRetention } from '../../context/RetentionContext';
import {
  Save,
  Sliders,
  Bell,
  Building,
  Sparkles,
  Shield,
  CheckCircle2,
  Users,
  Building2,
  SlidersHorizontal,
  Target,
  Clock,
  UserCheck,
  LogOut,
  Lock,
  Plus,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const {
    orgSettings,
    setOrgSettings,
    showToast,
    currentOrganization,
    openOrgSetup,
    currentUser,
    openAuthModal,
    logout,
    organizations,
    switchOrganization,
  } = useRetention();

  const [orgName, setOrgName] = useState(currentOrganization?.name || orgSettings.name);
  const [criticalThreshold, setCriticalThreshold] = useState(
    currentOrganization?.riskThresholdCritical ?? orgSettings.criticalRiskThreshold ?? 80
  );
  const [atRiskThreshold, setAtRiskThreshold] = useState(
    currentOrganization?.riskThresholdAtRisk ?? orgSettings.atRiskThreshold ?? 50
  );
  const [slackAlerts, setSlackAlerts] = useState(
    currentOrganization?.slackAlertsEnabled ?? orgSettings.slackAlertsEnabled ?? true
  );
  const [emailAlerts, setEmailAlerts] = useState(
    currentOrganization?.emailAlertsEnabled ?? orgSettings.emailAlertsEnabled ?? true
  );
  const [currency, setCurrency] = useState(currentOrganization?.currency || orgSettings.currency || 'USD');
  const [targetNrr, setTargetNrr] = useState(currentOrganization?.targetNrrPercent || 115);
  const [slaHours, setSlaHours] = useState(currentOrganization?.slaHoursCritical || 24);

  useEffect(() => {
    if (currentOrganization) {
      setOrgName(currentOrganization.name);
      setCriticalThreshold(currentOrganization.riskThresholdCritical || 80);
      setAtRiskThreshold(currentOrganization.riskThresholdAtRisk || 50);
      setSlackAlerts(currentOrganization.slackAlertsEnabled ?? true);
      setEmailAlerts(currentOrganization.emailAlertsEnabled ?? true);
      setCurrency(currentOrganization.currency || '$');
      setTargetNrr(currentOrganization.targetNrrPercent || 115);
      setSlaHours(currentOrganization.slaHoursCritical || 24);
    }
  }, [currentOrganization]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setOrgSettings({
      ...orgSettings,
      name: orgName,
      riskThresholdCritical: criticalThreshold,
      riskThresholdAtRisk: atRiskThreshold,
      criticalRiskThreshold: criticalThreshold,
      atRiskThreshold: atRiskThreshold,
      slackAlertsEnabled: slackAlerts,
      emailAlertsEnabled: emailAlerts,
      currency: currency,
    });
    showToast('Workspace Settings Saved', 'Retention thresholds and preferences successfully synchronized.', 'success');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Organization & Workspace Settings
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage multi-tenant retention objectives, risk detection sensitivity, and user access.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            id="btn-settings-open-org-wizard"
            onClick={() => openOrgSetup('edit')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Launch Org Setup Wizard</span>
          </button>
        </div>
      </div>

      {/* Organization Overview Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">{currentOrganization.name}</h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 uppercase">
                  {currentOrganization.planTier || 'enterprise'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Workspace Domain: {currentOrganization.domain} · {currentOrganization.industry}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={currentOrganization.id}
              onChange={(e) => switchOrganization(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium outline-hidden"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name} ({org.planTier})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => openOrgSetup('create')}
              className="text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg transition flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Org</span>
            </button>
          </div>
        </div>

        {/* Org Metric Benchmarks */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Target Net Retention (NRR)
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-indigo-600">{currentOrganization.targetNrrPercent}%</span>
              <span className="text-xs text-slate-400">annual benchmark</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Critical SLA Response Window
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-amber-600">{currentOrganization.slaHoursCritical} Hours</span>
              <span className="text-xs text-slate-400">high-risk alerts</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Team Seats & Access
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-800">{currentOrganization.teamMembers?.length || 1} Members</span>
              <span className="text-xs text-slate-400">RBAC active</span>
            </div>
          </div>
        </div>
      </div>

      {/* User Identity & Persona Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-slate-500" />
            <h2 className="text-sm font-bold text-slate-900">Current User Identity & Role</h2>
          </div>
          <button
            type="button"
            id="btn-settings-switch-persona"
            onClick={() => openAuthModal('personas')}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 hover:underline"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Switch Demo Persona</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
              {currentUser.avatar || currentUser.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900">{currentUser.name}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {currentUser.role}
                </span>
              </div>
              <p className="text-xs text-slate-500">{currentUser.email} · {currentUser.department}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-100 transition flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Change Sign-In</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-lg hover:bg-rose-100 transition flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-500" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Settings Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Risk Threshold Sliders */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Sliders className="w-4 h-4 text-slate-500" />
            <h2 className="text-sm font-bold text-slate-900">Risk Threshold Sensitivity & Calibration</h2>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-1">
                <span className="text-rose-700">Critical Risk Trigger Level</span>
                <span className="font-bold text-slate-900">{criticalThreshold}% churn probability</span>
              </div>
              <input
                type="range"
                min={60}
                max={95}
                value={criticalThreshold}
                onChange={(e) => setCriticalThreshold(Number(e.target.value))}
                className="w-full accent-rose-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Accounts scoring above this cutoff trigger immediate CS SLA timers and executive escalation.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-1">
                <span className="text-amber-700">At-Risk Early Warning Trigger</span>
                <span className="font-bold text-slate-900">{atRiskThreshold}% churn probability</span>
              </div>
              <input
                type="range"
                min={30}
                max={60}
                value={atRiskThreshold}
                onChange={(e) => setAtRiskThreshold(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Accounts scoring above this cutoff enter proactive monitoring and automated adoption review workflows.
              </p>
            </div>
          </div>
        </div>

        {/* Alert Notifications */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Bell className="w-4 h-4 text-slate-500" />
            <h2 className="text-sm font-bold text-slate-900">Retention Alert Channels</h2>
          </div>

          <div className="space-y-3">
            <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-slate-800">Email Alerts for Critical Churn</p>
                <p className="text-[11px] text-slate-400">
                  Send automated digest to account owners when churn score spikes &gt;{criticalThreshold}%.
                </p>
              </div>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
            </label>

            <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-slate-800">Slack Dispatch Channel</p>
                <p className="text-[11px] text-slate-400">
                  Post real-time priority alerts to #customer-retention webhook.
                </p>
              </div>
              <input
                type="checkbox"
                checked={slackAlerts}
                onChange={(e) => setSlackAlerts(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
            </label>
          </div>
        </div>

        {/* Save button */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => openOrgSetup('edit')}
            className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition"
          >
            Open Full Org Wizard
          </button>
          <button
            type="submit"
            id="btn-save-settings"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Workspace Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
};
