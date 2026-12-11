import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { AgentDecisionItem, EventItem } from '../../types/index.js';
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Award,
  Layers,
  Send,
  ExternalLink,
} from 'lucide-react';

export const AgentStudioPage: React.FC = () => {
  const [decisions, setDecisions] = useState<AgentDecisionItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_approval' | 'approved' | 'rejected'>('all');
  const [loading, setLoading] = useState(true);
  const [runningAgent, setRunningAgent] = useState<string | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string>('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [decRes, evRes] = await Promise.all([
        api.getAgentDecisions({ status: statusFilter }),
        api.getOrganizerEvents(),
      ]);
      if (decRes.success) setDecisions(decRes.decisions || []);
      if (evRes.success && Array.isArray(evRes.events)) {
        setEvents(evRes.events);
        if (!selectedEventId && evRes.events.length > 0) {
          setSelectedEventId(evRes.events[0]._id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const triggerAgent = async (kind: 'certificate' | 'readiness' | 'batch') => {
    if (!selectedEventId) return;
    setRunningAgent(kind);
    setBanner('');
    try {
      let res;
      if (kind === 'certificate') {
        res = await api.proposeCertificateDesign({ eventId: selectedEventId });
      } else if (kind === 'readiness') {
        res = await api.proposeEventReadiness({ eventId: selectedEventId });
      } else {
        res = await api.proposeBatchCertificates({ eventId: selectedEventId });
      }
      if (res.success) {
        setBanner(res.message || 'Agent proposal created and queued for Human-in-the-Loop review.');
        await fetchData();
      }
    } catch (err: any) {
      setBanner(err.message || 'Agent invocation failed');
    } finally {
      setRunningAgent(null);
    }
  };

  const handleResolve = async (id: string, action: 'approve' | 'reject') => {
    try {
      const res = await api.resolveAgentDecision(id, {
        action,
        humanFeedback: feedbackMap[id] || '',
      });
      if (res.success) {
        setBanner(res.message);
        await fetchData();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to resolve decision');
    }
  };

  const pendingCount = decisions.filter((d) => d.status === 'pending_approval').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            Human-in-the-Loop (HITL) Decision Center
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            AI Agents & Explicit Approvals
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Autonomous agents propose certificate designs, hackathon readiness fixes, and batch issuances—nothing executes until you explicitly approve.
          </p>
        </div>

        <Link
          to="/organizer/certificates"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md self-start"
        >
          <Award className="w-4 h-4" />
          Open Visual Certificate Studio
        </Link>
      </div>

      {banner && (
        <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200 text-xs font-semibold flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{banner}</span>
        </div>
      )}

      {/* Agent Runner Panel */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1 space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Select Event or Hackathon to Analyze
            </label>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium dark:text-white"
            >
              {events.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  [{ev.eventType === 'hackathon' ? 'Hackathon' : 'Event'}] {ev.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2 md:pt-5">
            <button
              type="button"
              disabled={Boolean(runningAgent) || !selectedEventId}
              onClick={() => triggerAgent('certificate')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {runningAgent === 'certificate' ? 'Running...' : 'Certificate Design Agent'}
            </button>

            <button
              type="button"
              disabled={Boolean(runningAgent) || !selectedEventId}
              onClick={() => triggerAgent('readiness')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold shadow-sm"
            >
              <Layers className="w-3.5 h-3.5" />
              {runningAgent === 'readiness' ? 'Auditing...' : 'Hackathon/Event Audit Agent'}
            </button>

            <button
              type="button"
              disabled={Boolean(runningAgent) || !selectedEventId}
              onClick={() => triggerAgent('batch')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              {runningAgent === 'batch' ? 'Preparing...' : 'Batch Certificate Gate'}
            </button>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['all', 'pending_approval', 'approved', 'rejected'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              statusFilter === tab
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab === 'all'
              ? 'All Decisions'
              : tab === 'pending_approval'
              ? `Pending Approval (${pendingCount})`
              : tab === 'approved'
              ? 'Approved'
              : 'Rejected'}
          </button>
        ))}
      </div>

      {/* Decision Cards */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 rounded-3xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : decisions.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
          <Sparkles className="w-10 h-10 text-purple-400 mx-auto" />
          <div className="font-bold text-slate-800 dark:text-slate-200">No Agent Decisions Yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Select an Event or Hackathon above and run an independent AI Agent to generate a proposal for your explicit approval.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {decisions.map((dec) => {
            const isPending = dec.status === 'pending_approval';
            return (
              <div
                key={dec._id}
                className={`p-6 rounded-3xl bg-white dark:bg-slate-900 border shadow-sm space-y-4 ${
                  isPending
                    ? 'border-amber-300 dark:border-amber-700'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-[10px] font-extrabold">
                      {dec.agentName}
                    </span>
                    {dec.status === 'pending_approval' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                        <Clock className="w-3 h-3" /> Awaiting Human Decision
                      </span>
                    ) : dec.status === 'rejected' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 text-[10px] font-bold">
                        <XCircle className="w-3 h-3" /> Rejected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" /> Approved & Applied
                      </span>
                    )}
                    <span className="text-[11px] font-semibold text-slate-400">
                      Confidence: {dec.confidenceScore}% {dec.usedLlm ? '• Gemini AI' : '• Deterministic Agent'}
                    </span>
                  </div>

                  {dec.eventId?.slug && (
                    <Link
                      to={`/events/${dec.eventId.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      View {dec.eventId.eventType === 'hackathon' ? 'Hackathon' : 'Event'}
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                </div>

                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">{dec.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{dec.summary}</p>
                </div>

                {Array.isArray(dec.reasoning) && dec.reasoning.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-1">
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      Agent Reasoning Trace:
                    </div>
                    <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
                      {dec.reasoning.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {isPending ? (
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <input
                      type="text"
                      value={feedbackMap[dec._id] || ''}
                      onChange={(e) => setFeedbackMap({ ...feedbackMap, [dec._id]: e.target.value })}
                      placeholder="Optional human-in-the-loop note..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white"
                    />
                    <button
                      onClick={() => handleResolve(dec._id, 'approve')}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve & Execute
                    </button>
                    <button
                      onClick={() => handleResolve(dec._id, 'reject')}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 text-xs font-bold"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                ) : (
                  dec.appliedResourceId && (
                    <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Applied Result: {dec.appliedResourceId}
                      {dec.humanFeedback ? ` • Note: "${dec.humanFeedback}"` : ''}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
