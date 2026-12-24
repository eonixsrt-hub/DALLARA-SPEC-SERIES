import { User } from 'firebase/auth';
import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  Clock,
  Mail,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ADMIN_EMAIL,
  APP_VERSION,
  BugCategory,
  BugReport,
  BugSeverity,
  BugStatus,
} from '../types/league';
import { PageBanner } from './PageBanner';

interface BugReportPageProps {
  user: User | null;
  isAdmin: boolean;
  defaultReporterName: string;
  reports: BugReport[];
  loading: boolean;
  onSignIn: () => void;
  onSubmitReport: (data: {
    title: string;
    description: string;
    category: BugCategory;
    severity: BugSeverity;
    pageArea: string;
    reporterName: string;
  }) => Promise<void>;
  onUpdateStatus: (reportId: string, status: BugStatus) => Promise<void>;
  onDeleteReport: (reportId: string) => Promise<void>;
}

const BUG_CATEGORIES: BugCategory[] = [
  'UI / Layout',
  'Standings / Results',
  'Fantasy',
  'Settings / Language',
  'Account / Sign In',
  'Performance / Offline',
  'Other',
];

const PAGE_AREAS = [
  'Home',
  'News',
  'Standings',
  'Calendar & Race Results',
  'Drivers',
  'Teams',
  'Fantasy (DSS1)',
  'DSS2 (Tier 2)',
  'Store',
  'Sponsors',
  'Membership',
  'Regulations',
  'Settings & Language',
  'App Icon / PWA',
  'Other',
];

const STATUS_META: Record<
  BugStatus,
  { label: string; badgeClass: string; Icon: typeof Clock }
> = {
  open: {
    label: 'Open',
    badgeClass: 'border-[#FF6B00]/50 bg-[#FF6B00]/12 text-[#FF6B00]',
    Icon: AlertTriangle,
  },
  investigating: {
    label: 'Investigating',
    badgeClass: 'border-amber-400/50 bg-amber-400/12 text-amber-300',
    Icon: Clock,
  },
  resolved: {
    label: 'Resolved',
    badgeClass: 'border-[#34A853]/50 bg-[#34A853]/12 text-[#34A853]',
    Icon: CheckCircle2,
  },
};

const SEVERITY_META: Record<BugSeverity, { label: string; textClass: string }> = {
  low: { label: 'Low', textClass: 'text-[#9AA3B2]' },
  medium: { label: 'Medium', textClass: 'text-amber-300' },
  high: { label: 'High', textClass: 'text-[#FF6B00]' },
};

function getTimestampMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts) {
    const fn = (ts as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn();
  }
  return 0;
}

function formatReportDate(ts: unknown): string {
  const ms = getTimestampMillis(ts);
  if (!ms) return 'Just now';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(ms));
  } catch {
    return 'Recently';
  }
}

export function BugReportPage({
  user,
  isAdmin,
  defaultReporterName,
  reports,
  loading,
  onSignIn,
  onSubmitReport,
  onUpdateStatus,
  onDeleteReport,
}: BugReportPageProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<BugCategory>('UI / Layout');
  const [severity, setSeverity] = useState<BugSeverity>('medium');
  const [pageArea, setPageArea] = useState<string>('Home');
  const [reporterName, setReporterName] = useState(
    defaultReporterName || user?.displayName?.slice(0, 40) || ''
  );

  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | BugStatus>('all');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const prefilledForUidRef = useRef<string | null>(null);
  const reporterEditedRef = useRef(false);

  useEffect(() => {
    const uid = user?.uid ?? null;
    if (prefilledForUidRef.current !== uid) {
      prefilledForUidRef.current = uid;
      reporterEditedRef.current = false;
      setReporterName(
        (defaultReporterName || user?.displayName || '').slice(0, 40)
      );
      return;
    }
    if (!reporterEditedRef.current && !reporterName.trim() && defaultReporterName) {
      setReporterName(defaultReporterName.slice(0, 40));
    }
  }, [user?.uid, user?.displayName, defaultReporterName, reporterName]);

  const sortedReports = useMemo(() => {
    const filtered =
      statusFilter === 'all'
        ? reports
        : reports.filter((r) => r.status === statusFilter);
    return [...filtered].sort(
      (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
    );
  }, [reports, statusFilter]);

  const counts = useMemo(() => {
    return {
      all: reports.length,
      open: reports.filter((r) => r.status === 'open').length,
      investigating: reports.filter((r) => r.status === 'investigating').length,
      resolved: reports.filter((r) => r.status === 'resolved').length,
    };
  }, [reports]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!user) {
      onSignIn();
      return;
    }
    if (!user.emailVerified) {
      setFeedback({
        type: 'error',
        text: 'Please verify your Google account email address before submitting a bug report.',
      });
      return;
    }

    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanReporter = reporterName.trim() || 'Anonymous Driver';

    if (cleanTitle.length < 4 || cleanTitle.length > 100) {
      setFeedback({
        type: 'error',
        text: 'Please enter a short summary between 4 and 100 characters.',
      });
      return;
    }
    if (cleanDesc.length < 10 || cleanDesc.length > 2000) {
      setFeedback({
        type: 'error',
        text: 'Please describe the issue using between 10 and 2,000 characters.',
      });
      return;
    }
    if (cleanReporter.length < 2 || cleanReporter.length > 40) {
      setFeedback({
        type: 'error',
        text: 'Your display handle must be between 2 and 40 characters.',
      });
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitReport({
        title: cleanTitle,
        description: cleanDesc,
        category,
        severity,
        pageArea,
        reporterName: cleanReporter,
      });
      setTitle('');
      setDescription('');
      setSeverity('medium');
      setFeedback({
        type: 'success',
        text: 'Bug report submitted. Thank you for helping improve Dallara Spec Series.',
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Could not submit your report. Please ensure you are signed in with a verified Google account and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (reportId: string, nextStatus: BugStatus) => {
    setBusyId(reportId);
    setFeedback(null);
    try {
      await onUpdateStatus(reportId, nextStatus);
    } catch {
      setFeedback({
        type: 'error',
        text: 'Unable to update report status right now.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (reportId: string) => {
    setBusyId(reportId);
    setFeedback(null);
    try {
      await onDeleteReport(reportId);
    } catch {
      setFeedback({
        type: 'error',
        text: 'Unable to delete report right now.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <PageBanner
        kicker={`${APP_VERSION} · Feedback & Diagnostics`}
        title="Bug Report Centre"
        subtitle="Spotted a layout glitch, scoring mistake, or broken button? Send it straight to Race Direction so we can fix it fast."
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Submission Form */}
          <section className="lg:col-span-5 border border-white/10 bg-[#12141A] rounded-md p-6 space-y-5">
            <div className="flex items-start gap-3 border-b border-white/10 pb-4">
              <Bug className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display-italic text-2xl uppercase text-[#F5F7FA] leading-none">
                  Report an Issue
                </h2>
                <p className="text-xs text-[#9AA3B2] mt-1">
                  Tagging {APP_VERSION} automatically. No email address is stored in public records.
                </p>
              </div>
            </div>

            {!user ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-md border border-[#FF6B00]/35 bg-[#FF6B00]/8 text-sm text-[#D1D7E0] leading-relaxed">
                  Sign in with Google to file a bug report and track its fix status here. Prefer not to sign in? You can also email Race Direction directly.
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-4 py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm transition-colors cursor-pointer"
                  >
                    Sign In with Google
                  </button>
                  <a
                    href={`mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent(
                      `Dallara Spec Series (${APP_VERSION}) Bug Report`
                    )}`}
                    className="px-4 py-2.5 border border-white/15 hover:border-[#FF6B00] text-[#F5F7FA] font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-2 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#FF6B00]" />
                    Email Report
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="bug-title"
                    className="block text-xs font-semibold text-[#D1D7E0] mb-1.5"
                  >
                    Short Summary *
                  </label>
                  <input
                    id="bug-title"
                    type="text"
                    required
                    minLength={4}
                    maxLength={100}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Standings points didn't refresh after save"
                    className="w-full px-3.5 py-2.5 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA] placeholder:text-[#6B7485] focus:outline-none focus:border-[#FF6B00]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="bug-category"
                      className="block text-xs font-semibold text-[#D1D7E0] mb-1.5"
                    >
                      Category
                    </label>
                    <select
                      id="bug-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as BugCategory)}
                      className="w-full px-3 py-2.5 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA] focus:outline-none focus:border-[#FF6B00]"
                    >
                      {BUG_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="bug-severity"
                      className="block text-xs font-semibold text-[#D1D7E0] mb-1.5"
                    >
                      Severity
                    </label>
                    <select
                      id="bug-severity"
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value as BugSeverity)}
                      className="w-full px-3 py-2.5 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA] focus:outline-none focus:border-[#FF6B00]"
                    >
                      <option value="low">Low — minor visual issue</option>
                      <option value="medium">Medium — affects a feature</option>
                      <option value="high">High — broken or blocking</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="bug-page"
                      className="block text-xs font-semibold text-[#D1D7E0] mb-1.5"
                    >
                      Page / Area
                    </label>
                    <select
                      id="bug-page"
                      value={pageArea}
                      onChange={(e) => setPageArea(e.target.value)}
                      className="w-full px-3 py-2.5 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA] focus:outline-none focus:border-[#FF6B00]"
                    >
                      {PAGE_AREAS.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="bug-reporter"
                      className="block text-xs font-semibold text-[#D1D7E0] mb-1.5"
                    >
                      Display Handle (Optional)
                    </label>
                    <input
                      id="bug-reporter"
                      type="text"
                      maxLength={40}
                      value={reporterName}
                      onChange={(e) => {
                        reporterEditedRef.current = true;
                        setReporterName(e.target.value);
                      }}
                      placeholder="Anonymous Driver"
                      className="w-full px-3.5 py-2.5 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA] placeholder:text-[#6B7485] focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="bug-description"
                    className="block text-xs font-semibold text-[#D1D7E0] mb-1.5"
                  >
                    What Happened? *
                  </label>
                  <textarea
                    id="bug-description"
                    required
                    minLength={10}
                    maxLength={2000}
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the steps to reproduce the issue, what you expected, and which device/browser you were using."
                    className="w-full px-3.5 py-2.5 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA] placeholder:text-[#6B7485] focus:outline-none focus:border-[#FF6B00] resize-y"
                  />
                  <p className="text-[11px] text-[#9AA3B2] mt-1 text-right font-mono-num">
                    {description.length.toLocaleString('en-GB')} / 2,000
                  </p>
                </div>

                {feedback && (
                  <p
                    role="status"
                    className={`text-xs px-3 py-2.5 rounded-md border ${
                      feedback.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                        : 'bg-[#FF6B00]/10 border-[#FF6B00]/35 text-orange-200'
                    }`}
                  >
                    {feedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-60 text-white font-display italic font-bold text-sm tracking-[0.06em] uppercase rounded-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Submitting…' : 'Submit Bug Report'}
                </button>
              </form>
            )}
          </section>

          {/* Submitted Reports List / Owner & Editor Triage Queue */}
          <section className="lg:col-span-7 border border-white/10 bg-[#12141A] rounded-md p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-start gap-2.5">
                {isAdmin ? (
                  <ShieldCheck className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
                )}
                <div>
                  <h2 className="font-display-italic text-2xl uppercase text-[#F5F7FA] leading-none">
                    {isAdmin ? 'Editor Triage Queue' : 'My Submitted Reports'}
                  </h2>
                  <p className="text-xs text-[#9AA3B2] mt-1">
                    {isAdmin
                      ? 'Review, update status, or remove submitted bug reports from across the app.'
                      : 'Track the status of bug reports submitted from your account.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B0D11] border border-white/10 rounded-sm">
                {(['all', 'open', 'investigating', 'resolved'] as const).map(
                  (key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStatusFilter(key)}
                      className={`px-2.5 py-1 text-[11px] font-semibold uppercase rounded-xs transition-colors cursor-pointer whitespace-nowrap ${
                        statusFilter === key
                          ? 'bg-[#FF6B00] text-white'
                          : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                      }`}
                    >
                      {key} ({counts[key]})
                    </button>
                  )
                )}
              </div>
            </div>

            {!user ? (
              <div className="py-10 text-center space-y-2">
                <p className="font-display-italic text-xl uppercase text-[#F5F7FA]">
                  Sign in to track your reports
                </p>
                <p className="text-xs text-[#9AA3B2] max-w-sm mx-auto">
                  Only you and league editors can view the reports filed from your account.
                </p>
              </div>
            ) : loading ? (
              <div className="py-10 text-center text-sm text-[#9AA3B2]">
                Loading reports…
              </div>
            ) : sortedReports.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="font-display-italic text-xl uppercase text-[#F5F7FA]">
                  {statusFilter === 'all'
                    ? 'No bug reports yet'
                    : `No ${statusFilter} reports`}
                </p>
                <p className="text-xs text-[#9AA3B2]">
                  {isAdmin
                    ? 'Submitted reports from drivers and managers will appear here.'
                    : 'Any issue you report using the form will appear here with live status updates.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {sortedReports.map((report) => {
                  const statusMeta = STATUS_META[report.status];
                  const sevMeta = SEVERITY_META[report.severity];
                  const StatusIcon = statusMeta.Icon;
                  const isBusy = busyId === report.id;

                  return (
                    <article
                      key={report.id}
                      className="border border-white/10 bg-[#0B0D11] rounded-md p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm sm:text-base font-semibold text-[#F5F7FA]">
                            {report.title}
                          </h3>
                          <p className="text-[11px] text-[#9AA3B2] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span>{report.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{report.pageArea}</span>
                            <span aria-hidden="true">·</span>
                            <span className={`font-semibold uppercase ${sevMeta.textClass}`}>
                              {sevMeta.label} priority
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">{report.appVersion}</span>
                          </p>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xs border text-[11px] font-semibold uppercase shrink-0 ${statusMeta.badgeClass}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {statusMeta.label}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-[#C7CEDB] whitespace-pre-wrap leading-relaxed">
                        {report.description}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/8 text-[11px] text-[#9AA3B2]">
                        <span>
                          Reported by{' '}
                          <strong className="text-[#D1D7E0]">
                            {report.reporterName}
                          </strong>{' '}
                          · {formatReportDate(report.createdAt)}
                        </span>

                        {isAdmin && (
                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Update status for ${report.title}`}
                              disabled={isBusy}
                              value={report.status}
                              onChange={(e) =>
                                handleStatusChange(
                                  report.id,
                                  e.target.value as BugStatus
                                )
                              }
                              className="px-2 py-1 bg-[#12141A] border border-white/15 rounded-xs text-[11px] text-[#F5F7FA] focus:outline-none focus:border-[#FF6B00] disabled:opacity-50"
                            >
                              <option value="open">Open</option>
                              <option value="investigating">Investigating</option>
                              <option value="resolved">Resolved</option>
                            </select>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(report.id)}
                              aria-label={`Delete report ${report.title}`}
                              className="p-1.5 border border-white/15 text-[#9AA3B2] hover:text-[#FF6B00] hover:border-[#FF6B00]/50 rounded-xs disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
