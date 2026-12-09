import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  FileText,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  ShieldOff,
  Star,
  TrendingUp,
} from 'lucide-react';
import {
  ComplaintRecord,
  ConsentRecord,
  CreditObligation,
  CustomerProfile,
  EngagementFeedbackSection,
  EngagementLog,
  FeedbackRecord,
  GreetingTemplate,
} from '../types/customers';
import { formatDateTime, formatRupeesFromPaise } from '../utils/formatters';
import { CustomerAvatar } from './CustomerAvatar';

interface EngagementFeedbackViewProps {
  section: EngagementFeedbackSection;
  onChangeSection: (section: EngagementFeedbackSection) => void;
  customers: CustomerProfile[];
  templates: GreetingTemplate[];
  consents: ConsentRecord[];
  engagements: EngagementLog[];
  feedbacks: FeedbackRecord[];
  complaints: ComplaintRecord[];
  obligations: CreditObligation[];
  pointsByParty: Record<string, number>;
  onOpenRecordConsent: () => void;
  onOpenAddTemplate: () => void;
  onOpenLogEngagement: () => void;
  onShareTemplateWhatsapp: (template: GreetingTemplate, targetPartyUid: string) => void;
  onOpenRecordFeedback: () => void;
  onOpenLogComplaint: () => void;
  onOpenResolveComplaint: (complaint: ComplaintRecord) => void;
  onInspectCustomer: (partyUid: string) => void;
}

interface RetentionBrief {
  executiveSummary: string;
  priorityActions: string[];
  riskWatch: string[];
}

export function EngagementFeedbackView({
  section,
  onChangeSection,
  customers,
  templates,
  consents,
  engagements,
  feedbacks,
  complaints,
  obligations,
  pointsByParty,
  onOpenRecordConsent,
  onOpenAddTemplate,
  onOpenLogEngagement,
  onShareTemplateWhatsapp,
  onOpenRecordFeedback,
  onOpenLogComplaint,
  onOpenResolveComplaint,
  onInspectCustomer,
}: EngagementFeedbackViewProps) {
  const activeCustomers = useMemo(
    () => customers.filter((c) => !c.mergedIntoUid),
    [customers],
  );
  const activeBillable = useMemo(
    () => activeCustomers.filter((c) => c.isActive),
    [activeCustomers],
  );

  // Feedback & Complaints filters
  const [complaintFilter, setComplaintFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');
  const [ratingFilter, setRatingFilter] = useState<number>(0);

  // Engagement filters
  const [selectedRecipientUid, setSelectedRecipientUid] = useState<string>(
    activeBillable[0]?.partyUid || '',
  );
  const [logFilter, setLogFilter] = useState<'ALL' | 'CONSENT' | 'OUTREACH'>('ALL');

  // Optional Retention Brief
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [brief, setBrief] = useState<RetentionBrief | null>(null);

  const partyName = (uid: string) =>
    customers.find((c) => c.partyUid === uid)?.name || 'Customer';

  const avgRating =
    feedbacks.length > 0
      ? feedbacks.reduce((s, f) => s + f.score, 0) / feedbacks.length
      : 0;
  const billedCount = activeCustomers.filter((c) => c.visitCount > 0).length;
  const repeatCount = activeCustomers.filter((c) => c.visitCount >= 2).length;
  const repeatRatePct = billedCount > 0 ? Math.round((repeatCount / billedCount) * 100) : 0;
  const openComplaintsCount = complaints.filter((c) => c.state === 'OPEN').length;

  const latestConsentByParty = useMemo(() => {
    const map = new Map<string, ConsentRecord>();
    for (const c of consents) {
      const prev = map.get(c.partyUid);
      if (!prev || c.eventMs > prev.eventMs) map.set(c.partyUid, c);
    }
    return map;
  }, [consents]);

  const grantedCount = Array.from(latestConsentByParty.values()).filter(
    (c) => c.state === 'GRANTED',
  ).length;
  const revokedCount = Array.from(latestConsentByParty.values()).filter(
    (c) => c.state === 'REVOKED',
  ).length;

  const topVisitors = useMemo(
    () => [...activeCustomers].sort((a, b) => b.visitCount - a.visitCount).slice(0, 6),
    [activeCustomers],
  );

  const filteredComplaints = useMemo(
    () =>
      complaintFilter === 'ALL'
        ? complaints
        : complaints.filter((c) => c.state === complaintFilter),
    [complaints, complaintFilter],
  );

  const filteredFeedbacks = useMemo(
    () =>
      ratingFilter === 0
        ? feedbacks
        : ratingFilter === 3
          ? feedbacks.filter((f) => f.score <= 3)
          : feedbacks.filter((f) => f.score === ratingFilter),
    [feedbacks, ratingFilter],
  );

  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: feedbacks.filter((f) => f.score === star).length,
  }));

  const combinedLogs = useMemo(() => {
    const items: {
      id: string;
      type: 'CONSENT' | 'OUTREACH';
      partyUid: string;
      channel: string;
      state: string;
      body: string;
      ms: number;
      actor: string;
    }[] = [];

    if (logFilter === 'ALL' || logFilter === 'CONSENT') {
      for (const c of consents) {
        items.push({
          id: c.recordUid,
          type: 'CONSENT',
          partyUid: c.partyUid,
          channel: c.channel,
          state: c.state,
          body: c.note,
          ms: c.eventMs,
          actor: c.actorName,
        });
      }
    }
    if (logFilter === 'ALL' || logFilter === 'OUTREACH') {
      for (const e of engagements) {
        items.push({
          id: e.recordUid,
          type: 'OUTREACH',
          partyUid: e.partyUid,
          channel: e.channel,
          state: 'LOGGED',
          body: e.summary,
          ms: e.eventMs,
          actor: e.actorName,
        });
      }
    }
    return items.sort((a, b) => b.ms - a.ms);
  }, [consents, engagements, logFilter]);

  const recipientUid =
    activeBillable.find((c) => c.partyUid === selectedRecipientUid)?.partyUid ||
    activeBillable[0]?.partyUid ||
    '';
  const recipientConsent = recipientUid ? latestConsentByParty.get(recipientUid) : undefined;

  async function runRetentionAnalysis() {
    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const payload = {
        branchSummary: {
          totalCustomers: activeCustomers.length,
          repeatRatePct,
          averageRating: Number(avgRating.toFixed(2)),
          openComplaints: openComplaintsCount,
          consentGranted: grantedCount,
          totalReceivableRupees: Math.round(
            obligations.reduce((s, o) => s + o.outstandingPaise, 0) / 100,
          ),
        },
        openComplaints: complaints
          .filter((c) => c.state === 'OPEN')
          .map((c) => ({
            customer: partyName(c.partyUid),
            severity: c.severity,
            subject: c.subject,
            details: c.details,
          })),
        recentFeedback: feedbacks.slice(0, 6).map((f) => ({
          customer: partyName(f.partyUid),
          score: f.score,
          note: f.note,
        })),
        topVisitors: topVisitors.slice(0, 5).map((c) => ({
          name: c.name,
          visits: c.visitCount,
          points: pointsByParty[c.partyUid] || 0,
        })),
      };
      const res = await fetch('/api/customers/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not generate retention brief.');
      setBrief(json as RetentionBrief);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Unable to reach analytics service.');
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      {/* Unified Relationship Health & Quick Command Bar */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-5 text-xs">
          <div>
            <div className="text-slate-500 dark:text-slate-400">Avg Rating</div>
            <div className="text-lg font-display font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              {avgRating === 0 ? '—' : `${avgRating.toFixed(1)} ★`}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <div className="text-slate-500 dark:text-slate-400">Repeat Rate</div>
            <div className="text-lg font-display font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {repeatRatePct}%
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <div className="text-slate-500 dark:text-slate-400">Open Complaints</div>
            <div
              className={`text-lg font-display font-bold tabular-nums ${
                openComplaintsCount > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {openComplaintsCount}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <div className="text-slate-500 dark:text-slate-400">Consent Granted</div>
            <div className="text-lg font-display font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {grantedCount}
              <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400 ml-1">
                / {revokedCount} opt-out
              </span>
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 hidden md:block" />
          <div className="hidden md:block">
            <div className="text-slate-500 dark:text-slate-400">Templates</div>
            <div className="text-lg font-display font-bold text-blue-700 dark:text-blue-400 tabular-nums">
              {templates.length}
            </div>
          </div>
        </div>

        {/* Context-Aware Action Cluster */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={runRetentionAnalysis}
            disabled={analyzing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {analyzing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Brain className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            )}
            Retention Brief
          </button>
          {section === 'feedback' ? (
            <>
              <button
                type="button"
                onClick={onOpenLogComplaint}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Log Complaint
              </button>
              <button
                type="button"
                onClick={onOpenRecordFeedback}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Star className="w-3.5 h-3.5" />
                Record Feedback
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenLogEngagement}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Log Outreach
              </button>
              <button
                type="button"
                onClick={onOpenAddTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Template
              </button>
              <button
                type="button"
                onClick={onOpenRecordConsent}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Record Consent
              </button>
            </>
          )}
        </div>
      </div>

      {/* Optional Retention Brief Output */}
      {(analysisError || brief) && (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
              Branch Retention Brief
            </h2>
            <button
              type="button"
              onClick={() => {
                setBrief(null);
                setAnalysisError(null);
              }}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Dismiss
            </button>
          </div>
          {analysisError ? (
            <p className="text-xs text-red-600 dark:text-red-400">{analysisError}</p>
          ) : (
            brief && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
                <div>
                  <div className="font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Summary
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {brief.executiveSummary}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Recommended Branch Actions
                  </div>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {brief.priorityActions.map((act, i) => (
                      <li key={i}>{act}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Churn &amp; Service Risks
                  </div>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {brief.riskWatch.map((risk, i) => (
                      <li key={i}>{risk}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* Inner Desktop Section Switcher */}
      <div className="inline-flex items-center gap-1 p-1 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl">
        <button
          type="button"
          onClick={() => onChangeSection('feedback')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            section === 'feedback'
              ? 'bg-blue-700 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Star className="w-3.5 h-3.5" />
          Complaints, Feedback &amp; Visits ({openComplaintsCount} open)
        </button>
        <button
          type="button"
          onClick={() => onChangeSection('engagement')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            section === 'engagement'
              ? 'bg-blue-700 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Templates, WhatsApp &amp; Consent ({templates.length})
        </button>
      </div>

      {/* SECTION A: COMPLAINTS, FEEDBACK & VISIT FREQUENCY */}
      {section === 'feedback' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-7 space-y-5">
            {/* Customer Complaints Desk */}
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                  Customer Complaints ({filteredComplaints.length})
                </h2>

                <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/70 dark:border-slate-800">
                  {(['ALL', 'OPEN', 'RESOLVED'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setComplaintFilter(st)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                        complaintFilter === st
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>

              {filteredComplaints.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No complaints match this status filter.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredComplaints.map((cmp) => (
                    <div key={cmp.recordUid} className="p-5 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {cmp.subject}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onInspectCustomer(cmp.partyUid)}
                              className="font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400"
                            >
                              {partyName(cmp.partyUid)}
                            </button>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                cmp.severity === 'HIGH'
                                  ? 'text-red-600 dark:text-red-400 font-semibold'
                                  : cmp.severity === 'MEDIUM'
                                    ? 'text-amber-700 dark:text-amber-400 font-medium'
                                    : 'text-slate-600 dark:text-slate-400'
                              }
                            >
                              {cmp.severity}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatDateTime(cmp.eventMs)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-[11px] font-semibold ${
                              cmp.state === 'OPEN'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {cmp.state}
                          </span>
                          {cmp.state === 'OPEN' && (
                            <button
                              type="button"
                              onClick={() => onOpenResolveComplaint(cmp)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              Resolve
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {cmp.details}
                      </p>

                      {cmp.resolution && (
                        <div className="text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/60 rounded-lg px-3 py-2">
                          <span className="font-semibold">Resolution:</span> {cmp.resolution}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Customer Feedback Stream */}
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                  Customer Feedback ({filteredFeedbacks.length})
                </h2>

                <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/70 dark:border-slate-800">
                  {[
                    { val: 0, label: 'All' },
                    { val: 5, label: '5 ★' },
                    { val: 4, label: '4 ★' },
                    { val: 3, label: '≤ 3 ★' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setRatingFilter(opt.val)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                        ratingFilter === opt.val
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredFeedbacks.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No customer feedback matches this rating filter.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredFeedbacks.map((fb) => (
                    <div key={fb.recordUid} className="px-5 py-4">
                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onInspectCustomer(fb.partyUid)}
                          className="text-xs font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400"
                        >
                          {partyName(fb.partyUid)}
                        </button>
                        <div className="flex items-center gap-2 text-xs tabular-nums">
                          <span className="font-semibold text-amber-700 dark:text-amber-400">
                            {fb.score} / 5 ★
                          </span>
                          <span className="text-slate-400 dark:text-slate-500">·</span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatDateTime(fb.eventMs)}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {fb.note}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="xl:col-span-5 space-y-5">
            {/* Top Frequent Visitors Leaderboard */}
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                    Top Frequent Visitors
                  </h2>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Posted counter bills
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {topVisitors.map((c, idx) => (
                  <div
                    key={c.partyUid}
                    onClick={() => onInspectCustomer(c.partyUid)}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-4 text-[11px] font-mono font-semibold text-slate-400 tabular-nums">
                        0{idx + 1}
                      </span>
                      <CustomerAvatar name={c.name} avatarUrl={c.avatarUrl} size="xs" />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                          {c.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatRupeesFromPaise(c.lifetimeSpendPaise)} ·{' '}
                          {pointsByParty[c.partyUid] || 0} pts
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums shrink-0">
                      {c.visitCount} visits
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Star Rating Distribution */}
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100 mb-3.5">
                Rating Distribution
              </h2>
              <div className="space-y-2.5 text-xs">
                {ratingCounts.map((row) => {
                  const pct =
                    feedbacks.length > 0 ? Math.round((row.count / feedbacks.length) * 100) : 0;
                  return (
                    <div key={row.star} className="flex items-center gap-3">
                      <span className="w-10 font-mono text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                        {row.star} ★
                      </span>
                      <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500 dark:bg-amber-400 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-14 text-right font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION B: TEMPLATES, WHATSAPP SHARING & CONSENT AUDIT */}
      {section === 'engagement' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Greeting Templates */}
          <div className="xl:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                  Greeting Templates ({templates.length})
                </h2>
                <button
                  type="button"
                  onClick={onOpenAddTemplate}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                >
                  + New Template
                </button>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="wa-recipient-unified"
                  className="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
                >
                  Target Customer for Quick WhatsApp Share
                </label>
                <select
                  id="wa-recipient-unified"
                  value={recipientUid}
                  onChange={(e) => setSelectedRecipientUid(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                >
                  {activeBillable.map((c) => (
                    <option key={c.partyUid} value={c.partyUid}>
                      {c.name} ({c.phone})
                    </option>
                  ))}
                </select>
                {recipientConsent && (
                  <div
                    className={`text-[11px] ${
                      recipientConsent.state === 'GRANTED'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    Latest consent: {recipientConsent.state} ({recipientConsent.channel})
                  </div>
                )}
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {templates.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  <FileText className="w-7 h-7 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                  Create birthday, festival, or order-ready templates to share with customers.
                </div>
              ) : (
                templates.map((tpl) => (
                  <div key={tpl.recordUid} className="p-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                            {tpl.documentNo}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{tpl.category}</span>
                        </div>
                        <h3 className="text-xs font-display font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          {tpl.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        disabled={!recipientUid}
                        onClick={() => onShareTemplateWhatsapp(tpl, recipientUid)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 text-white transition-colors whitespace-nowrap shrink-0"
                      >
                        <Send className="w-3 h-3" />
                        Share WhatsApp
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 rounded-lg p-3">
                      {tpl.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Consent & Outreach Audit Log */}
          <div className="xl:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                Consent &amp; Outreach Audit Log ({combinedLogs.length})
              </h2>

              <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/70 dark:border-slate-800">
                {(
                  [
                    { id: 'ALL', label: 'All Logs' },
                    { id: 'CONSENT', label: `Consent (${consents.length})` },
                    { id: 'OUTREACH', label: `Shares & Notes (${engagements.length})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLogFilter(t.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      logFilter === t.id
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pl-5 pr-3">Customer &amp; Channel</th>
                    <th className="py-2.5 px-3">Details</th>
                    <th className="py-2.5 px-3">State</th>
                    <th className="py-2.5 pl-3 pr-5 text-right">Recorded</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  {combinedLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-10 text-center text-slate-500 dark:text-slate-400"
                      >
                        No consent or outreach logs recorded yet.
                      </td>
                    </tr>
                  ) : (
                    combinedLogs.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 pl-5 pr-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onInspectCustomer(item.partyUid)}
                            className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 block text-left"
                          >
                            {partyName(item.partyUid)}
                          </button>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                            {item.type === 'CONSENT' ? (
                              item.state === 'GRANTED' ? (
                                <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <ShieldOff className="w-3 h-3 text-red-600 dark:text-red-400" />
                              )
                            ) : (
                              <MessageSquare className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                            )}
                            <span>
                              {item.type === 'CONSENT' ? 'Consent' : 'Outreach'} · {item.channel}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300 max-w-[300px]">
                          <p className="line-clamp-2 leading-relaxed">{item.body}</p>
                          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                            By {item.actor}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-semibold ${
                              item.state === 'GRANTED'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : item.state === 'REVOKED'
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-blue-700 dark:text-blue-400'
                            }`}
                          >
                            {item.state}
                          </span>
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                          {formatDateTime(item.ms)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
