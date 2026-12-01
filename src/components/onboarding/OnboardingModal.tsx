import React, { useState } from 'react';
import { useRetention } from '../../context/RetentionContext';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

export const OnboardingModal: React.FC = () => {
  const { isOnboardingOpen, closeOnboarding, importCsvCustomers, showToast } = useRetention();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [fileName, setFileName] = useState('enterprise_accounts_q3_telemetry.csv');
  const [fileSize, setFileSize] = useState('142 KB');
  const [isDragging, setIsDragging] = useState(false);

  // Field mapping state
  const [mappings, setMappings] = useState({
    customerName: 'account_name',
    company: 'company_legal_name',
    email: 'primary_contact_email',
    arr: 'annual_recurring_revenue',
    lastActive: 'last_login_timestamp',
    supportTickets: 'unresolved_ticket_count',
  });

  if (!isOnboardingOpen) return null;

  const sampleRows = [
    { name: 'AcroScale Systems', company: 'AcroScale Corp', arr: '$48,000', lastActive: '2 days ago', tickets: '1' },
    { name: 'FinVertex Labs', company: 'FinVertex Technologies', arr: '$72,000', lastActive: '14 days ago', tickets: '3' },
    { name: 'Skyline Logistics', company: 'Skyline Express Ltd', arr: '$32,000', lastActive: '45 days ago', tickets: '4' },
  ];

  const handleCompleteImport = () => {
    importCsvCustomers(sampleRows);
    showToast('Import Complete', '18 customer accounts successfully synchronized and scored.', 'success');
    closeOnboarding();
    setStep(1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
          <div>
            <span className="text-[11px] font-semibold text-blue-600 uppercase tracking-wider">
              Step {step} of 4: Customer Data Ingestion
            </span>
            <h2 className="text-base font-bold text-slate-900">
              {step === 1 && 'Upload Customer Data (CSV)'}
              {step === 2 && 'Map CSV Headers to Platform Schema'}
              {step === 3 && 'Validation & Schema Preview'}
              {step === 4 && 'Import & AI Model Scoring'}
            </h2>
          </div>
          <button
            onClick={closeOnboarding}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {/* Step 1: Upload */}
          {step === 1 && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files?.[0]) {
                    setFileName(e.dataTransfer.files[0].name);
                    setFileSize(`${Math.round(e.dataTransfer.files[0].size / 1024)} KB`);
                  }
                }}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                  isDragging ? 'border-blue-500 bg-blue-50/50' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <UploadCloud className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800">
                  Drag and drop customer CSV file here
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Supports Salesforce, HubSpot, Stripe, or custom CSV exports
                </p>
                <label className="inline-block mt-3 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer transition-colors">
                  <span>Browse local files</span>
                  <input
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setFileName(e.target.files[0].name);
                        setFileSize(`${Math.round(e.target.files[0].size / 1024)} KB`);
                      }
                    }}
                  />
                </label>
              </div>

              {fileName && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    <div>
                      <span className="font-semibold text-slate-800">{fileName}</span>
                      <span className="text-slate-400 ml-2">({fileSize})</span>
                    </div>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
              )}
            </div>
          )}

          {/* Step 2: Map Fields */}
          {step === 2 && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Verify auto-detected CSV headers corresponding to core customer retention signals:
              </p>

              <div className="space-y-2.5">
                {[
                  { field: 'Customer Name', key: 'customerName', defaultCol: 'account_name' },
                  { field: 'Company Legal Name', key: 'company', defaultCol: 'company_legal_name' },
                  { field: 'Primary Contact Email', key: 'email', defaultCol: 'primary_contact_email' },
                  { field: 'Annual Recurring Revenue (ARR)', key: 'arr', defaultCol: 'annual_recurring_revenue' },
                  { field: 'Last Activity / Login', key: 'lastActive', defaultCol: 'last_login_timestamp' },
                  { field: 'Open Support Tickets', key: 'supportTickets', defaultCol: 'unresolved_ticket_count' },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <span className="font-medium text-slate-700">{item.field}</span>
                    <select
                      value={(mappings as any)[item.key]}
                      onChange={(e) =>
                        setMappings({ ...mappings, [item.key]: e.target.value })
                      }
                      className="text-xs font-mono bg-white border border-slate-200 rounded px-2 py-1 text-blue-700 font-semibold focus:outline-none"
                    >
                      <option value={item.defaultCol}>{item.defaultCol}</option>
                      <option value="custom_col">custom_export_field</option>
                      <option value="skip">-- Skip Field --</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Validate */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <span>
                  Validation passed: 18 valid customer records detected, 0 schema errors, 100% telemetry fields populated.
                </span>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-800 block mb-1">
                  Preview Sample Records
                </span>
                <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px]">
                      <tr>
                        <th className="p-2">Customer</th>
                        <th className="p-2">ARR</th>
                        <th className="p-2">Last Active</th>
                        <th className="p-2">Tickets</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sampleRows.map((r, i) => (
                        <tr key={i}>
                          <td className="p-2 font-semibold text-slate-800">{r.name}</td>
                          <td className="p-2 text-slate-700">{r.arr}</td>
                          <td className="p-2 text-slate-500">{r.lastActive}</td>
                          <td className="p-2 text-slate-700">{r.tickets}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Import */}
          {step === 4 && (
            <div className="space-y-4 text-center py-4">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-200">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Ready to Ingest &amp; Score</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  Click below to synchronize records into the Customer Directory and run initial Churn Risk probability calculations.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => ((s - 1) as any))}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => ((s + 1) as any))}
              className="inline-flex items-center gap-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              id="btn-confirm-import-csv"
              type="button"
              onClick={handleCompleteImport}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Complete Ingestion</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
