import React, { useState, useEffect } from 'react';
import { useRetention } from '../../context/RetentionContext';
import {
  Save,
  Sliders,
  Building2,
  UploadCloud,
  LogOut,
  User,
  Database,
  BrainCircuit,
  Trash2,
  RefreshCw,
  UserPlus,
} from 'lucide-react';

const INDUSTRIES = [
  'B2B SaaS & Cloud Infrastructure',
  'Artificial Intelligence & ML Platforms',
  'Fintech & Payment Solutions',
  'Healthcare & Life Sciences Tech',
  'E-commerce & Retail Technologies',
  'Enterprise Cyber Security',
  'Data Infrastructure & Developer Tools',
];

export const SettingsView: React.FC = () => {
  const {
    orgSettings,
    updateOrgSettings,
    currentOrganization,
    currentUser,
    openOnboarding,
    openAddCustomer,
    logout,
    customers,
    churnModel,
    deleteDataset,
    deleteChurnModel,
    retrainChurnModel,
    setCurrentTab,
  } = useRetention();

  const [orgName, setOrgName] = useState(currentOrganization?.name || orgSettings.name);
  const [industry, setIndustry] = useState(currentOrganization?.industry || orgSettings.industry);
  const [currency, setCurrency] = useState(currentOrganization?.currency || orgSettings.currency || '$');
  const [criticalThreshold, setCriticalThreshold] = useState(
    currentOrganization?.riskThresholdCritical ?? orgSettings.riskThresholdCritical ?? 80
  );
  const [atRiskThreshold, setAtRiskThreshold] = useState(
    currentOrganization?.riskThresholdAtRisk ?? orgSettings.riskThresholdAtRisk ?? 50
  );

  const [confirmDeleteDataset, setConfirmDeleteDataset] = useState(false);
  const [confirmDeleteModel, setConfirmDeleteModel] = useState(false);

  useEffect(() => {
    if (currentOrganization) {
      setOrgName(currentOrganization.name);
      setIndustry(currentOrganization.industry);
      setCurrency(currentOrganization.currency || '$');
      setCriticalThreshold(currentOrganization.riskThresholdCritical || 80);
      setAtRiskThreshold(currentOrganization.riskThresholdAtRisk || 50);
    }
  }, [currentOrganization]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateOrgSettings({
      name: orgName.trim() || currentOrganization.name,
      industry,
      currency,
      riskThresholdCritical: criticalThreshold,
      riskThresholdAtRisk: atRiskThreshold,
      criticalRiskThreshold: criticalThreshold,
      atRiskThreshold: atRiskThreshold,
    });
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-16">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Configure your organization profile, churn thresholds, dataset, and ML prediction model.
        </p>
      </div>

      {/* Account Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">{currentUser.name}</p>
            <p className="text-xs text-slate-500 truncate tabular-nums">
              {currentUser.email} · {customers.length.toLocaleString()} accounts loaded
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            id="btn-settings-add-customer"
            onClick={openAddCustomer}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5 text-blue-600" />
            <span>Add Customer</span>
          </button>
          <button
            type="button"
            id="btn-settings-import-csv"
            onClick={openOnboarding}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <UploadCloud className="w-3.5 h-3.5 text-blue-600" />
            <span>Import CSV</span>
          </button>
          <button
            type="button"
            id="btn-settings-logout"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Organization & Threshold Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Organization Profile</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="settings-org-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Organization Name
              </label>
              <input
                id="settings-org-name"
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label htmlFor="settings-industry" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Industry
              </label>
              <select
                id="settings-industry"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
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
              <label htmlFor="settings-currency" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Currency
              </label>
              <select
                id="settings-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
              >
                <option value="$">USD ($)</option>
                <option value="€">EUR (€)</option>
                <option value="£">GBP (£)</option>
                <option value="₹">INR (₹)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Sliders className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Churn Risk Thresholds</h2>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="text-rose-700">Critical Risk Cutoff</span>
                <span className="font-bold text-slate-900 tabular-nums">≥ {criticalThreshold}%</span>
              </div>
              <input
                type="range"
                min={60}
                max={95}
                step={5}
                value={criticalThreshold}
                onChange={(e) => setCriticalThreshold(Number(e.target.value))}
                className="w-full accent-rose-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Customers with churn probability above this score are flagged as Critical.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="text-amber-700">At-Risk Warning Cutoff</span>
                <span className="font-bold text-slate-900 tabular-nums">≥ {atRiskThreshold}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={65}
                step={5}
                value={atRiskThreshold}
                onChange={(e) => setAtRiskThreshold(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Customers with churn probability above this score are marked At Risk.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            id="btn-save-settings"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>

      {/* Dataset & ML Model Management */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-slate-700" />
            <h2 className="text-sm font-bold text-slate-900">Dataset &amp; ML Model Management</h2>
          </div>
          <button
            type="button"
            onClick={() => setCurrentTab('risk-center')}
            className="text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap shrink-0"
          >
            Open Risk Center
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {/* Customer Dataset Row */}
          <div className="py-4 first:pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">Customer Dataset</span>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs font-medium text-slate-600 tabular-nums">
                  {customers.length > 0
                    ? `${customers.length.toLocaleString()} accounts stored`
                    : 'No dataset loaded'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Delete the current dataset to clear all stored accounts, or add new customer records via CSV or manual entry.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openOnboarding}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <UploadCloud className="w-3.5 h-3.5 text-blue-600" />
                <span>Import CSV</span>
              </button>

              {!confirmDeleteDataset ? (
                <button
                  type="button"
                  id="btn-settings-delete-dataset"
                  disabled={customers.length === 0}
                  onClick={() => setConfirmDeleteDataset(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-40 disabled:cursor-not-allowed text-rose-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Dataset</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    id="btn-settings-confirm-delete-dataset"
                    onClick={() => {
                      deleteDataset();
                      setConfirmDeleteDataset(false);
                    }}
                    className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Confirm Delete ({customers.length.toLocaleString()})
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteDataset(false)}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ML Churn Prediction Model Row */}
          <div className="py-4 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-sm font-semibold text-slate-900">ML Churn Prediction Model</span>
                <span className="text-xs text-slate-400">·</span>
                {churnModel ? (
                  <span className="text-xs font-medium text-slate-600 tabular-nums">
                    {churnModel.version} · Accuracy {churnModel.metrics.accuracy}% · ROC-AUC{' '}
                    {churnModel.metrics.rocAuc.toFixed(2)}
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-amber-700">
                    Not trained (No active model)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {churnModel
                  ? `${churnModel.algorithm} (${churnModel.trainingSource}). Delete or retrain weights on your active dataset.`
                  : customers.length >= 4
                  ? 'No ML model is active. Train Logistic Regression directly on your customer dataset.'
                  : 'Add or import at least 4 customer accounts to train the Logistic Regression model.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {churnModel === null ? (
                <button
                  type="button"
                  id="btn-settings-train-model"
                  disabled={customers.length < 4}
                  onClick={retrainChurnModel}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Train Model ({customers.length}/4 min)</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    id="btn-settings-retrain-model"
                    disabled={customers.length < 4}
                    onClick={() => {
                      setConfirmDeleteModel(false);
                      retrainChurnModel();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retrain Model</span>
                  </button>

                  {!confirmDeleteModel ? (
                    <button
                      type="button"
                      id="btn-settings-delete-model"
                      onClick={() => setConfirmDeleteModel(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete ML Model</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        id="btn-settings-confirm-delete-model"
                        onClick={() => {
                          deleteChurnModel();
                          setConfirmDeleteModel(false);
                        }}
                        className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        Confirm Delete Model
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteModel(false)}
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
