import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getUserSlug } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.js';
import { QrCode, Calendar, MapPin, Printer, CheckCircle2, RefreshCw, Award } from 'lucide-react';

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

  const printTicket = (ticketCode: string) => {
    window.print();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            My Digital Passes &amp; QR Tickets
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Present these QR passes at the event check-in gate for verified attendance (status updates automatically after scan).
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchTickets(false)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 self-start transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Checking...' : 'Refresh Status'}
        </button>
      </div>

      {justRegistered && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-3 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            Registration confirmed for <strong>{justRegistered}</strong>! Your Gate QR Pass is ready below.
          </span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
          <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        </div>
      ) : activeTickets.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
          <QrCode className="w-12 h-12 text-slate-400 mx-auto stroke-1" />
          <h3 className="font-bold text-slate-800 dark:text-slate-200 text-base">No active passes found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            You haven’t registered for any upcoming events yet.
          </p>
          <Link
            to="/events"
            className="inline-block px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-md"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {activeTickets.map((reg) => {
            const ev = reg.eventId;
            const t = reg.ticket;
            const isCheckedIn = t?.status === 'checked_in' || reg.status === 'attended';
            const certPath = `/participants/${getUserSlug(user)}/certificates`;

            return (
              <div
                key={reg._id}
                className={`bg-white dark:bg-slate-900 rounded-3xl border shadow-md overflow-hidden flex flex-col justify-between ${
                  isCheckedIn
                    ? 'border-emerald-300 dark:border-emerald-700'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {/* Header ribbon */}
                <div className={`p-4 text-white flex items-center justify-between ${
                  isCheckedIn ? 'bg-emerald-600' : 'bg-gradient-to-r from-[#11468C] to-[#0F528C]'
                }`}>
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                      {ev?.domain || 'Community Event'}
                    </span>
                    <h3 className="font-extrabold text-sm line-clamp-1">{ev?.title}</h3>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full bg-white/20 shrink-0">
                    {isCheckedIn && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {isCheckedIn ? 'Verified' : 'Active Pass'}
                  </div>
                </div>

                {/* Ticket Details & QR */}
                <div className="p-6 space-y-4 text-center">
                  {isCheckedIn && (
                    <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Verified at Gate
                        {t?.checkedInAt
                          ? ` • ${new Date(t.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                          : ''}
                      </span>
                    </div>
                  )}

                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                    <div className="text-[10px] font-bold text-[#11468C] dark:text-[#0798F2] uppercase tracking-wider mb-1">
                      Ticket Pass Token
                    </div>
                    <div className="font-mono font-bold text-base text-slate-900 dark:text-white mb-3">
                      {t.ticketCode}
                    </div>
                    {t.qrDataUrl && (
                      <img
                        src={t.qrDataUrl}
                        alt="QR Code"
                        className="w-48 h-48 mx-auto rounded-xl bg-white p-2 border border-slate-200 dark:border-slate-700 shadow-sm"
                      />
                    )}
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                      {isCheckedIn
                        ? 'Attendance verified • +10 EventCoins & Certificate unlocked'
                        : 'Scan with official NexusGate organizer terminal'}
                    </div>
                  </div>

                  <div className="text-left space-y-1.5 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                      <span>{new Date(ev?.startDate).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-red-500" />
                      <span className="line-clamp-1">{ev?.venueName} — {ev?.address}</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <Link
                    to={`/events/${ev?.slug}`}
                    className="font-semibold text-[#11468C] dark:text-[#0798F2] hover:underline"
                  >
                    Event Details
                  </Link>
                  <div className="flex items-center gap-2">
                    {isCheckedIn && (
                      <Link
                        to={certPath}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                      >
                        <Award className="w-3.5 h-3.5" />
                        Certificate
                      </Link>
                    )}
                    <button
                      onClick={() => printTicket(t.ticketCode)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold hover:border-[#0798F2] text-slate-700 dark:text-slate-300"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
