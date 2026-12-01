import React, { useState } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { ActionType, Campaign } from '../../types/retention';
import {
  SendHorizontal,
  Plus,
  ArrowRight,
  CheckCircle2,
  Users,
  DollarSign,
  TrendingUp,
  Mail,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

export const CampaignsView: React.FC = () => {
  const { campaigns, customers, showToast } = useRetention();

  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);

  // Wizard state
  const [campaignName, setCampaignName] = useState('');
  const [targetSegment, setTargetSegment] = useState<'inactive-30' | 'tickets-backlog' | 'renewal-60'>('inactive-30');
  const [campaignActionType, setCampaignActionType] = useState<ActionType>('automated-campaign');
  const [campaignTemplate, setCampaignTemplate] = useState(
    'Executive outreach check-in offering 30-day workflow optimization and configuration audit.'
  );

  const segmentCounts = {
    'inactive-30': customers.filter((c) => (c.usage.daysInactive || 0) >= 14).length,
    'tickets-backlog': customers.filter((c) => c.supportTickets.length > 0).length,
    'renewal-60': customers.filter((c) => c.subscription.status === 'in-renewal').length,
  };

  const segmentLabels = {
    'inactive-30': 'Accounts inactive >14 days with high ARR exposure',
    'tickets-backlog': 'Accounts with open high-priority support tickets',
    'renewal-60': 'Upcoming annual renewals within 60-day window',
  };

  const handleLaunchCampaign = () => {
    showToast(
      'Campaign Launched',
      `"${campaignName || 'Retention Outreach Campaign'}" is now live across ${segmentCounts[targetSegment]} target accounts.`,
      'success'
    );
    setIsCreatingCampaign(false);
    setWizardStep(1);
    setCampaignName('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Retention Campaigns
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Orchestrate step-by-step retention initiatives across segmented at-risk account cohorts.
          </p>
        </div>

        <button
          id="btn-create-campaign"
          onClick={() => setIsCreatingCampaign(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Retention Campaign</span>
        </button>
      </div>

      {/* Step-by-Step Creation Wizard Modal */}
      {isCreatingCampaign && (
        <div className="bg-white border border-blue-200 rounded-xl p-5 sm:p-6 shadow-md space-y-5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <span className="text-[11px] font-semibold text-blue-600 uppercase tracking-wider">
                Step {wizardStep} of 4
              </span>
              <h2 className="text-base font-bold text-slate-900">
                {wizardStep === 1 && 'Select Target Customer Cohort'}
                {wizardStep === 2 && 'Define Retention Strategy & Action'}
                {wizardStep === 3 && 'Review Target Accounts & Messaging'}
                {wizardStep === 4 && 'Authorize & Launch Campaign'}
              </h2>
            </div>
            <button
              onClick={() => setIsCreatingCampaign(false)}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              Cancel
            </button>
          </div>

          {/* Wizard Step 1: Select Segment */}
          {wizardStep === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Campaign Title
                </label>
                <input
                  type="text"
                  placeholder="e.g., Q4 Inactive Account Reactivation Blitz"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Select At-Risk Segment
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(['inactive-30', 'tickets-backlog', 'renewal-60'] as const).map((seg) => (
                    <div
                      key={seg}
                      onClick={() => setTargetSegment(seg)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${
                        targetSegment === seg
                          ? 'border-blue-600 bg-blue-50/50 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className="text-xs font-bold text-slate-900 block">{segmentLabels[seg]}</span>
                      <p className="text-lg font-extrabold text-blue-700 mt-2">
                        {segmentCounts[seg]} accounts
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Scored by Churn Risk model</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setWizardStep(2)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
                >
                  <span>Continue to Action Strategy</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Wizard Step 2: Choose Action */}
          {wizardStep === 2 && (
            <div className="space-y-4">
              <label className="block text-xs font-semibold text-slate-700">
                Choose Intervention Action Type
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    type: 'personal-outreach' as ActionType,
                    title: '1-on-1 Executive Outreach',
                    desc: 'Direct personalized touchpoints from CS leadership.',
                  },
                  {
                    type: 'retention-offer' as ActionType,
                    title: 'Renewal Concession',
                    desc: 'Offer 15% discount or multi-year terms.',
                  },
                  {
                    type: 'automated-campaign' as ActionType,
                    title: 'Automated Guided Re-engagement',
                    desc: 'Trigger sequence with product telemetry checks.',
                  },
                ].map((act) => (
                  <div
                    key={act.type}
                    onClick={() => setCampaignActionType(act.type)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      campaignActionType === act.type
                        ? 'border-blue-600 bg-blue-50/50 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xs font-bold text-slate-900 block">{act.title}</span>
                    <p className="text-xs text-slate-500 mt-1">{act.desc}</p>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Intervention Message Directive
                </label>
                <textarea
                  rows={3}
                  value={campaignTemplate}
                  onChange={(e) => setCampaignTemplate(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setWizardStep(1)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 font-semibold"
                >
                  Back
                </button>
                <button
                  onClick={() => setWizardStep(3)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
                >
                  <span>Review Target Accounts</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Wizard Step 3: Review Targets */}
          {wizardStep === 3 && (
            <div className="space-y-4">
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 text-xs flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-800">Target Cohort:</span>{' '}
                  <span className="text-slate-600">{segmentLabels[targetSegment]}</span>
                </div>
                <span className="font-bold text-blue-700">
                  {segmentCounts[targetSegment]} Accounts Selected
                </span>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px]">
                    <tr>
                      <th className="p-2.5">Customer</th>
                      <th className="p-2.5">Churn Probability</th>
                      <th className="p-2.5">ARR at Risk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customers.slice(0, 4).map((c) => (
                      <tr key={c.id}>
                        <td className="p-2.5 font-medium text-slate-900">{c.name} ({c.company})</td>
                        <td className="p-2.5 text-rose-700 font-bold">{c.churnProbability}%</td>
                        <td className="p-2.5 font-semibold text-slate-800">${c.customerValue.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setWizardStep(2)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 font-semibold"
                >
                  Back
                </button>
                <button
                  onClick={() => setWizardStep(4)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
                >
                  <span>Ready to Launch</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Wizard Step 4: Final Launch */}
          {wizardStep === 4 && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2 text-xs text-emerald-900">
                <div className="flex items-center gap-2 font-bold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Campaign Ready for Execution</span>
                </div>
                <p>
                  Campaign &quot;{campaignName || 'Retention Outreach Campaign'}&quot; is scheduled to engage{' '}
                  <strong>{segmentCounts[targetSegment]} accounts</strong> with a total ARR exposure of ~$168,000.
                </p>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setWizardStep(3)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 font-semibold"
                >
                  Back
                </button>
                <button
                  id="btn-confirm-launch-campaign"
                  onClick={handleLaunchCampaign}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5"
                >
                  <SendHorizontal className="w-3.5 h-3.5" />
                  <span>Launch Campaign</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Campaigns List */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Active & Historical Campaigns</h2>

        <div className="grid grid-cols-1 gap-3">
          {campaigns.map((camp) => (
            <div
              key={camp.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{camp.name}</h3>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      camp.status === 'active'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {camp.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{camp.segmentName} · Started {camp.startDate}</p>
              </div>

              {/* Metrics Strip */}
              <div className="flex items-center gap-6 text-xs shrink-0">
                <div>
                  <span className="text-slate-400 block text-[11px]">Open Rate</span>
                  <span className="font-bold text-slate-800">{camp.openRate}%</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Response Rate</span>
                  <span className="font-bold text-slate-800">{camp.responseRate}%</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Saved Rate</span>
                  <span className="font-bold text-emerald-700">{camp.savedRate}%</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Revenue Preserved</span>
                  <span className="font-bold text-slate-900">
                    ${(camp.revenuePreserved / 1000).toFixed(0)}k
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
