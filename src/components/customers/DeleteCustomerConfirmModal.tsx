import React from 'react';
import { AlertTriangle, X, Trash2 } from 'lucide-react';
import { useRetention } from '../../context/RetentionContext';

export const DeleteCustomerConfirmModal: React.FC = () => {
  const { customerToDelete, cancelDeleteCustomer, confirmDeleteCustomer, orgSettings } = useRetention();

  if (!customerToDelete) return null;

  const currency = orgSettings.currency || '$';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) cancelDeleteCustomer();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-5 border-b border-slate-200 bg-rose-50/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Confirm Customer Removal</h2>
              <p className="text-xs text-slate-500">This action cannot be undone.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={cancelDeleteCustomer}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-3">
          <p className="text-xs text-slate-700 leading-relaxed">
            Are you sure you want to remove <strong className="text-slate-900">{customerToDelete.name}</strong> from <strong className="text-slate-900">{customerToDelete.company}</strong> ({currency}{customerToDelete.customerValue.toLocaleString()} ARR)?
          </p>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
            <p><strong>Risk Level:</strong> <span className="uppercase">{customerToDelete.riskLevel}</span> ({customerToDelete.churnProbability}% risk)</p>
            <p><strong>Primary Contact:</strong> {customerToDelete.contactEmail}</p>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={cancelDeleteCustomer}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            Cancel
          </button>
          <button
            id="btn-confirm-delete-customer"
            type="button"
            onClick={confirmDeleteCustomer}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Yes, Remove Customer</span>
          </button>
        </div>
      </div>
    </div>
  );
};
