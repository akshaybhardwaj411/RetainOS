import React, { useState, useEffect } from 'react';
import { X, Building2, CheckCircle2, DollarSign } from 'lucide-react';
import { useRetention } from '../../context/RetentionContext';
import { OrganizationProfile } from '../../types/retention';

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
  '1-20 employees',
  '20-50 employees',
  '50-200 employees',
  '250-500 employees',
  '500-1,000 employees',
  '1,000+ employees',
];

export const OrgSetupModal: React.FC = () => {
  const {
    isOrgSetupOpen,
    closeOrgSetup,
    orgSetupMode,
    currentOrganization,
    saveOrganizationSetup,
  } = useRetention();

  const [formData, setFormData] = useState<Partial<OrganizationProfile>>({
    name: '',
    industry: INDUSTRIES[0],
    companySize: COMPANY_SIZES[2],
    currency: '$',
    riskThresholdCritical: 80,
    riskThresholdAtRisk: 50,
  });

  useEffect(() => {
    if (isOrgSetupOpen && currentOrganization) {
      setFormData({
        id: currentOrganization.id,
        name: currentOrganization.name,
        industry: currentOrganization.industry,
        companySize: currentOrganization.companySize,
        currency: currentOrganization.currency || '$',
        riskThresholdCritical: currentOrganization.riskThresholdCritical || 80,
        riskThresholdAtRisk: currentOrganization.riskThresholdAtRisk || 50,
      });
    }
  }, [isOrgSetupOpen, orgSetupMode, currentOrganization]);

  if (!isOrgSetupOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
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
      <form
        id="org-setup-modal-content"
        onSubmit={handleSave}
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6"
      >
        <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Organization Settings</h2>
              <p className="text-xs text-slate-400">Update organization details and risk cutoffs.</p>
            </div>
          </div>
          <button
            id="close-org-setup-btn"
            type="button"
            onClick={closeOrgSetup}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Organization Name
            </label>
            <input
              id="org-name-input"
              type="text"
              required
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Industry</label>
              <select
                value={formData.industry}
                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Currency</label>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <select
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                >
                  <option value="$">USD ($)</option>
                  <option value="€">EUR (€)</option>
                  <option value="£">GBP (£)</option>
                  <option value="₹">INR (₹)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-3 rounded-lg border border-rose-200 bg-rose-50/40">
              <div className="flex items-center justify-between text-xs font-semibold text-rose-800 mb-1">
                <span>Critical Cutoff</span>
                <span className="tabular-nums">≥ {formData.riskThresholdCritical}%</span>
              </div>
              <input
                type="range"
                min={60}
                max={95}
                step={5}
                value={formData.riskThresholdCritical || 80}
                onChange={(e) =>
                  setFormData({ ...formData, riskThresholdCritical: Number(e.target.value) })
                }
                className="w-full accent-rose-600 cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/40">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-800 mb-1">
                <span>At-Risk Cutoff</span>
                <span className="tabular-nums">≥ {formData.riskThresholdAtRisk}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={65}
                step={5}
                value={formData.riskThresholdAtRisk || 50}
                onChange={(e) =>
                  setFormData({ ...formData, riskThresholdAtRisk: Number(e.target.value) })
                }
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={closeOrgSetup}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            Cancel
          </button>
          <button
            id="save-org-setup-btn"
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Save Changes</span>
          </button>
        </div>
      </form>
    </div>
  );
};
