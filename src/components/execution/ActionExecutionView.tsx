import React, { useState, useEffect, useMemo } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { ActionType, Customer } from '../../types/retention';
import {
  Send,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Clock,
  GraduationCap,
  UploadCloud,
  UserPlus,
} from 'lucide-react';

function getFutureDateIso(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
}

function buildLocalDraft(
  c: Customer,
  tone: 'empathetic' | 'concise' | 'roi',
  currency: string,
  isExecCall: boolean
) {
  const reason = c.primaryRiskReasons[0] || 'recent changes in workspace activity';
  if (isExecCall) {
    return {
      subject: `Executive alignment sync: ${c.company}`,
      body: `Hi ${c.name},\n\nAs an executive sponsor for ${c.company}, I reviewed your account health and noticed ${reason.toLowerCase()}. I'd appreciate 20 minutes this week with you and our leadership team to align on your roadmap priorities and clear any blockers.\n\nWould Thursday or Friday work for a brief call?\n\nBest regards,\nExecutive Sponsor Team`,
    };
  }
  if (tone === 'concise') {
    return {
      subject: `Quick check-in: ${c.company}`,
      body: `Hi ${c.name},\n\nI noticed ${reason.toLowerCase()} on your ${c.company} account. Do you have 15 minutes this week for a quick check-in so we can help your team get back on track?\n\nBest regards,\nCustomer Success Team`,
    };
  }
  if (tone === 'roi') {
    return {
      subject: `Maximizing value from your ${c.subscription.planName} plan`,
      body: `Hi ${c.name},\n\nWe want to make sure ${c.company} is seeing strong value from your ${currency}${c.customerValue.toLocaleString()} annual subscription. I noticed ${reason.toLowerCase()} and would love to run a brief workflow review to help your team get the most out of your seats.\n\nWould a 15-minute call this week work?\n\nBest regards,\nCustomer Success Team`,
    };
  }
  return {
    subject: `Supporting ${c.company}'s outcomes`,
    body: `Hi ${c.name},\n\nI was reviewing your account and noticed recent friction around ${reason.toLowerCase()}.\n\nI would love to schedule a focused 15-minute session this week to resolve any blockers and support your team.\n\nBest regards,\nCustomer Success Team`,
  };
}

export const ActionExecutionView: React.FC = () => {
  const {
    customers,
    selectedCustomer,
    setSelectedCustomerId,
    executionModal,
    executeRetentionAction,
    updateActionOutcome,
    showToast,
    viewCustomer360,
    openOnboarding,
    openAddCustomer,
    orgSettings,
    currentUser,
    currentOrganization,
  } = useRetention();

  const currency = orgSettings.currency || '$';
  const c = selectedCustomer || customers[0];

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

  const selectorCustomers = useMemo(() => {
    const top = [...customers]
      .sort((a, b) => b.churnProbability - a.churnProbability)
      .slice(0, 100);
    if (c && !top.some((item) => item.id === c.id)) {
      top.unshift(c);
    }
    return top;
  }, [customers, c?.id]);

  const [selectedType, setSelectedType] = useState<ActionType>(
    executionModal.initialActionType || c?.recommendedAction.type || 'personal-outreach'
  );

  // Outreach & Call state
  const [outreachChannel, setOutreachChannel] = useState<'personal-outreach' | 'executive-sponsor-call'>(
    c?.recommendedAction.type === 'executive-sponsor-call' ? 'executive-sponsor-call' : 'personal-outreach'
  );
  const [emailTone, setEmailTone] = useState<'empathetic' | 'concise' | 'roi'>('empathetic');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [aiFollowUpHint, setAiFollowUpHint] = useState('');
  const [aiOfferHint, setAiOfferHint] = useState('');
  const [isGeneratingEmail, setIsGeneratingEmail] = useState(false);
  const [aiError, setAiError] = useState('');

  // Support Escalation state
  const [taskAssignee, setTaskAssignee] = useState(() => assigneeOptions[0] || 'Customer Success Lead');
  const [taskPriority, setTaskPriority] = useState<'urgent' | 'high' | 'medium'>('urgent');
  const [taskDueDate, setTaskDueDate] = useState(() => getFutureDateIso(3));
  const [taskNotes, setTaskNotes] = useState(
    c ? `Reach out directly to ${c.name} regarding recent risk signals and schedule a workflow review.` : ''
  );

  // Retention Offer state
  const [offerType, setOfferType] = useState<'Renewal Discount' | 'Extended Payment Terms' | 'Complimentary Seat Buffer'>(
    'Renewal Discount'
  );
  const [offerDiscountPercent, setOfferDiscountPercent] = useState<number>(15);
  const [offerAddon, setOfferAddon] = useState('Dedicated Onboarding Review');
  const [offerOutcome, setOfferOutcome] = useState<'saved' | 'pending'>('saved');
  const [financeApprovalChecked, setFinanceApprovalChecked] = useState(false);

  // Onboarding Workshop state
  const [workshopFocus, setWorkshopFocus] = useState('Core Workflow Enablement');
  const [workshopDate, setWorkshopDate] = useState(() => getFutureDateIso(5));
  const [workshopHost, setWorkshopHost] = useState(() => assigneeOptions[0] || 'Customer Success Lead');
  const [workshopNotes, setWorkshopNotes] = useState(
    c ? `Invite ${c.company} champions to a 45-minute live enablement session covering underused modules.` : ''
  );

  useEffect(() => {
    if (!c) return;
    setTaskNotes(
      `Reach out directly to ${c.name} (${c.company}) regarding ${c.primaryRiskReasons[0] || 'account health'} and schedule a 30-minute review.`
    );
    setWorkshopNotes(
      `Invite ${c.company} champions (${c.usage.licenseUtilizationPercent}% seat utilization) to a 45-minute enablement workshop.`
    );
    if (selectedType === 'executive-sponsor-call') {
      setOutreachChannel('executive-sponsor-call');
    } else if (selectedType === 'personal-outreach') {
      setOutreachChannel('personal-outreach');
    }
  }, [c?.id, selectedType]);

  // Populate clean local editable template immediately without auto-calling Gemini
  useEffect(() => {
    if (!c) return;
    const draft = buildLocalDraft(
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
  }, [c?.id, emailTone, currency, outreachChannel]);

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

  const handleSendOutreach = () => {
    const isExec = outreachChannel === 'executive-sponsor-call';
    executeRetentionAction(c.id, {
      actionType: outreachChannel,
      title: isExec
        ? `Executive Sponsor Sync: "${emailSubject}"`
        : `Outreach Email Sent: "${emailSubject}"`,
      notes: isExec
        ? `Dispatched executive sponsor invitation to ${c.contactEmail} (${emailTone} tone).`
        : `Sent personalized outreach to ${c.contactEmail} (${emailTone} tone).`,
      outcome: 'in-progress',
      revenueSaved: Math.round(c.customerValue * 0.7),
    });
  };

  const handleCreateTask = () => {
    const openTicketsCount = c.supportTickets.filter((t) => t.status !== 'resolved').length;
    executeRetentionAction(c.id, {
      actionType: 'support-intervention',
      title: `Support Escalation: ${c.company} (${openTicketsCount} open tickets)`,
      notes: `Assigned to ${taskAssignee} · Priority: ${taskPriority} · Due: ${taskDueDate}. ${taskNotes}`,
      outcome: 'in-progress',
      revenueSaved: Math.round(c.customerValue * 0.65),
    });
  };

  const handleConfirmOffer = () => {
    if (!financeApprovalChecked) {
      showToast('Confirmation Required', 'Please confirm the retention offer before applying.', 'warning');
      return;
    }
    executeRetentionAction(c.id, {
      actionType: 'retention-offer',
      title: `${offerType}: ${offerDiscountPercent}% Concession`,
      notes: `Applied ${offerType} (${offerDiscountPercent}% discount) + ${offerAddon}.`,
      outcome: offerOutcome,
      revenueSaved:
        offerOutcome === 'saved'
          ? Math.round(c.customerValue * (1 - offerDiscountPercent / 100))
          : Math.round(c.customerValue * 0.5),
    });
  };

  const handleScheduleWorkshop = () => {
    executeRetentionAction(c.id, {
      actionType: 'onboarding-workshop',
      title: `Onboarding Workshop: ${workshopFocus}`,
      notes: `Scheduled for ${workshopDate} hosted by ${workshopHost}. ${workshopNotes}`,
      outcome: 'in-progress',
      revenueSaved: Math.round(c.customerValue * 0.6),
    });
  };

  const recentExecutions = useMemo(() => {
    const collected: Array<
      (typeof customers)[number]['pastActions'][number] & {
        customerId: string;
        customerName: string;
        company: string;
      }
    > = [];
    for (const cust of customers) {
      if (cust.pastActions.length === 0) continue;
      for (const act of cust.pastActions) {
        collected.push({
          ...act,
          customerId: cust.id,
          customerName: cust.name,
          company: cust.company,
        });
        if (collected.length >= 8) return collected;
      }
    }
    return collected;
  }, [customers]);

  const isOutreachMode =
    selectedType === 'personal-outreach' || selectedType === 'executive-sponsor-call';

  if (!c) {
    return (
      <div className="max-w-3xl mx-auto py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <h1 className="text-lg font-bold text-slate-900">No Customer Dataset Loaded</h1>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Import a customer CSV file or add customer accounts manually to execute retention outreach, support escalations, offers, or workshops.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={openOnboarding}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Import Customer CSV</span>
            </button>
            <button
              type="button"
              onClick={openAddCustomer}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5 text-blue-600" />
              <span>Add Customer Manually</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Retention Action Execution
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Execute personalized outreach, escalate support tickets, apply renewal offers, or schedule enablement workshops.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            id="exec-customer-select"
            value={c.id}
            onChange={(e) => {
              const next = customers.find((cust) => cust.id === e.target.value);
              setSelectedCustomerId(e.target.value);
              if (next) setSelectedType(next.recommendedAction.type);
            }}
            className="text-xs font-semibold bg-white border border-slate-200 rounded-lg py-2 px-3 text-slate-800"
          >
            {selectorCustomers.map((cust) => (
              <option key={cust.id} value={cust.id}>
                {cust.name} ({cust.company}) · {cust.churnProbability}% Risk
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Execution Workbench */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-900 text-sm">{c.name}</span>
                <span>·</span>
                <span>{c.company}</span>
                <span>·</span>
                <span className="font-mono tabular-nums text-rose-700 font-semibold">
                  {c.churnProbability}% churn risk
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Recommended: <strong className="text-slate-800">{c.recommendedAction.title}</strong> · {currency}
                <span className="tabular-nums">{c.customerValue.toLocaleString()}</span> ARR
              </p>
            </div>
            <button
              type="button"
              onClick={() => viewCustomer360(c.id)}
              className="text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap shrink-0"
            >
              Open Customer 360 →
            </button>
          </div>

          {/* 4 Playbook Mode Tabs */}
          <div className="px-5 py-3 border-b border-slate-200 flex items-center gap-2 overflow-x-auto bg-white">
            {[
              { id: 'personal-outreach' as ActionType, label: 'Outreach & Exec Call' },
              { id: 'support-intervention' as ActionType, label: 'Support Escalation' },
              { id: 'retention-offer' as ActionType, label: 'Retention Offer' },
              { id: 'onboarding-workshop' as ActionType, label: 'Onboarding Workshop' },
            ].map((mode) => {
              const active =
                selectedType === mode.id ||
                (selectedType === 'executive-sponsor-call' && mode.id === 'personal-outreach');
              return (
                <button
                  key={mode.id}
                  id={`exec-mode-${mode.id}`}
                  type="button"
                  onClick={() => setSelectedType(mode.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            {isOutreachMode && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <select
                      value={outreachChannel}
                      onChange={(e) => {
                        const val = e.target.value as 'personal-outreach' | 'executive-sponsor-call';
                        setOutreachChannel(val);
                        setSelectedType(val);
                      }}
                      className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 font-semibold text-slate-800"
                    >
                      <option value="personal-outreach">1-on-1 CSM Email</option>
                      <option value="executive-sponsor-call">Executive Sponsor Call</option>
                    </select>

                    <span className="text-slate-400">·</span>

                    <div className="flex items-center gap-1">
                      {(['empathetic', 'concise', 'roi'] as const).map((tone) => (
                        <button
                          key={tone}
                          type="button"
                          onClick={() => setEmailTone(tone)}
                          className={`px-2.5 py-1 rounded-md capitalize font-medium ${
                            emailTone === tone
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {tone}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    id="btn-ai-generate-email"
                    type="button"
                    disabled={isGeneratingEmail}
                    onClick={handleGenerateWithAi}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 disabled:opacity-60 text-blue-700 text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
                  >
                    {isGeneratingEmail ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{isGeneratingEmail ? 'Drafting with AI...' : 'Enhance Draft with AI'}</span>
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
                        <strong>AI Suggested Follow-up:</strong> {aiFollowUpHint}
                      </p>
                    )}
                    {aiOfferHint && (
                      <p>
                        <strong>AI Recommended Incentive:</strong> {aiOfferHint}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600">
                    To: <strong className="text-slate-900">{c.name}</strong> &lt;{c.contactEmail}&gt;
                  </div>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="w-full text-sm font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                  <textarea
                    rows={8}
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-300 rounded-lg leading-relaxed focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                  <div className="flex justify-end pt-1">
                    <button
                      id="btn-exec-send-email"
                      type="button"
                      onClick={handleSendOutreach}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {outreachChannel === 'executive-sponsor-call'
                          ? 'Log & Send Exec Invite'
                          : 'Approve & Send Email'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {selectedType === 'support-intervention' && (
              <div className="space-y-4">
                {c.supportTickets.length > 0 && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">
                      Linked Support Tickets ({c.supportTickets.length})
                    </p>
                    {c.supportTickets.map((t) => (
                      <div key={t.id} className="text-xs flex items-center justify-between gap-2 text-slate-700">
                        <span className="truncate">
                          <strong className="font-mono">{t.id}</strong> · {t.title}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold uppercase shrink-0">
                          {t.severity}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Assignee</label>
                    <select
                      value={taskAssignee}
                      onChange={(e) => setTaskAssignee(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      {assigneeOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as 'urgent' | 'high' | 'medium')}
                      className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="urgent">Urgent</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
                    <input
                      type="date"
                      value={taskDueDate}
                      onChange={(e) => setTaskDueDate(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Execution Notes</label>
                  <textarea
                    rows={4}
                    value={taskNotes}
                    onChange={(e) => setTaskNotes(e.target.value)}
                    className="w-full text-xs p-3 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white outline-hidden"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    id="btn-exec-create-task"
                    type="button"
                    onClick={handleCreateTask}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Assign &amp; Log Escalation</span>
                  </button>
                </div>
              </div>
            )}

            {selectedType === 'retention-offer' && (
              <div className="space-y-4">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Applying a discount reduces net renewal revenue. Confirm terms before saving.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Offer Structure</label>
                    <select
                      value={offerType}
                      onChange={(e) =>
                        setOfferType(
                          e.target.value as
                            | 'Renewal Discount'
                            | 'Extended Payment Terms'
                            | 'Complimentary Seat Buffer'
                        )
                      }
                      className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Renewal Discount">Renewal Discount</option>
                      <option value="Extended Payment Terms">Extended Payment Terms</option>
                      <option value="Complimentary Seat Buffer">Complimentary Seat Buffer</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Outcome</label>
                    <select
                      value={offerOutcome}
                      onChange={(e) => setOfferOutcome(e.target.value as 'saved' | 'pending')}
                      className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="saved">Accepted · Mark Account Saved</option>
                      <option value="pending">Proposed · Pending Approval</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Renewal Concession</span>
                    <span className="font-mono tabular-nums text-slate-900">{offerDiscountPercent}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={30}
                    step={5}
                    value={offerDiscountPercent}
                    onChange={(e) => setOfferDiscountPercent(Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    Preserves {currency}
                    {((c.customerValue * (100 - offerDiscountPercent)) / 100).toLocaleString()} net ARR
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Value Add-on</label>
                  <input
                    type="text"
                    value={offerAddon}
                    onChange={(e) => setOfferAddon(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <label className="flex items-start gap-2 cursor-pointer text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={financeApprovalChecked}
                    onChange={(e) => setFinanceApprovalChecked(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-blue-600"
                  />
                  <span>Confirm and apply this retention offer for {c.company}.</span>
                </label>

                <div className="flex justify-end">
                  <button
                    id="btn-exec-apply-offer"
                    type="button"
                    onClick={handleConfirmOffer}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Apply Retention Offer</span>
                  </button>
                </div>
              </div>
            )}

            {selectedType === 'onboarding-workshop' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Workshop Focus</label>
                    <select
                      value={workshopFocus}
                      onChange={(e) => setWorkshopFocus(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Core Workflow Enablement">Core Workflow Enablement</option>
                      <option value="Admin & Integration Setup">Admin &amp; Integration Setup</option>
                      <option value="Team Adoption Refresher">Team Adoption Refresher</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Facilitator</label>
                    <select
                      value={workshopHost}
                      onChange={(e) => setWorkshopHost(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      {assigneeOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Session Date</label>
                    <input
                      type="date"
                      value={workshopDate}
                      onChange={(e) => setWorkshopDate(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Workshop Agenda</label>
                  <textarea
                    rows={4}
                    value={workshopNotes}
                    onChange={(e) => setWorkshopNotes(e.target.value)}
                    className="w-full text-xs p-3 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white outline-hidden"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    id="btn-exec-schedule-workshop"
                    type="button"
                    onClick={handleScheduleWorkshop}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Schedule Workshop</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Recent Actions */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              <h2 className="text-sm font-bold text-slate-900">Recent Actions</h2>
            </div>
            <span className="text-xs text-slate-500 tabular-nums">{recentExecutions.length} logged</span>
          </div>

          {recentExecutions.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Execute an action on the left to record it and update customer churn probability.
            </p>
          ) : (
            <div className="space-y-3">
              {recentExecutions.map((item) => (
                <div key={item.id} className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <button
                      type="button"
                      onClick={() => viewCustomer360(item.customerId)}
                      className="font-semibold text-slate-900 hover:text-blue-600 text-left truncate"
                    >
                      {item.company}
                    </button>
                    <span
                      className={`text-[11px] font-semibold capitalize shrink-0 ${
                        item.outcome === 'saved' ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {item.outcome}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">{item.title}</p>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <p className="text-[11px] text-slate-400">
                      {item.executedBy} · {item.date}
                    </p>
                    {item.outcome !== 'saved' && (
                      <button
                        type="button"
                        onClick={() => updateActionOutcome(item.customerId, item.id, 'saved')}
                        className="text-[11px] font-semibold text-emerald-700 hover:underline whitespace-nowrap"
                      >
                        Mark Saved
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
