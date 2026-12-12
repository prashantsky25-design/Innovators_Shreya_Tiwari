import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLocale } from '../../context/LocaleContext.js';
import type { Competition } from '../../types/competition.js';
import type { EventItem } from '../../types/index.js';
import { useAuth } from '../../context/AuthContext.js';
import { api } from '../../services/api.js';
import { Calendar, Coins, QrCode, ShieldCheck } from 'lucide-react';

export const ParticipantDashboard: React.FC = () => {
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const [competitions, setCompetitions] = useState<{ event: EventItem; competition: Competition | null }[]>();
  const [competitionError, setCompetitionError] = useState(false);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [regRes, histRes] = await Promise.all([
          api.getMyRegistrations(),
          api.getAttendanceHistory(),
        ]);
        if (regRes.success) setRegistrations(regRes.registrations || []);
        if (histRes.success) setHistory(histRes.history || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (loading) return;
    let active = true;
    const hackathons: EventItem[] = registrations.filter((registration) => registration.status !== 'cancelled' &&
      registration.eventId && (registration.eventId.eventType === 'hackathon' || registration.eventId.domain === 'Hackathons'))
      .map((registration) => registration.eventId).slice(0, 6);
    Promise.allSettled(hackathons.map(async (event) => ({ event, competition: (await api.getCompetition(event._id)).competition })))
      .then((results) => {
        if (!active) return;
        setCompetitions(results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []));
        setCompetitionError(results.some((result) => result.status === 'rejected'));
      });
    return () => { active = false; };
  }, [registrations, loading]);

  const upcomingPasses = registrations.filter((r) => r.status === 'registered' && r.ticket);

  return (
    <div className="civic-container civic-workspace">
      <header className="page-heading">
        <div>
          <h1>{user?.name}</h1>
          {user?.organization && <p>{user.organization}</p>}
        </div>
        <Link className="civic-button" to="/participant/profile">{t('Profile settings', 'प्रोफाइल सेटिंग्ज')}</Link>
      </header>
      <dl className="stat-list">
        <div><dt><Link className="dashboard-link" to="/participant/tickets">{t('Upcoming passes', 'आगामी प्रवेशपत्रे')}</Link></dt><dd>{upcomingPasses.length}</dd></div>
        <div><dt><Link className="dashboard-link" to="/participant/history">{t('Verified check-ins', 'पडताळलेली उपस्थिती')}</Link></dt><dd>{user?.eventsAttendedCount || 0}</dd></div>
        <div><dt><Link className="dashboard-link" to="/participant/rewards">{t('EventCoins balance', 'इव्हेंट कॉइन्स शिल्लक')}</Link></dt><dd>{user?.eventCoinsBalance || 0}</dd></div>
        <div><dt><Link className="dashboard-link" to="/participant/rewards">{t('Badges', 'बॅज')}</Link></dt><dd>{user?.badges?.length || 0}</dd></div>
      </dl>

      <section className="workspace-section">
        <header><h2>{t('Your competitions', 'तुमच्या स्पर्धा')}</h2></header>
        {!competitions && <p role="status">{t('Loading your rounds…', 'तुमच्या फेऱ्या लोड होत आहेत…')}</p>}
        {competitionError && <p role="status">{t('Some competition details are unavailable.', 'काही स्पर्धांची माहिती उपलब्ध नाही.')}</p>}
        {competitions?.length === 0 && !competitionError && <Link className="civic-text-link" to="/hackathons">{t('Explore hackathons', 'हॅकाथॉन शोधा')}</Link>}
        {competitions && <ul className="civic-evaluation-list">{competitions.map(({ event, competition }) => {
          const next = competition?.rounds.find((round) => round.canSubmit) ??
            competition?.rounds.find((round) => round.eligible && round.status !== 'published');
          const published = [...(competition?.rounds ?? [])].reverse().find((round) => round.outcome && round.submissionId);
          const target = next ? `/hackathons/${event.slug || event._id}?round=${encodeURIComponent(next.id)}#submission-title`
            : `/hackathons/${event.slug || event._id}`;
          return <li key={event._id}>
            <div><strong>{event.title}</strong>
              {next && <p>{next.title} · {next.canSubmit ? t('Ready to submit', 'सादर करण्यासाठी तयार') : t('Check round status', 'फेरीची स्थिती पहा')}</p>}
              {next?.submissionDeadline && <time className="civic-kicker" dateTime={next.submissionDeadline}>{new Intl.DateTimeFormat(locale === 'mr' ? 'mr-IN' : 'en-IN', {
                dateStyle: 'medium', timeStyle: 'short',
              }).format(new Date(next.submissionDeadline))}</time>}
            </div>
            <div className="civic-actions">
              <Link className="civic-button" to={target}>{t('Open competition', 'स्पर्धा उघडा')}</Link>
              {published && <Link className="civic-text-link" to={`/assessments/${published.submissionId}`}>{t('Published feedback', 'प्रकाशित अभिप्राय')}</Link>}
            </div>
          </li>;
        })}</ul>}
      </section>

      {/* Next Upcoming Digital Ticket Pass */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <QrCode className="w-5 h-5 text-indigo-600" />
            Active Digital Passes
          </h2>
          <Link
            to="/participant/tickets"
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            View all tickets →
          </Link>
        </div>

        {upcomingPasses.length === 0 ? (
          <div className="p-8 rounded bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-3">
            <p className="text-xs text-slate-500">You don't have any upcoming registered events.</p>
            <Link
              to="/events"
              className="inline-block px-4 py-2 rounded bg-indigo-600 text-white text-xs font-semibold"
            >
              Discover Local Events
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {upcomingPasses.map((reg) => (
              <div
                key={reg._id}
                className="p-5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase">
                    {reg.eventId?.domain}
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">
                    {reg.eventId?.title}
                  </h3>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{new Date(reg.eventId?.startDate).toLocaleDateString()}</span>
                  </div>
                  <div className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                    ID: {reg.ticket?.ticketCode}
                  </div>
                </div>

                {reg.ticket?.qrDataUrl && (
                  <img
                    src={reg.ticket.qrDataUrl}
                    alt="Ticket QR"
                    className="w-24 h-24 rounded bg-white p-1 border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Attendance & Verified Activity */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            Recent Verified Attendance
          </h2>
          <Link
            to="/participant/history"
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            View full portfolio →
          </Link>
        </div>

        {history.length === 0 ? (
          <div className="p-8 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
            No verified attendance recorded yet. Attend an event and get your QR code scanned!
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
            {history.slice(0, 3).map((rec) => (
              <div key={rec._id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {rec.eventId?.title}
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span>Verified: {new Date(rec.verifiedAt).toLocaleString()}</span>
                    <span>•</span>
                    <span className="text-emerald-600 font-semibold">+10 Coins Credited</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {rec.certificate && (
                    <a
                      href={rec.certificate.pdfPath}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                    >
                      Certificate
                    </a>
                  )}
                  {rec.eventId?.slug && (
                    <Link
                      to={`/events/${rec.eventId.slug}/gallery`}
                      className="px-3 py-1.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 transition-colors"
                    >
                      Photos
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
