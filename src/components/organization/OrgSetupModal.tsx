import React, { useState, useEffect } from 'react';
import {
  X,
  Building2,
  Target,
  AlertTriangle,
  Users,
  ShieldCheck,
  CheckCircle2,
  Plus,
  Trash2,
  Send,
  Sliders,
  Globe,
  DollarSign,
  Clock,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Briefcase,
  Bell,
} from 'lucide-react';
import { useRetention } from '../../context/RetentionContext';
import { OrganizationProfile, TeamMember } from '../../types/retention';

const INDUSTRIES = [
  'B2B SaaS & Cloud Infrastructure',
  'Artificial Intelligence & ML Platforms',
  'Fintech & Payment Solutions',
  'Healthcare & Life Sciences Tech',
  'E-commerce & Retail Technologies',
  'Enterprise Cyber Security',
  'Data Infrastructure & Developer Tools',
];

const COMPANY_SIZES = [
  '1-20 employees (Seed/Early)',
  '20-50 employees (Growth)',
  '50-200 employees (Expansion)',
  '250-500 employees (Scale-up)',
  '500-1,000 employees (Mid-Market)',
  '1,000+ employees (Enterprise)',
];

const TIMEZONES = [
  'America/New_York (EST)',
  'America/Chicago (CST)',
  'America/Denver (MST)',
  'America/Los_Angeles (PST)',
  'Europe/London (GMT/BST)',
  'Europe/Berlin (CET)',
  'Asia/Singapore (SGT)',
];

const DEFAULT_TRIGGERS = [
  'Weekly active users drop > 40%',
  'Days inactive > 30 consecutive days',
  'Unresolved urgent support tickets > 2',
  'Executive sponsor departure flagged',
  'License seat underutilization < 50%',
  'Billing payment failure or dunning event',
  'NPS / Customer satisfaction drop below 6',
  'Contract renewal in < 90 days with low health',
];

export const OrgSetupModal: React.FC = () => {
  const {
    isOrgSetupOpen,
    closeOrgSetup,
    orgSetupMode,
    currentOrganization,
    saveOrganizationSetup,
    inviteTeamMember,
    removeTeamMember,
  } = useRetention();

  const [activeStep, setActiveStep] = useState<number>(1);

  // Form State
  const [formData, setFormData] = useState<Partial<OrganizationProfile>>({
    name: '',
    slug: '',
    domain: '',
    industry: INDUSTRIES[0],
    companySize: COMPANY_SIZES[3],
    retentionGoal: '',
    targetNrrPercent: 115,
    currency: '$',
    timezone: TIMEZONES[0],
    riskThresholdCritical: 80,
    riskThresholdAtRisk: 50,
    slaHoursCritical: 24,
    autoAiAnalysis: true,
    slackAlertsEnabled: true,
    emailAlertsEnabled: true,
    planTier: 'enterprise',
    monitoredTriggers: DEFAULT_TRIGGERS.slice(0, 5),
  });

  // Invite Member Form
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<TeamMember['role']>('Customer Success Manager');
  const [newTriggerInput, setNewTriggerInput] = useState('');

  useEffect(() => {
    if (isOrgSetupOpen) {
      setActiveStep(1);
      if (orgSetupMode === 'edit' && currentOrganization) {
        setFormData({
          id: currentOrganization.id,
          name: currentOrganization.name,
          slug: currentOrganization.slug,
          domain: currentOrganization.domain,
          industry: currentOrganization.industry,
          companySize: currentOrganization.companySize,
          retentionGoal: currentOrganization.retentionGoal,
          targetNrrPercent: currentOrganization.targetNrrPercent || 115,
          currency: currentOrganization.currency || '$',
          timezone: currentOrganization.timezone || TIMEZONES[0],
          riskThresholdCritical: currentOrganization.riskThresholdCritical || 80,
          riskThresholdAtRisk: currentOrganization.riskThresholdAtRisk || 50,
          slaHoursCritical: currentOrganization.slaHoursCritical || 24,
          autoAiAnalysis: currentOrganization.autoAiAnalysis ?? true,
          slackAlertsEnabled: currentOrganization.slackAlertsEnabled ?? true,
          emailAlertsEnabled: currentOrganization.emailAlertsEnabled ?? true,
          planTier: currentOrganization.planTier || 'enterprise',
          monitoredTriggers: currentOrganization.monitoredTriggers || DEFAULT_TRIGGERS.slice(0, 5),
          teamMembers: currentOrganization.teamMembers || [],
        });
      } else {
        setFormData({
          name: 'Apex Software Systems',
          slug: 'apex-soft',
          domain: 'apexsoftware.io',
          industry: INDUSTRIES[0],
          companySize: COMPANY_SIZES[2],
          retentionGoal: 'Achieve 118% Net Retention Rate and minimize enterprise contraction',
          targetNrrPercent: 118,
          currency: '$',
          timezone: TIMEZONES[0],
          riskThresholdCritical: 80,
          riskThresholdAtRisk: 50,
          slaHoursCritical: 24,
          autoAiAnalysis: true,
          slackAlertsEnabled: true,
          emailAlertsEnabled: true,
          planTier: 'growth',
          monitoredTriggers: DEFAULT_TRIGGERS.slice(0, 5),
        });
      }
    }
  }, [isOrgSetupOpen, orgSetupMode, currentOrganization]);

  if (!isOrgSetupOpen) return null;

  const handleNameChange = (nameVal: string) => {
    const generatedSlug = nameVal.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 20);
    setFormData((prev) => ({
      ...prev,
      name: nameVal,
      slug: prev.slug && orgSetupMode === 'edit' ? prev.slug : generatedSlug,
      domain: prev.domain && orgSetupMode === 'edit' ? prev.domain : `${generatedSlug}.io`,
    }));
  };

  const toggleTrigger = (trigger: string) => {
    setFormData((prev) => {
      const current = prev.monitoredTriggers || [];
      if (current.includes(trigger)) {
        return { ...prev, monitoredTriggers: current.filter((t) => t !== trigger) };
      } else {
        return { ...prev, monitoredTriggers: [...current, trigger] };
      }
    });
  };

  const addCustomTrigger = () => {
    if (!newTriggerInput.trim()) return;
    setFormData((prev) => ({
      ...prev,
      monitoredTriggers: [...(prev.monitoredTriggers || []), newTriggerInput.trim()],
    }));
    setNewTriggerInput('');
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    inviteTeamMember({
      name: inviteName.trim(),
      email: inviteEmail.trim(),
      role: inviteRole,
    });
    setInviteName('');
    setInviteEmail('');
  };

  const handleFinalSave = () => {
    saveOrganizationSetup(formData, true);
  };

  return (
    <div
      id="org-setup-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeOrgSetup();
      }}
    >
      <div
        id="org-setup-modal-content"
        className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Top Header Ribbon */}
        <div className="bg-slate-900 px-6 py-5 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-md shadow-indigo-950/40">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-semibold text-white tracking-tight">
                  {orgSetupMode === 'create' ? 'Organization Workspace Setup' : 'Workspace & Governance Settings'}
                </h2>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-900/80 text-indigo-300 border border-indigo-700/50 uppercase">
                  {formData.planTier || 'enterprise'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Configure retention telemetry thresholds, NRR objectives, SLA rules, and team governance.
              </p>
            </div>
          </div>
          <button
            id="close-org-setup-btn"
            onClick={closeOrgSetup}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Steps Bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 flex items-center justify-between overflow-x-auto">
          <div className="flex items-center space-x-6 min-w-max">
            <button
              type="button"
              onClick={() => setActiveStep(1)}
              className={`flex items-center space-x-2 text-xs font-semibold py-1 transition-colors ${
                activeStep === 1
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  activeStep === 1 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                1
              </div>
              <span>Profile & Workspace</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveStep(2)}
              className={`flex items-center space-x-2 text-xs font-semibold py-1 transition-colors ${
                activeStep === 2
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  activeStep === 2 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                2
              </div>
              <span>NRR & Retention Goals</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveStep(3)}
              className={`flex items-center space-x-2 text-xs font-semibold py-1 transition-colors ${
                activeStep === 3
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  activeStep === 3 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                3
              </div>
              <span>Risk Engine & Triggers</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveStep(4)}
              className={`flex items-center space-x-2 text-xs font-semibold py-1 transition-colors ${
                activeStep === 4
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  activeStep === 4 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                4
              </div>
              <span>Team & Governance</span>
            </button>
          </div>
        </div>

        {/* Wizard Body */}
        <div className="p-6 max-h-[65vh] overflow-y-auto">
          {/* STEP 1: ORGANIZATION PROFILE */}
          {activeStep === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Organization / Company Name
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      id="org-name-input"
                      type="text"
                      value={formData.name || ''}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="e.g. Acme Cloud Technologies"
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Workspace Identifier / Slug
                  </label>
                  <div className="flex items-center">
                    <span className="bg-slate-100 border border-r-0 border-slate-300 px-3 py-2 text-xs text-slate-500 rounded-l-lg">
                      app.retention.ai/
                    </span>
                    <input
                      id="org-slug-input"
                      type="text"
                      value={formData.slug || ''}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      placeholder="acme-cloud"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-r-lg focus:ring-2 focus:ring-indigo-500 outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Industry Vertical
                  </label>
                  <select
                    id="org-industry-select"
                    value={formData.industry}
                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-hidden bg-white"
                  >
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Company Employee Scale
                  </label>
                  <select
                    id="org-size-select"
                    value={formData.companySize}
                    onChange={(e) => setFormData({ ...formData, companySize: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-hidden bg-white"
                  >
                    {COMPANY_SIZES.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Primary Operational Timezone
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <select
                      id="org-timezone-select"
                      value={formData.timezone}
                      onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-hidden bg-white"
                    >
                      {TIMEZONES.map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Contract & ARR Currency
                  </label>
                  <div className="relative">
                    <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <select
                      id="org-currency-select"
                      value={formData.currency}
                      onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-hidden bg-white"
                    >
                      <option value="$">USD ($) - US Dollar</option>
                      <option value="€">EUR (€) - Euro</option>
                      <option value="£">GBP (£) - British Pound</option>
                      <option value="CAD $">CAD ($) - Canadian Dollar</option>
                      <option value="AUD $">AUD ($) - Australian Dollar</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-800">Organization Plan Tier</span>
                  <p className="text-xs text-slate-500">Includes real-time telemetry pipelines and automated SLA routing.</p>
                </div>
                <div className="flex gap-2">
                  {(['starter', 'growth', 'enterprise'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setFormData({ ...formData, planTier: tier })}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize border transition ${
                        formData.planTier === tier
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: NRR & RETENTION GOALS */}
          {activeStep === 2 && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Executive Retention Objective
                </label>
                <textarea
                  id="org-retention-goal-input"
                  rows={2}
                  value={formData.retentionGoal || ''}
                  onChange={(e) => setFormData({ ...formData, retentionGoal: e.target.value })}
                  placeholder="e.g. Reduce Gross MRR Churn to <0.5% and protect high-value annual contracts"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-hidden"
                />
                <p className="text-xs text-slate-400 mt-1">
                  This goal is displayed on the Executive Action Center and guides AI Playbook recommendations.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Target Net Retention Rate (NRR)
                    </span>
                    <span className="text-sm font-extrabold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                      {formData.targetNrrPercent}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="95"
                    max="145"
                    step="1"
                    value={formData.targetNrrPercent || 115}
                    onChange={(e) => setFormData({ ...formData, targetNrrPercent: parseInt(e.target.value) })}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>95% (Conservative)</span>
                    <span>115% (Healthy SaaS)</span>
                    <span>140%+ (Best-in-Class)</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Critical Risk SLA Response
                    </span>
                    <span className="text-sm font-extrabold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md">
                      {formData.slaHoursCritical} Hours
                    </span>
                  </div>
                  <input
                    type="range"
                    min="4"
                    max="72"
                    step="4"
                    value={formData.slaHoursCritical || 24}
                    onChange={(e) => setFormData({ ...formData, slaHoursCritical: parseInt(e.target.value) })}
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>4 hrs (Instant triage)</span>
                    <span>24 hrs (Standard SLA)</span>
                    <span>72 hrs (Flexible)</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-start space-x-3">
                <Target className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div className="text-xs text-indigo-900 leading-relaxed">
                  <span className="font-semibold block mb-0.5">Automated Risk Calibration</span>
                  When accounts trigger churn signals exceeding your configured critical thresholds, the platform automatically initiates SLA timers and flags revenue at risk for CS Leadership reviews.
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: RISK ENGINE & MONITORED TRIGGERS */}
          {activeStep === 3 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/30">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-rose-700 uppercase tracking-wider">
                      Critical Risk Cutoff Threshold
                    </span>
                    <span className="text-sm font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">
                      ≥ {formData.riskThresholdCritical}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="60"
                    max="95"
                    step="5"
                    value={formData.riskThresholdCritical || 80}
                    onChange={(e) =>
                      setFormData({ ...formData, riskThresholdCritical: parseInt(e.target.value) })
                    }
                    className="w-full accent-rose-600 cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Accounts scoring above this probability trigger executive outreach and fast-track SLA intervention.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/30">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
                      At-Risk (Monitor) Threshold
                    </span>
                    <span className="text-sm font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                      ≥ {formData.riskThresholdAtRisk}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="65"
                    step="5"
                    value={formData.riskThresholdAtRisk || 50}
                    onChange={(e) =>
                      setFormData({ ...formData, riskThresholdAtRisk: parseInt(e.target.value) })
                    }
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Triggers early warning badges and schedules automated adoption reviews with designated CSMs.
                  </p>
                </div>
              </div>

              {/* Alert Channels & Automation */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Automation & Escalation Channels
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="flex items-center space-x-2.5 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer hover:border-slate-300">
                    <input
                      type="checkbox"
                      checked={formData.autoAiAnalysis ?? true}
                      onChange={(e) => setFormData({ ...formData, autoAiAnalysis: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-xs font-medium text-slate-700">Auto AI Root-Cause</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer hover:border-slate-300">
                    <input
                      type="checkbox"
                      checked={formData.slackAlertsEnabled ?? true}
                      onChange={(e) => setFormData({ ...formData, slackAlertsEnabled: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-xs font-medium text-slate-700">Slack Webhook Alerts</span>
                  </label>

                  <label className="flex items-center space-x-2.5 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer hover:border-slate-300">
                    <input
                      type="checkbox"
                      checked={formData.emailAlertsEnabled ?? true}
                      onChange={(e) => setFormData({ ...formData, emailAlertsEnabled: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-xs font-medium text-slate-700">Weekly Executive Digest</span>
                  </label>
                </div>
              </div>

              {/* Active Monitored Triggers */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Active Monitored Risk Triggers
                  </label>
                  <span className="text-xs text-slate-400">
                    {formData.monitoredTriggers?.length || 0} active
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DEFAULT_TRIGGERS.map((trigger) => {
                    const isSelected = formData.monitoredTriggers?.includes(trigger);
                    return (
                      <button
                        key={trigger}
                        type="button"
                        onClick={() => toggleTrigger(trigger)}
                        className={`p-2.5 rounded-lg text-xs font-medium text-left border transition flex items-center justify-between ${
                          isSelected
                            ? 'bg-indigo-50/80 border-indigo-300 text-indigo-900 font-semibold'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span>{trigger}</span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 ml-2" />}
                      </button>
                    );
                  })}
                </div>

                {/* Add Custom Trigger */}
                <div className="mt-2.5 flex space-x-2">
                  <input
                    type="text"
                    value={newTriggerInput}
                    onChange={(e) => setNewTriggerInput(e.target.value)}
                    placeholder="Add custom trigger rule (e.g. Inactivity > 14 days for billing admin)..."
                    className="grow px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={addCustomTrigger}
                    className="px-3 py-1.5 bg-slate-800 text-white text-xs font-medium rounded-lg hover:bg-slate-900 transition flex items-center space-x-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Rule</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: TEAM MEMBERS & ACCESS CONTROL */}
          {activeStep === 4 && (
            <div className="space-y-5">
              {/* Invite New Member Form */}
              <form onSubmit={handleInviteSubmit} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                  <Users className="w-4 h-4 text-indigo-600" />
                  <span>Invite New Workspace Member</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="Team member full name"
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-hidden bg-white"
                  />
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="work.email@company.com"
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-hidden bg-white"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as TeamMember['role'])}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-hidden bg-white"
                  >
                    <option value="CS Director">CS Director</option>
                    <option value="Retention Manager">Retention Manager</option>
                    <option value="Customer Success Manager">Customer Success Manager</option>
                    <option value="Executive Sponsor">Executive Sponsor</option>
                    <option value="Account Executive">Account Executive</option>
                    <option value="Admin">Workspace Admin</option>
                  </select>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition flex items-center space-x-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Workspace Invite</span>
                  </button>
                </div>
              </form>

              {/* Existing Team Members List */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Current Team Members ({currentOrganization?.teamMembers?.length || 1})
                  </label>
                  <span className="text-xs text-slate-400">Role-based Access Control (RBAC)</span>
                </div>
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden bg-white">
                  {(currentOrganization?.teamMembers || []).map((member) => (
                    <div
                      key={member.id}
                      className="p-3 flex items-center justify-between hover:bg-slate-50/60 transition"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                          {member.avatarText || member.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-bold text-slate-900">{member.name}</span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                member.status === 'active'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {member.status}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500">{member.email}</span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-1 rounded-md">
                          {member.role}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeTeamMember(member.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded-md transition"
                          title="Revoke access"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Wizard Footer Controls */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between">
          <div>
            {activeStep > 1 && (
              <button
                type="button"
                onClick={() => setActiveStep((prev) => prev - 1)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded-lg transition flex items-center space-x-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous Step</span>
              </button>
            )}
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={closeOrgSetup}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
            >
              Cancel
            </button>

            {activeStep < 4 ? (
              <button
                type="button"
                onClick={() => setActiveStep((prev) => prev + 1)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center space-x-1.5"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                id="save-org-setup-btn"
                type="button"
                onClick={handleFinalSave}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm transition flex items-center space-x-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save & Apply Workspace</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
