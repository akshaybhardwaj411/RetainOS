import React, { useState, useEffect } from 'react';
import { X, UserCheck } from 'lucide-react';
import { useRetention } from '../../context/RetentionContext';

const INDUSTRIES = [
  'B2B SaaS',
  'Fintech',
  'Healthcare Tech',
  'E-commerce Tech',
  'Logistics Tech',
  'AI & Data Infrastructure',
  'Enterprise Software',
];

export const EditCustomerModal: React.FC = () => {
  const { isEditCustomerOpen, closeEditCustomer, editingCustomer, updateCustomer, orgSettings } = useRetention();

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [planName, setPlanName] = useState('Growth');
  const [arr, setArr] = useState('24000');
  const [daysInactive, setDaysInactive] = useState('0');
  const [openTickets, setOpenTickets] = useState('0');
  const [adoption, setAdoption] = useState('75');
  const [seatUtil, setSeatUtil] = useState('80');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (editingCustomer) {
      setName(editingCustomer.name || '');
      setCompany(editingCustomer.company || '');
      setContactEmail(editingCustomer.contactEmail || '');
      setIndustry(editingCustomer.industry || INDUSTRIES[0]);
      setPlanName(editingCustomer.subscription?.planName || 'Growth');
      setArr(String(editingCustomer.customerValue || 24000));
      setDaysInactive(String(editingCustomer.usage?.daysInactive ?? 0));
      setOpenTickets(String(editingCustomer.supportTickets?.filter((t) => t.status !== 'resolved').length ?? 0));
      setAdoption(String(editingCustomer.usage?.coreFeatureAdoptionPercent ?? 75));
      setSeatUtil(String(editingCustomer.usage?.licenseUtilizationPercent ?? 80));
      setErrorMsg('');
    }
  }, [editingCustomer]);

  if (!isEditCustomerOpen || !editingCustomer) return null;

  const currency = orgSettings.currency || '$';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim() || !company.trim()) {
      setErrorMsg('Customer name and company name are required.');
      return;
    }

    const parsedArr = Math.max(0, Number(arr) || 0);
    if (parsedArr <= 0) {
      setErrorMsg('Please enter an Annual Recurring Revenue (ARR) greater than 0.');
      return;
    }

    updateCustomer(editingCustomer.id, {
      name: name.trim(),
      company: company.trim(),
      contactEmail: contactEmail.trim() || `contact@${company.trim().toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      industry,
      planName: planName.trim() || 'Growth',
      arr: parsedArr,
      daysInactive: Math.max(0, Math.min(365, Number(daysInactive) || 0)),
      openTickets: Math.max(0, Math.min(50, Number(openTickets) || 0)),
      coreFeatureAdoptionPercent: Math.max(0, Math.min(100, Number(adoption) || 0)),
      licenseUtilizationPercent: Math.max(0, Math.min(100, Number(seatUtil) || 0)),
    });

    closeEditCustomer();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeEditCustomer();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden my-6"
      >
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Edit Customer Account</h2>
              <p className="text-xs text-slate-500">Update account profile and telemetry metrics to re-score churn risk.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeEditCustomer}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Name</label>
              <input
                id="edit-cust-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Customer full name"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company</label>
              <input
                id="edit-cust-company"
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company name"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email</label>
              <input
                id="edit-cust-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Industry</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Plan Name</label>
              <input
                type="text"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                placeholder="Growth / Enterprise"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Annual Value ({currency} ARR)
              </label>
              <input
                id="edit-cust-arr"
                type="number"
                min={1}
                required
                value={arr}
                onChange={(e) => setArr(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Days Inactive</label>
              <input
                id="edit-cust-inactive"
                type="number"
                min={0}
                max={365}
                value={daysInactive}
                onChange={(e) => setDaysInactive(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Open Support Tickets</label>
              <input
                id="edit-cust-tickets"
                type="number"
                min={0}
                max={50}
                value={openTickets}
                onChange={(e) => setOpenTickets(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Feature Adoption (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={adoption}
                onChange={(e) => setAdoption(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Seat Utilization (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={seatUtil}
                onChange={(e) => setSeatUtil(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden tabular-nums"
              />
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={closeEditCustomer}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            Cancel
          </button>
          <button
            id="btn-submit-edit-customer"
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Save &amp; Re-score</span>
          </button>
        </div>
      </form>
    </div>
  );
};
