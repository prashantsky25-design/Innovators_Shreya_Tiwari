import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { AgentDecisionItem, EventItem } from '../../types/index.js';
const agentLabels = {
  CertificateDesignAgent: 'Certificate design',
  EventReadinessAgent: 'Event readiness',
  BatchIssuanceAgent: 'Certificate issuance',
};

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
        setBanner(res.message || 'Proposal added to the review queue.');
        await fetchData();
      }
    } catch (err: any) {
      setBanner(err.message || 'The proposal could not be created.');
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

  return (
    <div className="civic-container civic-workspace">
      <header className="page-heading">
        <div><h1>Event proposals</h1><p>Review suggested changes before they’re applied.</p></div>
        <Link to="/organizer/certificates" className="civic-text-link">Certificate editor</Link>
      </header>
      {banner && <p className="civic-status" role="status">{banner}</p>}
      <section className="workspace-section">
        <h2>Create a proposal</h2>
        <label className="civic-field max-w-lg"><span>Event</span>
          <select value={selectedEventId} onChange={(event) => setSelectedEventId(event.target.value)} disabled={!events.length}>
            {!events.length && <option value="">No events available</option>}
            {events.map((event) => <option key={event._id} value={event._id}>{event.title}</option>)}
          </select>
        </label>
        <div className="civic-actions">
          {([
            ['certificate', 'Propose a certificate design'], ['readiness', 'Check event readiness'], ['batch', 'Prepare certificate issuance'],
          ] as const).map(([kind, title]) => (
            <button key={kind} type="button" className="civic-button" disabled={Boolean(runningAgent) || !selectedEventId} onClick={() => triggerAgent(kind)}>
              {runningAgent === kind ? 'Preparing…' : title}
            </button>
          ))}
        </div>
      </section>

      <div className="section-tabs" role="group" aria-label="Proposal status">
        {([
          ['all', 'All proposals'], ['pending_approval', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'],
        ] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={statusFilter === value} onClick={() => setStatusFilter(value)}>{label}</button>
        ))}
      </div>

      {loading ? <p role="status">Loading proposals…</p> : decisions.length === 0 ? (
        <p className="civic-status">No proposals in this view.</p>
      ) : <div className="proposal-list">
        {decisions.map((decision) => {
          const pending = decision.status === 'pending_approval';
          const status = pending ? 'Pending' : decision.status === 'rejected' ? 'Rejected' : 'Approved';
          return <article key={decision._id}>
            <header className="flex flex-wrap justify-between items-baseline gap-3">
              <div>
                <p className="civic-kicker">{agentLabels[decision.agentName]} · {status}</p>
                <h2>{decision.title}</h2>
              </div>
              {decision.eventId?.slug && <Link className="civic-text-link" to={`/events/${decision.eventId.slug}`}>Open event</Link>}
            </header>
            <p>{decision.summary}</p>
            {decision.reasoning?.length > 0 && <details>
              <summary>Proposal details</summary>
              <ul className="list-disc pl-6">{decision.reasoning.map((line, index) => <li key={index}>{line}</li>)}</ul>
            </details>}
            {pending && <div className="civic-actions items-end">
              <label className="civic-field flex-1 min-w-48"><span>Decision note (optional)</span>
                <input value={feedbackMap[decision._id] || ''} onChange={(event) => setFeedbackMap({ ...feedbackMap, [decision._id]: event.target.value })} />
              </label>
              <button type="button" className="civic-button civic-button-primary" onClick={() => handleResolve(decision._id, 'approve')}>Approve and apply</button>
              <button type="button" className="civic-button" onClick={() => handleResolve(decision._id, 'reject')}>Reject</button>
            </div>}
            {!pending && decision.appliedResourceId && <p className="text-sm">Applied resource <code>{decision.appliedResourceId}</code></p>}
            {decision.humanFeedback && <p className="text-sm">Decision note: {decision.humanFeedback}</p>}
          </article>;
        })}
      </div>}
    </div>
  );
};
