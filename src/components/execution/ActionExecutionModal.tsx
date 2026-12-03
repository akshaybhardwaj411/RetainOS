import React, { useState, useEffect, useMemo } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { ActionType, Customer } from '../../types/retention';

function getFutureDateIso(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
}
import {
  X,
  Send,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  GraduationCap,
} from 'lucide-react';

function buildLocalModalDraft(
  c: Customer,
  tone: 'empathetic' | 'concise' | 'roi',
  currency: string,
  isExecCall: boolean
) {
  const reason = c.primaryRiskReasons[0] || 'recent changes in workspace activity';
  if (isExecCall) {
    return {
      subject: `Executive alignment sync: ${c.company}`,
      body: `Hi ${c.name},\n\nAs an executive sponsor for ${c.company}, I reviewed your account health and noticed ${reason.toLowerCase()}. I'd appreciate 20 minutes this week to align on your goals and clear any blockers.\n\nBest regards,\nExecutive Sponsor Team`,
    };
  }
  if (tone === 'concise') {
    return {
      subject: `Quick check-in: ${c.company}`,
      body: `Hi ${c.name},\n\nI noticed ${reason.toLowerCase()} on your ${c.company} account. Do you have 15 minutes this week to connect and resolve any blockers?\n\nBest regards,\nCustomer Success Team`,
    };
  }
  if (tone === 'roi') {
    return {
      subject: `Maximizing value for ${c.company}`,
      body: `Hi ${c.name},\n\nWe want to make sure ${c.company} gets full value from your ${currency}${c.customerValue.toLocaleString()} plan. I noticed ${reason.toLowerCase()} and would be happy to walk through a quick optimization session.\n\nWould 15 minutes this week work?\n\nBest regards,\nCustomer Success Team`,
    };
  }
  return {
    subject: `Prioritizing ${c.company}'s outcomes`,
    body: `Hi ${c.name},\n\nI was reviewing your account activity and wanted to reach out directly regarding ${reason.toLowerCase()}.\n\nI'd love to set up a 15-minute check-in this week to assist your team.\n\nBest regards,\nCustomer Success Team`,
  };
}

export const ActionExecutionModal: React.FC = () => {
  const {
    executionModal,
    closeExecutionModal,
    executeRetentionAction,
    showToast,
    orgSettings,
    currentUser,
    currentOrganization,
  } = useRetention();

  const currency = orgSettings.currency || '$';
  const c = executionModal.customer;
  const [selectedType, setSelectedType] = useState<ActionType>(executionModal.initialActionType);

  const assigneeOptions = useMemo(() => {
    const list: string[] = [];
    if (currentUser?.name) {
      list.push(`${currentUser.name} (${currentUser.role || 'Owner'})`);
    }
    for (const m of currentOrganization?.teamMembers || []) {
      const label = `${m.name} (${m.role})`;
      if (!list.includes(label)) list.push(label);
    }
    for (const fallback of [
      'Customer Success Lead',
      'Support Escalations Desk',
      'Solutions Engineering',
    ]) {
      if (!list.includes(fallback)) list.push(fallback);
    }
    return list;
  }, [currentUser?.name, currentUser?.role, currentOrganization?.teamMembers]);

  // Outreach form state
  const [outreachChannel, setOutreachChannel] = useState<'personal-outreach' | 'executive-sponsor-call'>('personal-outreach');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [aiFollowUpHint, setAiFollowUpHint] = useState('');
  const [aiOfferHint, setAiOfferHint] = useState('');
  const [isGeneratingEmail, setIsGeneratingEmail] = useState(false);
  const [aiError, setAiError] = useState('');
  const [emailTone, setEmailTone] = useState<'empathetic' | 'concise' | 'roi'>('empathetic');

  // Task form state
  const [taskAssignee, setTaskAssignee] = useState(() => assigneeOptions[0] || 'Customer Success Lead');
  const [taskPriority, setTaskPriority] = useState<'urgent' | 'high' | 'medium'>('urgent');
  const [taskDueDate, setTaskDueDate] = useState(() => getFutureDateIso(3));
  const [taskNotes, setTaskNotes] = useState('');

  // Retention Offer state
  const [offerDiscountPercent, setOfferDiscountPercent] = useState<number>(15);
  const [offerAddon, setOfferAddon] = useState('Dedicated Onboarding Review');
  const [financeApprovalChecked, setFinanceApprovalChecked] = useState(false);

  // Workshop state
  const [workshopFocus, setWorkshopFocus] = useState('Core Workflow Enablement');
  const [workshopDate, setWorkshopDate] = useState(() => getFutureDateIso(5));
  const [workshopNotes, setWorkshopNotes] = useState('');

  // Sync modal defaults when opened or customer changes
  useEffect(() => {
    if (!executionModal.isOpen || !c) return;
    setSelectedType(executionModal.initialActionType);
    setOutreachChannel(
      executionModal.initialActionType === 'executive-sponsor-call'
        ? 'executive-sponsor-call'
        : 'personal-outreach'
    );
    setTaskNotes(
      `Reach out directly to ${c.name} regarding ${c.primaryRiskReasons[0] || 'account risk'} and arrange a 30-minute review.`
    );
    setWorkshopNotes(
      `Invite ${c.company} champions to a 45-minute live enablement workshop.`
    );
    setFinanceApprovalChecked(false);
    setAiError('');
  }, [executionModal.isOpen, executionModal.initialActionType, c?.id, c?.name]);

  // Populate clean editable draft immediately without auto-calling Gemini
  useEffect(() => {
    if (!executionModal.isOpen || !c) return;
    const draft = buildLocalModalDraft(
      c,
      emailTone,
      currency,
      outreachChannel === 'executive-sponsor-call'
    );
    setEmailSubject(draft.subject);
    setEmailBody(draft.body);
    setAiFollowUpHint('');
    setAiOfferHint('');
    setAiError('');
  }, [executionModal.isOpen, c?.id, emailTone, currency, outreachChannel]);

  if (!executionModal.isOpen || !c) return null;

  const handleGenerateWithAi = async () => {
    setIsGeneratingEmail(true);
    setAiError('');
    try {
      const res = await fetch('/api/ai/generate-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: c.name,
          company: c.company,
          churnProbability: c.churnProbability,
          riskReasons: c.primaryRiskReasons,
          value: `${currency}${c.customerValue.toLocaleString()} ARR`,
          style: emailTone,
          actionType: outreachChannel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.message || 'Unable to generate AI draft right now.');
        return;
      }
      setEmailSubject(data.subject || emailSubject);
      setEmailBody(data.body || emailBody);
      setAiFollowUpHint(data.suggestedFollowUp || '');
      setAiOfferHint(data.recommendedOffer || '');
    } catch {
      setAiError('Network error while contacting AI draft service.');
    } finally {
      setIsGeneratingEmail(false);
    }
  };

  const handleSendEmail = () => {
    const isExec = outreachChannel === 'executive-sponsor-call';
    executeRetentionAction(c.id, {
      actionType: outreachChannel,
      title: isExec
        ? `Executive Sponsor Sync: "${emailSubject}"`
        : `Personal Email Sent: "${emailSubject}"`,
      notes: `Sent retention outreach to ${c.contactEmail}. Tone: ${emailTone}.`,
      outcome: 'in-progress',
      revenueSaved: Math.round(c.customerValue * 0.7),
    });
  };

  const handleCreateTask = () => {
    executeRetentionAction(c.id, {
      actionType: 'support-intervention',
      title: `Support Escalation: ${c.name}`,
      notes: `Assigned to ${taskAssignee} with ${taskPriority} priority. Due: ${taskDueDate}. Notes: ${taskNotes}`,
      outcome: 'in-progress',
      revenueSaved: Math.round(c.customerValue * 0.6),
    });
  };

  const handleConfirmOffer = () => {
    if (!financeApprovalChecked) {
      showToast('Confirmation Required', 'Please confirm the retention offer before applying.', 'warning');
      return;
    }

    executeRetentionAction(c.id, {
      actionType: 'retention-offer',
      title: `Retention Offer Applied: ${offerDiscountPercent}% Discount`,
      notes: `Applied ${offerDiscountPercent}% renewal discount plus ${offerAddon}.`,
      outcome: 'saved',
      revenueSaved: Math.round(c.customerValue * (1 - offerDiscountPercent / 100)),
    });
  };

  const handleScheduleWorkshop = () => {
    executeRetentionAction(c.id, {
      actionType: 'onboarding-workshop',
      title: `Onboarding Workshop: ${workshopFocus}`,
      notes: `Scheduled for ${workshopDate}. ${workshopNotes}`,
      outcome: 'in-progress',
      revenueSaved: Math.round(c.customerValue * 0.6),
    });
  };

  const isOutreachMode =
    selectedType === 'personal-outreach' || selectedType === 'executive-sponsor-call';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Retention Action
            </span>
            <h2 className="text-base font-bold text-slate-900">
              Execute Action for {c.name} ({c.company})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeExecutionModal}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-2.5 bg-slate-100/70 border-b border-slate-200 flex items-center gap-2 overflow-x-auto text-xs">
          <span className="text-slate-500 font-medium whitespace-nowrap">Playbook:</span>
          {[
            { id: 'personal-outreach' as ActionType, label: 'Outreach & Call' },
            { id: 'support-intervention' as ActionType, label: 'Support Task' },
            { id: 'retention-offer' as ActionType, label: 'Retention Offer' },
            { id: 'onboarding-workshop' as ActionType, label: 'Workshop' },
          ].map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setSelectedType(mode.id)}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedType === mode.id ||
                (selectedType === 'executive-sponsor-call' && mode.id === 'personal-outreach')
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {isOutreachMode && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <select
                    value={outreachChannel}
                    onChange={(e) => {
                      const val = e.target.value as 'personal-outreach' | 'executive-sponsor-call';
                      setOutreachChannel(val);
                      setSelectedType(val);
                    }}
                    className="px-2 py-1 rounded border border-slate-200 bg-slate-50 font-semibold text-slate-800"
                  >
                    <option value="personal-outreach">CSM Email</option>
                    <option value="executive-sponsor-call">Exec Sponsor Call</option>
                  </select>

                  {(['empathetic', 'concise', 'roi'] as const).map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => setEmailTone(tone)}
                      className={`px-2 py-1 rounded capitalize ${
                        emailTone === tone
                          ? 'bg-blue-100 text-blue-700 font-semibold'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tone}
                    </button>
                  ))}
                </div>

                <button
                  id="btn-modal-ai-generate-email"
                  type="button"
                  disabled={isGeneratingEmail}
                  onClick={handleGenerateWithAi}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 disabled:opacity-60 text-blue-700 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {isGeneratingEmail ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{isGeneratingEmail ? 'Drafting...' : 'Enhance with AI'}</span>
                </button>
              </div>

              {aiError && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{aiError} You can still edit and send the template below.</span>
                </div>
              )}

              {(aiFollowUpHint || aiOfferHint) && (
                <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg text-xs text-blue-900 space-y-1">
                  {aiFollowUpHint && (
                    <p>
                      <strong>Follow-up:</strong> {aiFollowUpHint}
                    </p>
                  )}
                  {aiOfferHint && (
                    <p>
                      <strong>Offer idea:</strong> {aiOfferHint}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                    Recipient &amp; Subject
                  </label>
                  <div className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 mb-2">
                    To: <strong>{c.name}</strong> &lt;{c.contactEmail}&gt;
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
                    Message Body
                  </label>
                  <textarea
                    rows={7}
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 leading-relaxed resize-y"
                  />
                </div>
              </div>
            </div>
          )}

          {selectedType === 'support-intervention' && (
            <div className="space-y-4">
              {c.supportTickets.length > 0 && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Open Tickets</p>
                  {c.supportTickets.map((t) => (
                    <p key={t.id} className="text-xs text-slate-700">
                      <strong className="font-mono">{t.id}</strong> · {t.title} ({t.severity})
                    </p>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                  Assignee
                </label>
                <select
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                >
                  {assigneeOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                    Priority
                  </label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as 'urgent' | 'high' | 'medium')}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  >
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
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
                  Notes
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

          {selectedType === 'retention-offer' && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <span>
                  Applying a discount reduces net renewal revenue. Confirm below before saving.
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                  Discount Percentage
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
                  <span className="text-sm font-bold text-slate-900 w-12 text-right tabular-nums">
                    {offerDiscountPercent}%
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                  Preserves {currency}
                  {((c.customerValue * (100 - offerDiscountPercent)) / 100).toLocaleString()} net ARR
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                  Value Add-on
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
                    Confirm and apply this retention offer for {c.company}.
                  </span>
                </label>
              </div>
            </div>
          )}

          {selectedType === 'onboarding-workshop' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                    Workshop Focus
                  </label>
                  <select
                    value={workshopFocus}
                    onChange={(e) => setWorkshopFocus(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  >
                    <option value="Core Workflow Enablement">Core Workflow Enablement</option>
                    <option value="Admin & Integration Setup">Admin &amp; Integration Setup</option>
                    <option value="Team Adoption Refresher">Team Adoption Refresher</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={workshopDate}
                    onChange={(e) => setWorkshopDate(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                  Agenda &amp; Goals
                </label>
                <textarea
                  rows={4}
                  value={workshopNotes}
                  onChange={(e) => setWorkshopNotes(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={closeExecutionModal}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
          >
            Cancel
          </button>

          {isOutreachMode ? (
            <button
              id="btn-confirm-send-email"
              type="button"
              onClick={handleSendEmail}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {outreachChannel === 'executive-sponsor-call'
                  ? 'Log & Send Exec Invite'
                  : 'Approve & Send Email'}
              </span>
            </button>
          ) : selectedType === 'support-intervention' ? (
            <button
              id="btn-confirm-create-task"
              type="button"
              onClick={handleCreateTask}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Create Escalation Task</span>
            </button>
          ) : selectedType === 'onboarding-workshop' ? (
            <button
              id="btn-confirm-schedule-workshop"
              type="button"
              onClick={handleScheduleWorkshop}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors whitespace-nowrap"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Schedule Workshop</span>
            </button>
          ) : (
            <button
              id="btn-confirm-apply-offer"
              type="button"
              onClick={handleConfirmOffer}
              disabled={!financeApprovalChecked}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-bold rounded-lg shadow-xs transition-colors whitespace-nowrap ${
                financeApprovalChecked
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : 'bg-slate-300 cursor-not-allowed'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Apply Retention Offer</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
