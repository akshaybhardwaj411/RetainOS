import React, { useState, useEffect } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { ActionType } from '../../types/retention';
import {
  X,
  Send,
  Sparkles,
  CheckCircle2,
  Calendar,
  User,
  ShieldCheck,
  FileText,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

export const ActionExecutionModal: React.FC = () => {
  const { executionModal, closeExecutionModal, executeRetentionAction, showToast } = useRetention();

  if (!executionModal.isOpen || !executionModal.customer) return null;

  const c = executionModal.customer;
  const [selectedType, setSelectedType] = useState<ActionType>(executionModal.initialActionType);

  // Email form state
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [isGeneratingEmail, setIsGeneratingEmail] = useState(false);
  const [emailTone, setEmailTone] = useState<'empathetic' | 'concise' | 'roi'>('empathetic');

  // Task form state
  const [taskAssignee, setTaskAssignee] = useState('Elena Rostova (CS Lead)');
  const [taskPriority, setTaskPriority] = useState<'urgent' | 'high' | 'medium'>('urgent');
  const [taskDueDate, setTaskDueDate] = useState('2026-09-24');
  const [taskNotes, setTaskNotes] = useState(
    `Reach out directly to ${c.name} regarding unresolved support tickets and arrange a 30-minute review session.`
  );

  // Retention Offer state
  const [offerDiscountPercent, setOfferDiscountPercent] = useState<number>(15);
  const [offerAddon, setOfferAddon] = useState('Complimentary Dedicated Solutions Architect Support');
  const [financeApprovalChecked, setFinanceApprovalChecked] = useState(false);

  // Generate / Load default email draft
  useEffect(() => {
    let isSubscribed = true;

    async function loadEmailDraft() {
      setIsGeneratingEmail(true);
      try {
        const res = await fetch('/api/ai/generate-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: c.name,
            company: c.company,
            churnProbability: c.churnProbability,
            riskReasons: c.primaryRiskReasons,
            value: `$${c.customerValue.toLocaleString()} ARR`,
            style: emailTone,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (isSubscribed) {
            setEmailSubject(data.subject || `Supporting ${c.company}'s Success with RetentionOS`);
            setEmailBody(data.body || '');
          }
        }
      } catch (e) {
        if (isSubscribed) {
          setEmailSubject(`Prioritizing ${c.company}'s platform outcomes`);
          setEmailBody(
            `Hi ${c.name},\n\nI was reviewing your account activity and wanted to personally reach out. We noticed recent friction with ${
              c.primaryRiskReasons[0] || 'usage'
            }.\n\nI'd love to set up a 15-minute check-in this week to assist your team directly.\n\nBest regards,\nCustomer Success Leadership`
          );
        }
      } finally {
        if (isSubscribed) setIsGeneratingEmail(false);
      }
    }

    if (selectedType === 'personal-outreach' || selectedType === 'executive-sponsor-call' || selectedType === 'automated-campaign') {
      loadEmailDraft();
    }

    return () => {
      isSubscribed = false;
    };
  }, [c.id, selectedType, emailTone]);

  const handleSendEmail = () => {
    executeRetentionAction(c.id, {
      actionType: selectedType,
      title: `Personal Email Sent: "${emailSubject}"`,
      notes: `Sent personalized retention outreach to ${c.contactEmail}. Tone: ${emailTone}.`,
      outcome: 'in-progress',
      revenueSaved: Math.round(c.customerValue * 0.7),
    });
  };

  const handleCreateTask = () => {
    executeRetentionAction(c.id, {
      actionType: 'support-intervention',
      title: `CS Task Created: Outreach to ${c.name}`,
      notes: `Assigned to ${taskAssignee} with ${taskPriority} priority. Due: ${taskDueDate}. Notes: ${taskNotes}`,
      outcome: 'in-progress',
      revenueSaved: Math.round(c.customerValue * 0.6),
    });
  };

  const handleConfirmOffer = () => {
    if (!financeApprovalChecked) {
      showToast('Confirmation Required', 'Please confirm finance policy compliance before executing the retention offer.', 'warning');
      return;
    }

    executeRetentionAction(c.id, {
      actionType: 'retention-offer',
      title: `Retention Offer Applied: ${offerDiscountPercent}% Concession`,
      notes: `Authorized ${offerDiscountPercent}% renewal discount plus ${offerAddon}.`,
      outcome: 'saved',
      revenueSaved: Math.round(c.customerValue * (1 - offerDiscountPercent / 100)),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Retention Intervention
            </span>
            <h2 className="text-base font-bold text-slate-900">
              Execute Action for {c.name} ({c.company})
            </h2>
          </div>
          <button
            onClick={closeExecutionModal}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Type Selector Strip */}
        <div className="px-5 py-2.5 bg-slate-100/70 border-b border-slate-200 flex items-center gap-2 overflow-x-auto text-xs">
          <span className="text-slate-500 font-medium whitespace-nowrap">Mode:</span>
          {[
            { id: 'personal-outreach', label: 'Email Outreach' },
            { id: 'support-intervention', label: 'CS Task / Escalation' },
            { id: 'retention-offer', label: 'Retention Concession' },
          ].map((mode) => (
            <button
              key={mode.id}
              onClick={() => setSelectedType(mode.id as any)}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap ${
                selectedType === mode.id || (selectedType === 'executive-sponsor-call' && mode.id === 'personal-outreach')
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {/* Mode A: Email */}
          {(selectedType === 'personal-outreach' ||
            selectedType === 'executive-sponsor-call' ||
            selectedType === 'automated-campaign') && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  AI Generated Customer Email
                </span>

                {/* Tone selector */}
                <div className="flex items-center gap-1 text-[11px]">
                  <span className="text-slate-400">Tone:</span>
                  {(['empathetic', 'concise', 'roi'] as const).map((tone) => (
                    <button
                      key={tone}
                      onClick={() => setEmailTone(tone)}
                      className={`px-2 py-0.5 rounded capitalize ${
                        emailTone === tone
                          ? 'bg-blue-100 text-blue-700 font-semibold'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tone}
                    </button>
                  ))}
                </div>
              </div>

              {isGeneratingEmail ? (
                <div className="py-12 text-center text-xs text-slate-500 space-y-2">
                  <RefreshCw className="w-5 h-5 text-blue-600 animate-spin mx-auto" />
                  <p>Synthesizing tailored retention outreach based on account signals...</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                      Recipient & Subject
                    </label>
                    <div className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 mb-2">
                      To: <strong>{c.name}</strong> &lt;{c.contactEmail}&gt; ({c.contactRole})
                    </div>
                    <input
                      type="text"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      className="w-full text-xs font-semibold p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                      Email Body (Editable)
                    </label>
                    <textarea
                      rows={8}
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 leading-relaxed resize-y"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mode B: Customer Success Task */}
          {selectedType === 'support-intervention' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                  Assignee
                </label>
                <select
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                >
                  <option value="Elena Rostova (CS Lead)">Elena Rostova (CS Lead)</option>
                  <option value="Devon Price (Solutions Architect)">Devon Price (Solutions Architect)</option>
                  <option value="Marcus Holt (VP Customer Success)">Marcus Holt (VP Customer Success)</option>
                  <option value="Support Escalations Desk">Support Escalations Desk</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                    Priority
                  </label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  >
                    <option value="urgent">Urgent (24h SLA)</option>
                    <option value="high">High (48h SLA)</option>
                    <option value="medium">Medium</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                  Internal Operating Notes
                </label>
                <textarea
                  rows={4}
                  value={taskNotes}
                  onChange={(e) => setTaskNotes(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>
            </div>
          )}

          {/* Mode C: Retention Offer */}
          {selectedType === 'retention-offer' && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <span>
                  Concessions directly impact ARR. Financial verification is required prior to applying
                  contract adjustments.
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                  Proposed Discount Percentage
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={5}
                    max={30}
                    step={5}
                    value={offerDiscountPercent}
                    onChange={(e) => setOfferDiscountPercent(Number(e.target.value))}
                    className="flex-1"
                  />
                  <span className="text-sm font-bold text-slate-900 w-12 text-right">
                    {offerDiscountPercent}%
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Estimated ARR impact: -${((c.customerValue * offerDiscountPercent) / 100).toLocaleString()}{' '}
                  (Preserves ${((c.customerValue * (100 - offerDiscountPercent)) / 100).toLocaleString()} net ARR)
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                  Complimentary Value Add-on
                </label>
                <input
                  type="text"
                  value={offerAddon}
                  onChange={(e) => setOfferAddon(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={financeApprovalChecked}
                    onChange={(e) => setFinanceApprovalChecked(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-xs text-slate-700">
                    I confirm that this concession meets workspace governance guidelines and has been
                    verified against customer lifetime value.
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={closeExecutionModal}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
          >
            Cancel
          </button>

          {selectedType === 'personal-outreach' ||
          selectedType === 'executive-sponsor-call' ||
          selectedType === 'automated-campaign' ? (
            <button
              id="btn-confirm-send-email"
              onClick={handleSendEmail}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Approve & Send Email</span>
            </button>
          ) : selectedType === 'support-intervention' ? (
            <button
              id="btn-confirm-create-task"
              onClick={handleCreateTask}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Create Retention Task</span>
            </button>
          ) : (
            <button
              id="btn-confirm-apply-offer"
              onClick={handleConfirmOffer}
              disabled={!financeApprovalChecked}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-bold rounded-lg shadow-xs transition-colors ${
                financeApprovalChecked
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : 'bg-slate-300 cursor-not-allowed'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Authorize & Apply Concession</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
