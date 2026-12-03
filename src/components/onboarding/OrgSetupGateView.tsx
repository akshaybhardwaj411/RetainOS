import React, { useState, useEffect, useRef } from 'react';
import {
  Building2,
  DollarSign,
  ArrowRight,
  ArrowLeft,
  ShieldAlert,
  LogOut,
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';
import { useRetention } from '../../context/RetentionContext';
import { OrganizationProfile, Customer } from '../../types/retention';
import {
  parseCsvTextAsync,
  buildCustomersFromCsvRowsAsync,
  CSV_HEADER_TEMPLATE,
  ParsedCsvRow,
  MAX_CSV_IMPORT_ROWS,
} from '../../utils/csvParser';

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

export const OrgSetupGateView: React.FC = () => {
  const {
    currentUser,
    currentOrganization,
    saveOrganizationSetup,
    setHasCompletedOrgSetup,
    setCurrentTab,
    orgSetupGateStage,
    setOrgSetupGateStage,
    importCustomers,
    logout,
    showToast,
    churnModel,
  } = useRetention();

  const stage = orgSetupGateStage;
  const setStage = setOrgSetupGateStage;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [formData, setFormData] = useState<Partial<OrganizationProfile>>({
    id: currentOrganization.id,
    name: currentOrganization.name,
    industry: currentOrganization.industry,
    companySize: currentOrganization.companySize,
    targetNrrPercent: currentOrganization.targetNrrPercent || 115,
    currency: currentOrganization.currency || '$',
    riskThresholdCritical: currentOrganization.riskThresholdCritical || 80,
    riskThresholdAtRisk: currentOrganization.riskThresholdAtRisk || 50,
  });

  // CSV Upload state
  const [isDragging, setIsDragging] = useState(false);
  const [isParsingCsv, setIsParsingCsv] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadedFileSize, setUploadedFileSize] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<ParsedCsvRow[]>([]);
  const [parsedCustomers, setParsedCustomers] = useState<Customer[]>([]);
  const [csvError, setCsvError] = useState<string>('');
  const [csvNotice, setCsvNotice] = useState<string>('');

  useEffect(() => {
    setFormData({
      id: currentOrganization.id,
      name: currentOrganization.name,
      industry: currentOrganization.industry,
      companySize: currentOrganization.companySize,
      targetNrrPercent: currentOrganization.targetNrrPercent || 115,
      currency: currentOrganization.currency || '$',
      riskThresholdCritical: currentOrganization.riskThresholdCritical || 80,
      riskThresholdAtRisk: currentOrganization.riskThresholdAtRisk || 50,
    });
  }, [currentOrganization.id]);

  const handleSaveOrgAndContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) return;
    saveOrganizationSetup(formData, true, false);
    setStage('csv');
  };

  const processCsvContent = async (text: string, fileName: string, fileSizeLabel: string) => {
    setCsvError('');
    setCsvNotice('');
    setIsParsingCsv(true);

    try {
      const { rows, totalDetectedRows, truncated } = await parseCsvTextAsync(text);
      if (rows.length === 0) {
        setParsedRows([]);
        setParsedCustomers([]);
        setUploadedFileName(fileName);
        setUploadedFileSize(fileSizeLabel);
        setCsvError(
          'No valid customer rows detected. Include a header row (e.g., name,company,email,arr,days_inactive,open_tickets) and at least one data row.'
        );
        return;
      }

      const built = await buildCustomersFromCsvRowsAsync(
        rows,
        formData.riskThresholdCritical || 80,
        formData.riskThresholdAtRisk || 50,
        formData.currency || '$',
        churnModel
      );

      setUploadedFileName(fileName);
      setUploadedFileSize(fileSizeLabel);
      setParsedRows(rows);
      setParsedCustomers(built);

      if (truncated) {
        setCsvNotice(
          `Loaded the first ${MAX_CSV_IMPORT_ROWS.toLocaleString()} of ${totalDetectedRows.toLocaleString()} rows to keep your browser responsive.`
        );
      }
    } catch {
      setCsvError('Failed to parse CSV file. Please verify the file format.');
    } finally {
      setIsParsingCsv(false);
    }
  };

  const handleFileSelected = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setCsvError('Please select a valid .csv file.');
      return;
    }
    try {
      const text = await file.text();
      const kb = Math.max(1, Math.round(file.size / 1024));
      await processCsvContent(text, file.name, `${kb.toLocaleString()} KB`);
    } catch {
      setCsvError('Could not read the selected CSV file.');
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([CSV_HEADER_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'retainai_customers_template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleClearCsv = () => {
    setUploadedFileName('');
    setUploadedFileSize('');
    setParsedRows([]);
    setParsedCustomers([]);
    setCsvError('');
    setCsvNotice('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImportAndEnterDashboard = () => {
    if (parsedCustomers.length === 0) return;
    importCustomers(parsedCustomers, true);
    setHasCompletedOrgSetup(true);
    setCurrentTab('action-center');
  };

  const handleSkipCsv = () => {
    saveOrganizationSetup(formData, true, true);
    setHasCompletedOrgSetup(true);
    setCurrentTab('action-center');
    showToast('Workspace Ready', `${formData.name || currentOrganization.name} is ready.`, 'success');
  };

  const currency = formData.currency || '$';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="h-16 bg-white border-b border-slate-200 px-6 lg:px-10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900">RetainAI</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-600 hidden sm:inline">{currentUser.name}</span>
          <button
            id="btn-org-gate-logout"
            type="button"
            onClick={logout}
            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Setup Container */}
      <main className="flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                {stage === 'org' ? 'Set up your organization' : 'Import customer data'}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {stage === 'org'
                  ? 'Enter your core organization details and churn thresholds.'
                  : 'Upload a CSV file of your customer accounts to populate your workspace.'}
              </p>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold">
              <span
                className={`px-2.5 py-1 rounded-md border ${
                  stage === 'org'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-500 border-slate-200'
                }`}
              >
                Organization
              </span>
              <span className="text-slate-300">/</span>
              <span
                className={`px-2.5 py-1 rounded-md border ${
                  stage === 'csv'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-500 border-slate-200'
                }`}
              >
                Customer CSV
              </span>
            </div>
          </div>

          {stage === 'org' && (
            <form
              onSubmit={handleSaveOrgAndContinue}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
            >
              <div className="p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label
                      htmlFor="org-gate-name-input"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Organization Name
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="org-gate-name-input"
                        type="text"
                        required
                        value={formData.name || ''}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Enter organization name"
                        className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Industry
                    </label>
                    <select
                      value={formData.industry}
                      onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                    >
                      {INDUSTRIES.map((ind) => (
                        <option key={ind} value={ind}>
                          {ind}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Company Size
                    </label>
                    <select
                      value={formData.companySize}
                      onChange={(e) => setFormData({ ...formData, companySize: e.target.value })}
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                    >
                      {COMPANY_SIZES.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Reporting Currency
                    </label>
                    <div className="relative">
                      <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <select
                        value={formData.currency}
                        onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                        className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                      >
                        <option value="$">USD ($) - US Dollar</option>
                        <option value="€">EUR (€) - Euro</option>
                        <option value="£">GBP (£) - British Pound</option>
                        <option value="₹">INR (₹) - Indian Rupee</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Target Net Retention Rate (%)
                    </label>
                    <input
                      type="number"
                      min={90}
                      max={160}
                      value={formData.targetNrrPercent || 115}
                      onChange={(e) =>
                        setFormData({ ...formData, targetNrrPercent: Number(e.target.value) || 115 })
                      }
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden tabular-nums"
                    />
                  </div>
                </div>

                {/* Risk Thresholds */}
                <div className="pt-2 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/40">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-rose-800">Critical Risk Cutoff</span>
                      <span className="text-sm font-bold text-rose-700 tabular-nums">
                        ≥ {formData.riskThresholdCritical}%
                      </span>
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

                  <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-amber-800">At-Risk Warning Cutoff</span>
                      <span className="text-sm font-bold text-amber-800 tabular-nums">
                        ≥ {formData.riskThresholdAtRisk}%
                      </span>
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

              <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-end">
                <button
                  id="btn-org-gate-next"
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          )}

          {stage === 'csv' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-600">
                    Recommended columns:{' '}
                    <span className="font-mono text-slate-800">
                      name, company, email, industry, plan, arr, days_inactive, open_tickets
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV Template</span>
                  </button>
                </div>

                {/* Dropzone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleFileSelected(file);
                  }}
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                    isDragging
                      ? 'border-blue-500 bg-blue-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {isParsingCsv ? (
                    <div className="py-2 space-y-2">
                      <Loader2 className="w-8 h-8 text-blue-600 mx-auto animate-spin" />
                      <p className="text-sm font-semibold text-slate-800">
                        Parsing and scoring customer dataset...
                      </p>
                    </div>
                  ) : (
                    <>
                      <UploadCloud className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-slate-800">
                        Drag and drop your customer CSV file here
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Exported from Salesforce, HubSpot, Stripe, or spreadsheet
                      </p>
                      <label className="inline-block mt-4 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors">
                        <span>Choose CSV File</span>
                        <input
                          ref={fileInputRef}
                          id="org-csv-file-input"
                          type="file"
                          accept=".csv,text/csv"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void handleFileSelected(file);
                          }}
                        />
                      </label>
                    </>
                  )}
                </div>

                {csvError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                    <span>{csvError}</span>
                  </div>
                )}

                {csvNotice && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                    <span>{csvNotice}</span>
                  </div>
                )}

                {uploadedFileName && !csvError && (
                  <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-semibold text-slate-900 truncate">{uploadedFileName}</span>
                      <span className="text-slate-500 shrink-0">({uploadedFileSize})</span>
                      <span className="text-emerald-700 font-semibold shrink-0 tabular-nums">
                        · {parsedRows.length.toLocaleString()} customers ready
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearCsv}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
                      aria-label="Remove CSV file"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Preview Table */}
                {parsedCustomers.length > 0 && (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-800">
                        Customer Preview ({parsedCustomers.length.toLocaleString()} records)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Showing first {Math.min(6, parsedCustomers.length)}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-white border-b border-slate-200 text-slate-500">
                          <tr>
                            <th className="py-2.5 px-4 font-medium">Customer</th>
                            <th className="py-2.5 px-4 font-medium">Company</th>
                            <th className="py-2.5 px-4 font-medium">ARR</th>
                            <th className="py-2.5 px-4 font-medium">Inactive</th>
                            <th className="py-2.5 px-4 font-medium">Tickets</th>
                            <th className="py-2.5 px-4 font-medium text-right">Churn Risk</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {parsedCustomers.slice(0, 6).map((c) => (
                            <tr key={c.id}>
                              <td className="py-2.5 px-4 font-semibold text-slate-900">{c.name}</td>
                              <td className="py-2.5 px-4 text-slate-600">{c.company}</td>
                              <td className="py-2.5 px-4 text-slate-800 tabular-nums font-medium">
                                {currency}
                                {c.customerValue.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-4 text-slate-600 tabular-nums">
                                {c.usage.daysInactive}d
                              </td>
                              <td className="py-2.5 px-4 text-slate-600 tabular-nums">
                                {c.supportTickets.length}
                              </td>
                              <td className="py-2.5 px-4 text-right tabular-nums font-semibold">
                                <span
                                  className={
                                    c.riskLevel === 'critical'
                                      ? 'text-rose-600'
                                      : c.riskLevel === 'at-risk'
                                      ? 'text-amber-600'
                                      : 'text-emerald-600'
                                  }
                                >
                                  {c.churnProbability}%
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStage('org')}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>

                <div className="flex items-center gap-3">
                  <button
                    id="btn-org-csv-skip"
                    type="button"
                    onClick={handleSkipCsv}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Skip for now
                  </button>
                  <button
                    id="btn-org-gate-complete"
                    type="button"
                    disabled={isParsingCsv || parsedCustomers.length === 0}
                    onClick={handleImportAndEnterDashboard}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {parsedCustomers.length > 0
                        ? `Import ${parsedCustomers.length.toLocaleString()} Customers`
                        : 'Import Customers'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
