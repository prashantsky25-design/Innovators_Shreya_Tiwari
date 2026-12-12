import React, { lazy, Suspense, useEffect, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { api, getUserSlug, resolveAssetUrl } from '../../services/api.js';
import { EventItem } from '../../types/index.js';
import { loadProjectDraft, projectDraftKey, type ProjectDraft } from '../../services/projectDrafts.js';
import { useLocale } from '../../context/LocaleContext.js';
import { useAuth } from '../../context/AuthContext.js';
import { CompetitionTrack } from '../../components/CompetitionTrack.js';
import type { Competition } from '../../types/competition.js';
import { HackathonSubmissionPanel } from '../../components/HackathonSubmissionPanel.js';
import {
  Calendar,
  MapPin,
  Award,
  Image as ImageIcon,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Share2,
  QrCode,
  ArrowLeft,
  X,
  Edit3,
} from 'lucide-react';

const EventMap = lazy(() => import('../../components/EventMap.js').then((module) => ({ default: module.EventMap })));

export const EventDetail: React.FC = () => {
  const { identifier } = useParams<{ identifier: string }>();
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const dateLocale = locale === 'mr' ? 'mr-IN' : 'en-IN';
  const { pathname, search } = useLocation();
  const roundId = new URLSearchParams(search).get('round') || undefined;
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [competition, setCompetition] = useState<Competition | null>();
  const [competitionError, setCompetitionError] = useState(false);
  const [competitionAttempt, setCompetitionAttempt] = useState(0);
  const [registeredForCompetition, setRegisteredForCompetition] = useState(false);
  const [loading, setLoading] = useState(true);
  const [offlineDraft, setOfflineDraft] = useState<ProjectDraft>();
  const [showMap, setShowMap] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [showRegModal, setShowRegModal] = useState(false);
  const [customAnswers, setCustomAnswers] = useState<Record<string, any>>({});
  const [registeredTicket, setRegisteredTicket] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!identifier) return;
    let active = true;
    setLoading(true);
    setOfflineDraft(undefined);
    setEvent(null);
    setErrorMessage('');
    setShowMap(false);
    const load = async () => {
      try {
        const result = await api.getEvent(identifier);
        if (active && result.success) setEvent(result.event);
      } catch {
        if (!active) return;
        if (user?.id) {
          const draft = await loadProjectDraft(projectDraftKey(user.id, pathname, roundId)).catch(() => undefined);
          if (active) setOfflineDraft(draft);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [identifier, pathname, user?.id, roundId]);

  useEffect(() => {
    if (!event?._id || (event.eventType !== 'hackathon' && event.domain !== 'Hackathons')) return;
    let active = true;
    setCompetition(undefined);
    setCompetitionError(false);
    api.getCompetition(event._id).then((data) => {
      if (active) {
        setCompetition(data.competition ?? null);
        setRegisteredForCompetition(Boolean(data.registered));
      }
    }).catch(async () => {
      const draft = user?.id
        ? await loadProjectDraft(projectDraftKey(user.id, pathname, roundId)).catch(() => undefined) : undefined;
      if (active) {
        setOfflineDraft(draft);
        setCompetitionError(true);
      }
    });
    return () => { active = false; };
  }, [event?._id, event?.eventType, event?.domain, user?.id, competitionAttempt, pathname, roundId]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!event) return;

    setRegistering(true);
    setErrorMessage('');
    try {
      const res = await api.registerForEvent({
        eventId: event._id,
        customAnswers,
      });

      if (res.success) {
        setRegisteredTicket(res.ticket);
        // Direct participant to their personalized Gate QR Pass page after registration
        setShowRegModal(false);
        navigate(`/participants/${getUserSlug(user)}/tickets?registered=${encodeURIComponent(event.title)}`);
      }
    } catch (err: any) {
      setErrorMessage(locale === 'en' ? (err.message || 'Registration failed.') : 'नोंदणी अयशस्वी झाली. कार्यक्रमाची स्थिती तपासून पुन्हा प्रयत्न करा.');
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 space-y-6">
        <div className="h-72 bg-[var(--surface-subtle)] rounded" />
        <div className="h-10 bg-[var(--surface-subtle)] w-2/3 rounded" />
        <div className="h-32 bg-[var(--surface-subtle)] rounded" />
      </div>
    );
  }

  if (!event && offlineDraft && user) {
    return (
      <div className="civic-container py-8 space-y-4">
        <p className="civic-kicker">{t('Offline draft', 'ऑफलाइन मसुदा')}</p>
        <h1 className="text-2xl font-bold">{offlineDraft.title}</h1>
        <HackathonSubmissionPanel
          key={projectDraftKey(user.id, pathname, roundId)}
          event={{
            _id: offlineDraft.eventId,
            title: offlineDraft.title,
            tracks: offlineDraft.tracks,
          }}
          offlineDraft={offlineDraft}
          round={offlineDraft.round}
        />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="text-center py-20 space-y-4">
        <h2 className="text-2xl font-bold">{t('Event unavailable', 'कार्यक्रम उपलब्ध नाही')}</h2>
        <p className="text-sm text-[color:var(--muted)]">{t('The event could not be loaded.', 'कार्यक्रम लोड करता आला नाही.')}</p>
        <Link to="/events" className="civic-button civic-button-primary text-sm">
          Back to Events
        </Link>
      </div>
    );
  }

  const capacityPct = Math.min(100, Math.round((event.registeredCount / event.capacity) * 100));

  return (
    <div className="event-detail max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Link
        to="/events"
        className="civic-text-link text-xs"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Explore
      </Link>

      <header className="event-heading">
        <div>
          <p className="civic-kicker">{event.domain}</p>
          <h1>{event.title}</h1>
        </div>
        <div className="civic-actions">
          {user && ((event.organizerId as any)?._id === user.id ||
            (event.organizerId as any) === user.id || user.role === 'admin') && (
            <Link to={`/organizer/events/${event._id}/edit`} className="civic-button">
              <Edit3 size={16} aria-hidden="true" /> Edit event
            </Link>
          )}
          <button type="button" className="civic-button" onClick={() => {
            if (navigator.share) {
              navigator.share({ title: event.title, url: window.location.href });
            } else {
              navigator.clipboard.writeText(window.location.href);
              alert('Event link copied to clipboard!');
            }
          }}><Share2 size={16} aria-hidden="true" /> Share</button>
        </div>
        <div className="event-heading-meta">
          <span><Calendar size={16} aria-hidden="true" /><time dateTime={event.startDate}>
            {new Date(event.startDate).toLocaleDateString(dateLocale, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            {' · '}{new Date(event.startDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </time></span>
          <span><MapPin size={16} aria-hidden="true" />{event.venueName}</span>
        </div>
      </header>
      {event.coverImage && (
        <img src={resolveAssetUrl(event.coverImage)} alt="" className="event-cover" onError={(error) => { error.currentTarget.hidden = true; }} />
      )}

      {/* Main Grid: Details & Registration Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Details, Venue, Photo Gallery Link */}
        <div className="lg:col-span-2 space-y-8">
          {/* About Event / Hackathon */}
          <div className="bg-[var(--surface)] p-6 rounded border border-[var(--border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[color:var(--foreground)]">
                About this {event.eventType === 'hackathon' ? 'Hackathon' : 'Event'}
              </h2>
              <span
                className={`px-3 py-1 rounded text-[11px] font-extrabold uppercase ${
                  event.eventType === 'hackathon'
                    ? 'bg-[var(--surface-subtle)] text-[color:var(--warning)]'
                    : 'bg-[var(--surface-subtle)] text-[color:var(--primary)]'
                }`}
              >
                {event.eventType === 'hackathon' ? 'Hackathon' : 'Event'}
              </span>
            </div>
            <p className="text-sm text-[color:var(--muted)] whitespace-pre-line leading-relaxed">
              {event.description}
            </p>

            {/* Hackathon-Specific Details */}
            {event.eventType === 'hackathon' && event.hackathonDetails && (
              <div className="p-4 rounded bg-[var(--surface-subtle)] border border-[var(--border)] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {event.hackathonDetails.prizePool && (
                    <div className="p-3 rounded bg-[var(--surface)] border border-[var(--border)]">
                      <div className="text-[10px] font-bold uppercase text-[color:var(--warning)]">Prize Pool</div>
                      <div className="text-sm font-extrabold text-[color:var(--foreground)] mt-0.5">
                        {event.hackathonDetails.prizePool}
                      </div>
                    </div>
                  )}
                  <div className="p-3 rounded bg-[var(--surface)] border border-[var(--border)]">
                    <div className="text-[10px] font-bold uppercase text-[color:var(--warning)]">Team Size</div>
                    <div className="text-sm font-extrabold text-[color:var(--foreground)] mt-0.5">
                      {event.hackathonDetails.teamSizeMin || 1} – {event.hackathonDetails.teamSizeMax || 4} Members
                    </div>
                  </div>
                </div>

                {Array.isArray(event.hackathonDetails.tracks) && event.hackathonDetails.tracks.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-[color:var(--foreground)]">Hackathon Tracks</div>
                    <div className="flex flex-wrap gap-1.5">
                      {event.hackathonDetails.tracks.map((track, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[color:var(--foreground)]"
                        >
                          {track}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(event.hackathonDetails.judgingCriteria) && event.hackathonDetails.judgingCriteria.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[color:var(--foreground)]">Judging Criteria</div>
                    <ul className="list-disc list-inside text-xs text-[color:var(--muted)] space-y-0.5">
                      {event.hackathonDetails.judgingCriteria.map((crit, idx) => (
                        <li key={idx}>{crit}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Official Sponsors Strip */}
            {Array.isArray(event.sponsors) && event.sponsors.length > 0 && (
              <div className="p-4 rounded bg-[var(--surface-subtle)] border border-[var(--border)] space-y-2.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[color:var(--muted)]">
                  Official Sponsors & Certificate Co-Brand Partners
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {event.sponsors.map((sp, idx) => (
                    <div
                      key={idx}
                      className="px-3 py-2 rounded bg-[var(--surface)] border border-[var(--border)] flex items-center gap-2"
                    >
                      {sp.logoUrl && (
                        <img src={sp.logoUrl} alt={sp.name} className="h-5 w-auto object-contain" />
                      )}
                      <div>
                        <div className="text-xs font-bold text-[color:var(--foreground)]">{sp.name}</div>
                        <div className="text-[10px] text-[color:var(--muted)]">{sp.tier || 'Partner'} Sponsor</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {event.instructions && (
              <div className="p-4 rounded bg-[var(--surface-subtle)] border border-[var(--border)] text-xs space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[color:var(--primary)]" />
                  Attendee Instructions
                </div>
                <p>{event.instructions}</p>
              </div>
            )}

            {event.tags && event.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {event.tags.map((t, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-md bg-[var(--surface-subtle)] text-[color:var(--muted)] text-xs font-medium"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Venue Map */}
          <div className="bg-[var(--surface)] p-6 rounded border border-[var(--border)] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-[color:var(--foreground)] text-base">Venue Location</h3>
                <p className="text-xs text-[color:var(--muted)]">
                  {event.venueName} — {event.address}
                </p>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venueName} ${event.address}`)}`}
                target="_blank"
                rel="noreferrer"
                className="civic-text-link text-xs"
              >
                Directions <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {showMap ? <Suspense fallback={<p role="status">{t('Loading map…', 'नकाशा लोड होत आहे…')}</p>}>
              <EventMap events={[event]} height="320px" />
            </Suspense> : <button className="civic-button" type="button" onClick={() => setShowMap(true)}>{t('Show venue map', 'स्थळाचा नकाशा पहा')}</button>}
          </div>

          {/* Hackathon Project Submission */}
          {(event.eventType === 'hackathon' || event.domain === 'Hackathons') && (
            <div className="space-y-5">
              {competitionError && !offlineDraft && <p className="civic-status" role="status">
                {t('Competition details are unavailable.', 'स्पर्धेची माहिती उपलब्ध नाही.')}
                <button className="civic-button" type="button" onClick={() => setCompetitionAttempt((value) => value + 1)}>{t('Try again', 'पुन्हा प्रयत्न करा')}</button>
              </p>}
              {!competitionError && competition === undefined && <p role="status">{t('Loading judging rounds…', 'परीक्षणाच्या फेऱ्या लोड होत आहेत…')}</p>}
              {competitionError && offlineDraft && <HackathonSubmissionPanel
                key={JSON.stringify([event._id, user?.id, roundId, 'offline'])}
                event={{ _id: event._id, title: event.title, tracks: offlineDraft.tracks }}
                round={offlineDraft.round}
                offlineDraft={offlineDraft}
              />}
              {competition && <CompetitionTrack rounds={competition.rounds} selected={roundId} registered={registeredForCompetition} />}
              {competition && roundId && !competition.rounds.some((round) => round.id === roundId) &&
                <p className="civic-status">{t('Round unavailable.', 'फेरी उपलब्ध नाही.')}</p>}
              {competition === null && <HackathonSubmissionPanel
                key={JSON.stringify([event._id, user?.id, pathname])}
                event={{ _id: event._id, title: event.title, tracks: event.hackathonDetails?.tracks }}
                onRequestRegister={() => setShowRegModal(true)}
              />}
              {competition && competition.rounds.filter((round) => round.id === roundId).map((round) =>
                <HackathonSubmissionPanel key={JSON.stringify([event._id, user?.id, round.id])}
                  event={{ _id: event._id, title: event.title, tracks: event.hackathonDetails?.tracks }}
                  round={round} onRequestRegister={() => setShowRegModal(true)} />
              )}
            </div>
          )}

          {/* Organizer Bio & Links */}
          <div className="bg-[var(--surface-tinted)] p-6 border border-[var(--border)] flex flex-wrap gap-3 items-center justify-between">
            <div className="flex items-center gap-4">
              {event.organizerId?.avatarUrl ? (
                <img
                  src={event.organizerId.avatarUrl}
                  alt={event.organizerId.name}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[var(--primary)] text-[color:var(--primary-foreground)] font-bold flex items-center justify-center">
                  {event.organizerId?.name?.charAt(0) || 'O'}
                </div>
              )}
              <div>
                <div className="text-xs text-[color:var(--muted)] font-medium">Hosted by</div>
                <div className="font-bold text-[color:var(--foreground)] text-sm">
                  {event.organizerId?.name}
                </div>
                {event.organizerId?.organization && (
                  <div className="text-xs text-[color:var(--primary)]">
                    {event.organizerId.organization}
                  </div>
                )}
              </div>
            </div>

            {event.galleryEnabled && (
              <Link
                to={`/events/${event.slug}/gallery`}
                className="civic-button shrink-0 text-xs"
              >
                <ImageIcon className="w-4 h-4 text-[color:var(--primary)]" />
                View Gallery
              </Link>
            )}
          </div>
        </div>

        {/* Right Column: Registration Card */}
        <div className="space-y-6">
          <div className="bg-[var(--surface-tinted)] p-6 rounded border border-[var(--border)] space-y-6 sticky top-24">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-[color:var(--muted)]">{t('Price', 'शुल्क')}</div>
                <div className="text-2xl font-extrabold text-[color:var(--foreground)]">
                  {event.price === 0 ? t('Free entry', 'मोफत प्रवेश') : `₹${event.price}`}
                </div>
              </div>
              <div
                className={`px-3 py-1 rounded text-xs font-bold ${
                  event.isSoldOut
                    ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                }`}
              >
                {event.isSoldOut ? t('Sold out', 'जागा संपल्या') : `${event.remainingSeats} ${t('seats left', 'जागा शिल्लक')}`}
              </div>
            </div>

            {/* Capacity Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[color:var(--muted)]">
                <span>{t('Registration status', 'नोंदणीची स्थिती')}</span>
                <span>
                  {event.registeredCount} / {event.capacity} Filled ({capacityPct}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                <div
                  className="h-full bg-[var(--primary)] rounded-full motion-safe:transition-[width] duration-500"
                  style={{ width: `${capacityPct}%` }}
                />
              </div>
            </div>

            {/* Perks Included */}
            <div className="space-y-2.5 pt-2 border-t border-[var(--border)] text-xs text-[color:var(--muted)]">
              <div className="flex items-center gap-2 font-medium">
                <QrCode className="w-4 h-4 text-[color:var(--success)]" />
                Digital QR Ticket with Instant Verification
              </div>
              <div className="flex items-center gap-2 font-medium">
                <Award className="w-4 h-4 text-[color:var(--primary)]" />
                Verified Certificate of Attendance
              </div>
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-[color:var(--warning)]" />
                +10 EventCoins Credited on Check-in
              </div>
            </div>

            {/* Register CTA Button */}
            {user?.role === 'organizer' ? (
              <div className="p-3.5 rounded bg-[var(--surface-subtle)] border border-[var(--border)] text-center space-y-1.5">
                <div className="text-xs font-bold text-[color:var(--foreground)]">
                  Organizer Account — Registration Disabled
                </div>
                <div className="text-[11px] text-[color:var(--muted)]">
                  Only participant accounts can register for events or hackathons.
                </div>
              </div>
            ) : registeredForCompetition ? (
              <Link className="civic-button civic-button-primary w-full" to="/participant/tickets">
                {t('View your ticket', 'तुमचे प्रवेशपत्र पहा')}
              </Link>
            ) : event.isSoldOut ? (
              <button
                disabled
                className="civic-button w-full bg-[var(--surface-subtle)] text-[color:var(--muted)] text-sm"
              >
                {t('Event capacity reached', 'कार्यक्रमाची क्षमता पूर्ण झाली')}
              </button>
            ) : event.isPastDeadline ? (
              <button
                disabled
                className="civic-button w-full bg-[var(--surface-subtle)] text-[color:var(--muted)] text-sm"
              >
                {t('Registration closed', 'नोंदणी बंद झाली आहे')}
              </button>
            ) : (
              <button
                onClick={() => {
                  if (!user) {
                    navigate(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
                    return;
                  }
                  setShowRegModal(true);
                }}
                className="civic-button civic-button-primary w-full py-3.5 text-sm"
              >
                {user
                  ? t('Register', 'नोंदणी करा')
                  : t('Sign in to register', 'नोंदणीसाठी प्रवेश करा')}
              </button>
            )}

            <div className="text-[11px] text-center text-[color:var(--muted)]">
              {t('Registration deadline', 'नोंदणीची अंतिम तारीख')} · {new Date(event.registrationDeadline).toLocaleDateString(dateLocale)}
            </div>
          </div>
        </div>
      </div>

      {/* Registration & QR Modal */}
      {showRegModal && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="registration-dialog-heading" className="bg-[var(--surface)] w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded border border-[var(--border)] duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-[var(--border)]">
              <h3 id="registration-dialog-heading" className="font-bold text-[color:var(--foreground)] text-base">
                {registeredTicket ? t('Registration confirmed', 'नोंदणी निश्चित झाली') : t('Event registration', 'कार्यक्रमाची नोंदणी')}
              </h3>
              <button
                aria-label={t('Close registration', 'नोंदणी बंद करा')}
                onClick={() => {
                  setShowRegModal(false);
                  setRegisteredTicket(null);
                }}
                className="p-1.5 rounded text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {registeredTicket ? (
                /* Ticket Pass Success Card */
                <div className="space-y-4 text-center">
                  <div className="inline-flex p-3 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div>
                    <h4 className="font-extrabold text-lg text-[color:var(--foreground)]">You’re All Set!</h4>
                    <p className="text-xs text-[color:var(--muted)] mt-1">
                      Your ticket and QR code have been saved to your account and emailed.
                    </p>
                  </div>

                  {/* QR Code Pass Box */}
                  <div className="bg-[var(--surface-subtle)] p-4 rounded border-2 border-dashed border-[var(--border)] space-y-3">
                    <div className="text-[11px] font-bold text-[color:var(--primary)] uppercase tracking-wider">
                      Ticket Pass ID
                    </div>
                    <div className="font-mono font-bold text-base text-[color:var(--foreground)]">
                      {registeredTicket.ticketCode}
                    </div>
                    <img
                      src={registeredTicket.qrDataUrl}
                      alt="Ticket QR Code"
                      className="w-44 h-44 mx-auto rounded bg-white p-2 border border-[var(--border)]"
                    />
                    <div className="text-[11px] text-[color:var(--muted)]">
                      Show this QR code at the entrance for verified check-in.
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <Link
                      to="/participant/tickets"
                      className="civic-button civic-button-primary flex-1 text-xs"
                    >
                      View in My Tickets
                    </Link>
                    <button
                      onClick={() => setShowRegModal(false)}
                      className="px-4 py-2.5 rounded border border-[var(--border)] text-xs font-semibold"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                /* Registration Form */
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  {errorMessage && (
                    <div className="p-3 rounded bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-xs">
                      {errorMessage}
                    </div>
                  )}

                  <div className="space-y-1">
                    <label htmlFor="registration-name" className="text-xs font-semibold text-[color:var(--foreground)]">
                      {t('Participant name', 'सहभागीचे नाव')}
                    </label>
                    <input
                      type="text"
                      disabled
                      id="registration-name"
                      value={user?.name || ''}
                      className="w-full px-3 py-2 rounded border border-[var(--border)] bg-[var(--surface-subtle)] text-xs text-[color:var(--muted)]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="registration-email" className="text-xs font-semibold text-[color:var(--foreground)]">
                      {t('Registered email', 'नोंदवलेला ईमेल')}
                    </label>
                    <input
                      type="email"
                      disabled
                      id="registration-email"
                      value={user?.email || ''}
                      className="w-full px-3 py-2 rounded border border-[var(--border)] bg-[var(--surface-subtle)] text-xs text-[color:var(--muted)]"
                    />
                    <p className="text-[10px] text-[color:var(--muted)]">{t('Your ticket and updates use this email address.', 'प्रवेशपत्र आणि सूचना या ईमेल पत्त्यावर पाठवल्या जातील.')}</p>
                  </div>

                  {/* Dynamic Custom Registration Fields if event has any */}
                  {event.customFields &&
                    event.customFields.map((field: any) => (
                      <div key={field.fieldName} className="space-y-1">
                        <label htmlFor={`registration-answer-${field.fieldName}`} className="text-xs font-semibold text-[color:var(--foreground)]">
                          {field.fieldLabel} {field.required && <span className="text-red-500">*</span>}
                        </label>
                        {field.fieldType === 'select' && field.options ? (
                          <select
                            id={`registration-answer-${field.fieldName}`}
                            required={field.required}
                            onChange={(e) =>
                              setCustomAnswers({ ...customAnswers, [field.fieldName]: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded border border-[var(--border)] bg-[var(--surface)] text-xs"
                          >
                            <option value="">{t('Select an option', 'पर्याय निवडा')}</option>
                            {field.options.map((opt: string) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={field.fieldType}
                            id={`registration-answer-${field.fieldName}`}
                            required={field.required}
                            onChange={(e) =>
                              setCustomAnswers({ ...customAnswers, [field.fieldName]: field.fieldType === 'checkbox' ? e.target.checked : e.target.value })
                            }
                            placeholder={field.fieldLabel}
                            className="w-full px-3 py-2 rounded border border-[var(--border)] bg-[var(--surface)] text-xs"
                          />
                        )}
                      </div>
                    ))}

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={registering}
                      className="civic-button civic-button-primary w-full text-xs"
                    >
                      {registering ? t('Registering…', 'नोंदणी करत आहोत…') : t('Confirm registration', 'नोंदणी निश्चित करा')}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
