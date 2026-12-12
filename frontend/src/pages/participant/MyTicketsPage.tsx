import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getUserSlug } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.js';
import { Printer, RefreshCw } from 'lucide-react';

export const MyTicketsPage: React.FC = () => {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const justRegistered = new URLSearchParams(window.location.search).get('registered');

  const fetchTickets = async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await api.getMyRegistrations();
      if (res.success) {
        setRegistrations(res.registrations || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTickets(true);
  }, []);

  const activeTickets = registrations.filter((r) => r.ticket);
  const hasPendingScan = activeTickets.some(
    (r) => r.ticket?.status !== 'checked_in' && r.status !== 'attended'
  );

  // Auto-poll every 4s while participant has an active pass waiting to be scanned at the gate
  useEffect(() => {
    if (!hasPendingScan) return;
    const timer = setInterval(() => {
      fetchTickets(true);
    }, 4000);
    return () => clearInterval(timer);
  }, [hasPendingScan]);

  return (
    <div className="civic-container civic-workspace">
      <header className="page-heading">
        <div><h1>Event passes</h1><p>Show your QR code at check-in.</p></div>
        <button type="button" onClick={() => fetchTickets(false)} disabled={refreshing} className="civic-button">
          <RefreshCw size={16} aria-hidden="true" /> {refreshing ? 'Checking…' : 'Refresh status'}
        </button>
      </header>
      {justRegistered && <p role="status" className="civic-status">Registration confirmed for {justRegistered}.</p>}
      {loading ? <p role="status">Loading passes…</p> : activeTickets.length === 0 ? (
        <div className="civic-status">No event passes yet. <Link className="civic-text-link" to="/events">Find an event</Link></div>
      ) : (
        <div className="ticket-list">
          {activeTickets.map((registration) => {
            const event = registration.eventId;
            const ticket = registration.ticket;
            const checkedIn = ticket.status === 'checked_in' || registration.status === 'attended';

            return (
              <article className="ticket" key={registration._id}>
                <div className="ticket-details">
                  <p className={checkedIn ? 'ticket-verified' : 'civic-kicker'}>
                    {checkedIn ? 'Checked in' : 'Ready for check-in'}
                    {checkedIn && ticket.checkedInAt && ` · ${new Date(ticket.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                  </p>
                  <h2>{event?.title ?? 'Event pass'}</h2>
                  {event?.startDate && <p><time dateTime={event.startDate}>{new Date(event.startDate).toLocaleString()}</time></p>}
                  {event && <p>{[event.venueName, event.address].filter(Boolean).join(' · ')}</p>}
                  <div className="civic-actions">
                    {event && <Link className="civic-text-link" to={`/${event.eventType === 'hackathon' ? 'hackathons' : 'events'}/${event.slug || event._id}`}>Event details</Link>}
                    {checkedIn && <Link className="civic-text-link" to={`/participants/${getUserSlug(user)}/certificates`}>Certificates</Link>}
                    <button type="button" onClick={() => window.print()} className="civic-button"><Printer size={16} aria-hidden="true" /> Print</button>
                  </div>
                </div>
                <div className="ticket-code">
                  {ticket.qrDataUrl && <img src={ticket.qrDataUrl} alt="QR code for event check-in" width={176} height={176} />}
                  <code>{ticket.ticketCode}</code>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
