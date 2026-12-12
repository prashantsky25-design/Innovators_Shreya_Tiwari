import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { EventItem } from '../../types/index.js';
import { QrCode, PlusCircle, TrendingUp, ChevronRight, ShieldCheck } from 'lucide-react';

export const OrganizerDashboard: React.FC = () => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [portfolioTab, setPortfolioTab] = useState<'all' | 'event' | 'hackathon'>('all');
  const [pendingHitlCount, setPendingHitlCount] = useState(0);
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState('');

  const fetchOrganizerEvents = async () => {
    try {
      const [evRes, decRes] = await Promise.all([
        api.getOrganizerEvents(),
        api.getAgentDecisions({ status: 'pending_approval' }).catch(() => ({ success: false, decisions: [] })),
      ]);
      if (evRes.success) {
        setEvents(evRes.events || []);
      }
      if (decRes.success && Array.isArray(decRes.decisions)) {
        setPendingHitlCount(decRes.decisions.length);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizerEvents();
  }, []);

  const handleImportCatalog = async () => {
    setImporting(true);
    setImportMsg('');
    try {
      const res = await api.importCatalog();
      if (res.success) {
        setImportMsg(res.message);
        await fetchOrganizerEvents();
      }
    } catch (e: any) {
      setImportMsg(e.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const totalRegistered = events.reduce((acc, ev) => acc + (ev.registeredCount || 0), 0);
  const totalVerified = events.reduce((acc, ev) => acc + (ev.verifiedAttendanceCount || 0), 0);
  const overallTurnout = totalRegistered > 0 ? Math.round((totalVerified / totalRegistered) * 100) : 0;

  const visibleEvents = events.filter((event) => {
    if (portfolioTab === 'all') return true;
    const isHackathon = event.eventType === 'hackathon' || event.domain === 'Hackathons';
    return portfolioTab === 'hackathon' ? isHackathon : !isHackathon;
  });

  return (
    <div className="civic-container civic-workspace competition-workspace">
      <header className="competition-heading civic-section-heading">
        <div>
          <h1>Event operations</h1>
          <p>Manage registrations, check-in, certificates, and competition rounds.</p>
        </div>
        <div className="civic-actions">
          <button type="button" onClick={handleImportCatalog} disabled={importing} className="civic-button">
            <TrendingUp size={18} aria-hidden="true" />{importing ? 'Importing…' : 'Sync catalog'}
          </button>
          <Link to="/organizer/scanner" className="civic-button"><QrCode size={18} aria-hidden="true" />Launch scanner</Link>
          <Link to="/organizer/events/new" className="civic-button civic-button-primary"><PlusCircle size={18} aria-hidden="true" />Create event</Link>
        </div>
      </header>

      {importMsg && (
        <div className="p-3.5 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
          {importMsg}
        </div>
      )}

      {pendingHitlCount > 0 && (
        <Link
          to="/organizer/ai-studio"
          className="flex items-center justify-between p-4 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 transition-all"
        >
          <div className="flex items-center gap-3 text-xs sm:text-sm font-bold">
            <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              {pendingHitlCount} {pendingHitlCount === 1 ? 'proposal needs' : 'proposals need'} review.
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 dark:text-amber-300 shrink-0">
            Review proposals <ChevronRight className="w-4 h-4" />
          </span>
        </Link>
      )}

      {!loading && <dl className="competition-stats organizer-overview">
        <div><dt>Hosted events</dt><dd>{events.length}</dd></div>
        <div><dt>Registrations</dt><dd>{totalRegistered}</dd></div>
        <div><dt>Verified check-ins</dt><dd>{totalVerified}</dd></div>
        <div><dt>Attendance rate</dt><dd>{totalRegistered ? `${overallTurnout}%` : '—'}</dd></div>
      </dl>}

      <section className="workspace-section">
        <div className="civic-section-heading">
          <h2>Your events</h2>
          <div className="civic-actions">
            <Link className="civic-text-link" to="/organizer/ai-studio">Event proposals</Link>
            <Link className="civic-text-link" to="/organizer/certificates">Certificate editor</Link>
          </div>
        </div>
        <div className="section-tabs" role="group" aria-label="Filter your events">
          {([
            ['all', 'All'], ['event', 'Events'], ['hackathon', 'Hackathons'],
          ] as const).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={portfolioTab === value} onClick={() => setPortfolioTab(value)}>{label}</button>
          ))}
        </div>
        {loading ? <p role="status">Loading your events…</p> : visibleEvents.length ? (
          <ul className="organizer-events">
            {visibleEvents.map((event) => {
              const hackathon = event.eventType === 'hackathon' || event.domain === 'Hackathons';
              const path = `/organizer/events/${event._id}`;
              return <li key={event._id}>
                <div>
                  <p className="civic-kicker"><time dateTime={event.startDate}>{new Date(event.startDate).toLocaleDateString()}</time> · {event.status}</p>
                  <h3>{event.title}</h3>
                  <p>{event.registeredCount} / {event.capacity} registered · {event.verifiedAttendanceCount} checked in</p>
                </div>
                <div className="civic-actions">
                  <Link className="civic-text-link" to={`${path}/edit`}>Edit</Link>
                  <Link className="civic-text-link" to={`${path}/registrations`}>Attendees</Link>
                  {hackathon && <>
                    <Link className="civic-text-link" to={`${path}/competition`}>Rounds</Link>
                    <Link className="civic-text-link" to={`${path}/submissions`}>Submissions</Link>
                  </>}
                  <Link className="civic-text-link" to={`${path}/gallery`}>Photos</Link>
                  <Link className="civic-text-link" to="/organizer/scanner">Scan passes</Link>
                </div>
              </li>;
            })}
          </ul>
        ) : <div className="civic-status">
          {events.length ? 'No events in this view.' : 'You have no events yet.'}
          {!events.length && <Link className="civic-text-link" to="/organizer/events/new">Create an event</Link>}
        </div>}
      </section>
    </div>
  );
};
