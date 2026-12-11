import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, resolveAssetUrl } from '../../services/api.js';
import { HackathonSubmissionItem } from '../../types/index.js';
import {
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Code2,
  FileText,
  Terminal,
  Sparkles,
  Send,
} from 'lucide-react';

export const HackathonSubmissionsPage: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const [submissions, setSubmissions] = useState<HackathonSubmissionItem[]>([]);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [allReviewed, setAllReviewed] = useState(false);
  const [resultsPublished, setResultsPublished] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [banner, setBanner] = useState('');
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});

  const fetchSubmissions = async () => {
    if (!eventId) return;
    setLoading(true);
    try {
      const res = await api.getEventSubmissions(eventId);
      if (res.success) {
        setSubmissions(res.submissions || []);
        setReviewedCount(res.reviewedCount || 0);
        setAllReviewed(Boolean(res.allReviewed));
        setResultsPublished(Boolean(res.resultsPublished));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, [eventId]);

  const handleRejudge = async (id: string) => {
    setBusyId(id);
    try {
      await api.rejudgeSubmission(id);
      await fetchSubmissions();
    } catch (err: any) {
      alert(err.message || 'Re-judge failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleHumanReview = async (id: string, status: 'approved' | 'rejected') => {
    setBusyId(id);
    setBanner('');
    try {
      const res = await api.humanReviewSubmission(id, { status, note: noteMap[id] || '' });
      if (res.success) setBanner(res.message);
      await fetchSubmissions();
    } catch (err: any) {
      alert(err.message || 'Review failed');
    } finally {
      setBusyId(null);
    }
  };

  const handlePublishResults = async () => {
    if (!eventId) return;
    setPublishing(true);
    setBanner('');
    try {
      const res = await api.publishHackathonResults(eventId);
      if (res.success) {
        setBanner(res.message);
        await fetchSubmissions();
      }
    } catch (err: any) {
      alert(err.message || 'Could not publish results');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/organizer/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#11468C]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Organizer Dashboard
      </Link>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F2BC79]/25 text-[#11468C] dark:text-[#F2BC79] text-[10px] font-extrabold uppercase">
            <Terminal className="w-3.5 h-3.5" />
            AI Judge Briefs &amp; Organizer Review
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#11468C] dark:text-white">
            Team Submissions, 70–80 Word AI Summaries &amp; Publish Gate
          </h1>
          <p className="text-xs text-slate-500">
            Review each submission’s README/PPT AI summary and Codeforces rule checks. Once all submissions are reviewed ({reviewedCount}/{submissions.length}), publish the official results to participants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={fetchSubmissions}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>

          <button
            type="button"
            disabled={!allReviewed || publishing || resultsPublished}
            onClick={handlePublishResults}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#11468C] to-[#0798F2] disabled:opacity-50 text-white text-xs font-bold shadow-md transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            {resultsPublished
              ? 'Official Results Published ✓'
              : publishing
              ? 'Publishing...'
              : `Publish Official Results (${reviewedCount}/${submissions.length})`}
          </button>
        </div>
      </div>

      {banner && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
          {banner}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : submissions.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
          <Terminal className="w-10 h-10 text-slate-400 mx-auto" />
          <div className="font-bold text-slate-800 dark:text-slate-200">No project submissions yet</div>
          <p className="text-xs text-slate-500">
            Participants can submit their GitHub repo, live prototype URL, and PPT deck directly from the Hackathon page.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {submissions.map((sub, idx) => {
            const isReviewed =
              sub.humanOverride?.status === 'approved' || sub.humanOverride?.status === 'rejected';
            return (
              <div
                key={sub._id}
                className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-slate-400">#{idx + 1}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-mono text-[11px] font-black ${
                          sub.verdict === 'ACCEPTED'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                        }`}
                      >
                        {sub.verdict}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#0798F2]/15 text-[#11468C] dark:text-[#0798F2] text-[11px] font-bold">
                        Score: {sub.score}/100
                      </span>
                      {isReviewed ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold uppercase">
                          Reviewed ({sub.humanOverride?.status})
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F2BC79]/30 text-[#11468C] dark:text-[#F2BC79] text-[10px] font-extrabold uppercase">
                          Needs Organizer Review
                        </span>
                      )}
                      <span className="text-xs text-slate-500 font-semibold">{sub.track}</span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {sub.projectTitle}{' '}
                      <span className="text-xs font-medium text-slate-500">by {sub.teamName}</span>
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <a
                      href={sub.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-slate-200"
                    >
                      <Code2 className="w-3.5 h-3.5" /> GitHub
                    </a>
                    <a
                      href={sub.prototypeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-slate-200"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Prototype
                    </a>
                    <a
                      href={resolveAssetUrl(sub.pptUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FDF7F4] dark:bg-slate-800 border border-[#F2C4B3] dark:border-slate-700 text-[#11468C] dark:text-[#F2BC79] text-xs font-bold"
                    >
                      <FileText className="w-3.5 h-3.5" /> PPT Deck
                    </a>
                  </div>
                </div>

                {/* 70-80 Word AI Agent Summary from README / PPT */}
                {sub.agentBriefSummary && (
                  <div className="p-4 rounded-2xl bg-[#FDF7F4] dark:bg-slate-800/70 border border-[#F2C4B3]/70 dark:border-[#0F528C]/50 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#11468C] dark:text-[#F2BC79]">
                      <Sparkles className="w-3.5 h-3.5 text-[#0798F2]" />
                      AI Agent Executive Summary (README &amp; PPT • {sub.agentBriefSummary.split(/\s+/).filter(Boolean).length} words)
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {sub.agentBriefSummary}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  {sub.ruleChecks.map((rc, i) => (
                    <div
                      key={i}
                      className={`p-2.5 rounded-xl border text-[11px] ${
                        rc.passed
                          ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
                          : 'bg-red-50/60 dark:bg-red-950/20 border-red-200 dark:border-red-800/50'
                      }`}
                    >
                      <div className="font-bold text-slate-800 dark:text-slate-200 truncate">{rc.ruleName}</div>
                      <div className="font-mono font-extrabold text-[10px] mt-0.5">
                        {rc.verdict} ({rc.points}/{rc.maxPoints})
                      </div>
                    </div>
                  ))}
                </div>

                {/* Re-judge & Organizer Review */}
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <input
                    type="text"
                    value={noteMap[sub._id] || ''}
                    onChange={(e) => setNoteMap({ ...noteMap, [sub._id]: e.target.value })}
                    placeholder="Optional organizer review note..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white"
                  />
                  <button
                    disabled={busyId === sub._id}
                    onClick={() => handleRejudge(sub._id)}
                    className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Re-Judge
                  </button>
                  <button
                    disabled={busyId === sub._id}
                    onClick={() => handleHumanReview(sub._id, 'approved')}
                    className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve Review
                  </button>
                  <button
                    disabled={busyId === sub._id}
                    onClick={() => handleHumanReview(sub._id, 'rejected')}
                    className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 border border-red-200 dark:border-red-800 text-xs font-bold"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
