import React, { useState, useRef } from 'react';
import { useRetention } from '../../context/RetentionContext';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Download,
  Loader2,
} from 'lucide-react';
import {
  parseCsvTextAsync,
  buildCustomersFromCsvRowsAsync,
  CSV_HEADER_TEMPLATE,
  MAX_CSV_IMPORT_ROWS,
} from '../../utils/csvParser';
import { Customer } from '../../types/retention';

export const OnboardingModal: React.FC = () => {
  const { isOnboardingOpen, closeOnboarding, importCustomers, orgSettings, showToast, churnModel } =
    useRetention();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [step, setStep] = useState<'upload' | 'preview'>('upload');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parsedCustomers, setParsedCustomers] = useState<Customer[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [replaceExisting, setReplaceExisting] = useState(true);

  if (!isOnboardingOpen) return null;

  const processCsvText = async (text: string, name: string, sizeLabel: string) => {
    setErrorMsg('');
    setNoticeMsg('');
    setIsParsing(true);

    try {
      const { rows, totalDetectedRows, truncated } = await parseCsvTextAsync(text);
      if (rows.length === 0) {
        setParsedCustomers([]);
        setErrorMsg(
          'No valid customer rows found. Ensure your CSV has a header row (e.g., name,company,email,arr,days_inactive,open_tickets).'
        );
        return;
      }

      const customers = await buildCustomersFromCsvRowsAsync(
        rows,
        orgSettings.riskThresholdCritical || 80,
        orgSettings.riskThresholdAtRisk || 50,
        orgSettings.currency || '$',
        churnModel
      );

      setFileName(name);
      setFileSize(sizeLabel);
      setParsedCustomers(customers);

      if (truncated) {
        setNoticeMsg(
          `Loaded the first ${MAX_CSV_IMPORT_ROWS.toLocaleString()} of ${totalDetectedRows.toLocaleString()} rows to keep your browser responsive.`
        );
      }
    } catch {
      setErrorMsg('Failed to parse CSV file. Please check the file formatting.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setErrorMsg('Please select a valid .csv file.');
      return;
    }
    try {
      const text = await file.text();
      const kb = Math.max(1, Math.round(file.size / 1024));
      await processCsvText(text, file.name, `${kb.toLocaleString()} KB`);
    } catch {
      setErrorMsg('Unable to read the selected file.');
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

  const handleCompleteImport = () => {
    if (parsedCustomers.length === 0) return;
    importCustomers(parsedCustomers, replaceExisting);
    showToast(
      'CSV Imported',
      `${parsedCustomers.length.toLocaleString()} customer accounts imported and saved.`,
      'success'
    );
    setStep('upload');
    setFileName('');
    setParsedCustomers([]);
    setNoticeMsg('');
    closeOnboarding();
  };

  const currency = orgSettings.currency || '$';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {step === 'upload' ? 'Import Customer Data (CSV)' : 'Review Customer Records'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {step === 'upload'
                ? 'Upload a CSV export to score accounts and load them into your workspace.'
                : `${parsedCustomers.length.toLocaleString()} customers parsed and ready to import.`}
            </p>
          </div>
          <button
            type="button"
            onClick={closeOnboarding}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {step === 'upload' && (
            <>
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>Columns: name, company, email, arr, days_inactive, open_tickets</span>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-semibold whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV Template</span>
                </button>
              </div>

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
                  if (file) void handleFile(file);
                }}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                  isDragging ? 'border-blue-500 bg-blue-50/50' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {isParsing ? (
                  <div className="py-2 space-y-2">
                    <Loader2 className="w-8 h-8 text-blue-600 mx-auto animate-spin" />
                    <p className="text-xs font-bold text-slate-800">
                      Parsing and scoring customer dataset...
                    </p>
                  </div>
                ) : (
                  <>
                    <UploadCloud className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-800">
                      Drag and drop customer CSV file here
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Supports Salesforce, HubSpot, Stripe, or custom CSV exports
                    </p>
                    <label className="inline-block mt-3 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors">
                      <span>Browse local files</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv,text/csv"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleFile(file);
                        }}
                      />
                    </label>
                  </>
                )}
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {noticeMsg && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                  <span>{noticeMsg}</span>
                </div>
              )}

              {fileName && parsedCustomers.length > 0 && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold text-slate-800 truncate">{fileName}</span>
                    <span className="text-slate-400 shrink-0">({fileSize})</span>
                    <span className="text-emerald-700 font-semibold shrink-0 tabular-nums">
                      · {parsedCustomers.length.toLocaleString()} rows
                    </span>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={replaceExisting}
                  onChange={(e) => setReplaceExisting(e.target.checked)}
                  className="rounded border-slate-300 accent-blue-600"
                />
                <span>Replace existing customers in directory with this CSV</span>
              </label>
            </>
          )}

          {step === 'preview' && (
            <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px]">
                  <tr>
                    <th className="p-2.5">Customer</th>
                    <th className="p-2.5">Company</th>
                    <th className="p-2.5">ARR</th>
                    <th className="p-2.5">Inactive</th>
                    <th className="p-2.5 text-right">Churn Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parsedCustomers.slice(0, 8).map((c) => (
                    <tr key={c.id}>
                      <td className="p-2.5 font-semibold text-slate-800">{c.name}</td>
                      <td className="p-2.5 text-slate-600">{c.company}</td>
                      <td className="p-2.5 text-slate-700 tabular-nums">
                        {currency}
                        {c.customerValue.toLocaleString()}
                      </td>
                      <td className="p-2.5 text-slate-500 tabular-nums">{c.usage.daysInactive}d</td>
                      <td className="p-2.5 text-right font-semibold tabular-nums">
                        {c.churnProbability}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          {step === 'preview' ? (
            <button
              type="button"
              onClick={() => setStep('upload')}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {step === 'upload' ? (
            <button
              type="button"
              disabled={isParsing || parsedCustomers.length === 0}
              onClick={() => setStep('preview')}
              className="inline-flex items-center gap-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg transition-colors"
            >
              <span>Preview Records</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              id="btn-confirm-import-csv"
              type="button"
              onClick={handleCompleteImport}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Import {parsedCustomers.length.toLocaleString()} Customers</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
