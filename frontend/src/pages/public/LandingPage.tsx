import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { EventItem } from '../../types/index.js';
import { EventMap } from '../../components/EventMap.js';
import {
  Compass,
  QrCode,
  Award,
  Coins,
  MapPin,
  Calendar,
  Users,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const [featuredEvents, setFeaturedEvents] = useState<EventItem[]>([]);
  const [hackathons, setHackathons] = useState<EventItem[]>([]);
  const [meetups, setMeetups] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const [allRes, hackRes, evRes] = await Promise.all([
          api.getEvents({ dateFilter: 'all', sort: 'newest' }),
          api.getEvents({ eventType: 'hackathon', dateFilter: 'all', sort: 'newest' }),
          api.getEvents({ eventType: 'event', dateFilter: 'all', sort: 'newest' }),
        ]);
        if (allRes.success) setFeaturedEvents(allRes.events.slice(0, 6));
        if (hackRes.success) setHackathons(hackRes.events.slice(0, 3));
        if (evRes.success) setMeetups(evRes.events.slice(0, 3));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  return (
    <div className="space-y-20 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 md:pt-18 md:pb-24 border-b border-[#F2C4B3]/50 dark:border-[#0F528C]/40 bg-dot-grid bg-gradient-to-br from-[#F2C4B3]/20 via-[#FDF7F4] to-[#0798F2]/10 dark:from-[#11468C]/30 dark:via-[#07152B] dark:to-[#0F528C]/20">
        {/* Ambient Decorative Glows */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#0798F2]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#F2BC79]/25 blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          {/* Large Hero Logo Showcase */}
          <div className="flex items-center justify-center">
            <div className="p-3 sm:p-5 rounded-3xl bg-white shadow-xl shadow-[#11468C]/10 border border-[#F2C4B3]/60 dark:border-slate-700/80 inline-flex items-center justify-center">
              <img
                src="/logo.png"
                alt="NexusGate — Events, Hackathons & Verified Access"
                className="h-20 sm:h-28 md:h-32 w-auto object-contain"
              />
            </div>
          </div>

          {/* Top Hyperlocal Node Badge */}
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-[#11468C]/40 border border-[#0798F2]/30 text-[#11468C] dark:text-[#F2BC79] text-xs font-bold shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#0798F2]" />
              <span>From Connections to Creations • Student &amp; Builder Hub</span>
            </div>
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-[#11468C] dark:text-white max-w-4xl mx-auto leading-[1.12]">
            Discover What’s Happening Around You.{' '}
            <span className="font-editorial italic bg-gradient-to-r from-[#0F528C] via-[#0798F2] to-[#F2BC79] dark:from-[#0798F2] dark:via-[#F2BC79] dark:to-[#F2C4B3] bg-clip-text text-transparent">
              Engage, Attend, and Earn.
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            Real-time local meetups, tech hackathons, workshops, and summits. Receive tamper-proof QR tickets, verify attendance on-site, earn EventCoins, and collect official sponsor-branded certificates.
          </p>

          {/* CTA Buttons — Student-First Discovery */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              to="/events"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#11468C] to-[#0F528C] hover:from-[#0F528C] hover:to-[#0798F2] text-white font-bold text-base shadow-lg shadow-[#11468C]/25 transition-all"
            >
              <Compass className="w-5 h-5" />
              Explore Events
            </Link>

            <Link
              to="/hackathons"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#F2BC79] to-[#F2C4B3] hover:brightness-95 text-[#11468C] font-extrabold text-base shadow-lg shadow-[#F2BC79]/30 transition-all"
            >
              <Award className="w-5 h-5" />
              Explore Hackathons
            </Link>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400">
            Want to host a campus event or hackathon?{' '}
            <Link
              to="/login?redirect=/organizer/dashboard"
              className="font-bold text-[#0F528C] dark:text-[#0798F2] hover:underline inline-flex items-center gap-1"
            >
              Open Organizer Portal <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Platform Trust KPI Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-10 text-left">
            <div className="p-4 rounded-2xl bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border border-[#F2C4B3]/50 dark:border-slate-800 shadow-sm hover:-translate-y-0.5 transition-all">
              <div className="text-2xl font-extrabold text-[#11468C] dark:text-[#0798F2]">100%</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Verified Attendances</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border border-[#F2C4B3]/50 dark:border-slate-800 shadow-sm hover:-translate-y-0.5 transition-all">
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">Instant</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">QR Check-in & Audio Sync</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border border-[#F2C4B3]/50 dark:border-slate-800 shadow-sm hover:-translate-y-0.5 transition-all">
              <div className="text-2xl font-extrabold text-[#E5A353] dark:text-[#F2BC79]">+10 Coins</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Earned per Attendance</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border border-[#F2C4B3]/50 dark:border-slate-800 shadow-sm hover:-translate-y-0.5 transition-all">
              <div className="text-2xl font-extrabold text-[#0798F2]">AI + QR</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Sponsor Certificates</div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Hackathons Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">
              Build Sprints & Competitions
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Featured Hackathons
            </h2>
          </div>
          <Link
            to="/hackathons"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-600 dark:text-amber-400 hover:underline"
          >
            View all hackathons <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {hackathons.map((ev) => (
              <div
                key={ev._id}
                className="group flex flex-col rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-[#F2BC79] dark:hover:border-[#F2BC79] transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-[#11468C]/10 hover:-translate-y-1"
              >
                <div className="relative aspect-video overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={ev.coverImage}
                    alt={ev.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-amber-500/95 backdrop-blur-md text-white text-[10px] font-extrabold uppercase">
                    🏆 Hackathon
                  </div>
                  {ev.hackathonDetails?.prizePool && (
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-950/85 backdrop-blur-md text-amber-300 text-[10px] font-bold">
                      {ev.hackathonDetails.prizePool}
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Calendar className="w-3.5 h-3.5 text-amber-500" />
                      <span>{new Date(ev.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                      <span>•</span>
                      <MapPin className="w-3.5 h-3.5 text-red-500" />
                      <span className="truncate">{ev.venueName}</span>
                    </div>

                    <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 line-clamp-1 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                      {ev.title}
                    </h3>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {ev.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                        {ev.remainingSeats} spots
                      </span>{' '}
                      left
                    </div>

                    <Link
                      to={`/hackathons/${ev.slug}`}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-500 text-amber-700 dark:text-amber-300 hover:text-white text-xs font-bold transition-all"
                    >
                      Join Hackathon
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Upcoming Meetups & Events Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1">
              Meetups, Workshops & Summits
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Upcoming Community Events
            </h2>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            View all events <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {meetups.map((ev) => (
              <div
                key={ev._id}
                className="group flex flex-col rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-[#0798F2] dark:hover:border-[#0798F2] transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-[#11468C]/10 hover:-translate-y-1"
              >
                <div className="relative aspect-video overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={ev.coverImage}
                    alt={ev.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md text-white text-[11px] font-bold">
                    {ev.domain}
                  </div>
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-emerald-600/90 backdrop-blur-md text-white text-[11px] font-bold">
                    {ev.price === 0 ? 'FREE' : `₹${ev.price}`}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                      <span>{new Date(ev.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                      <span>•</span>
                      <MapPin className="w-3.5 h-3.5 text-red-500" />
                      <span className="truncate">{ev.venueName}</span>
                    </div>

                    <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {ev.title}
                    </h3>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {ev.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <span className={ev.remainingSeats <= 5 ? 'text-red-500 font-bold' : 'text-emerald-600 dark:text-emerald-400 font-bold'}>
                        {ev.remainingSeats} seats
                      </span>{' '}
                      remaining
                    </div>

                    <Link
                      to={`/events/${ev.slug}`}
                      className="px-3.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-600 text-indigo-600 dark:text-indigo-300 hover:text-white text-xs font-bold transition-all"
                    >
                      View Event
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Map Preview Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            OpenStreetMap Integration
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Explore Events on the Live Map
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Discover community gatherings, workshops, and hackathons happening right near your neighborhood.
          </p>
        </div>

        <EventMap events={featuredEvents} height="420px" />
      </section>

      {/* How It Works 4-Step Pipeline */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            End-to-End Workflow
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            How Elevate Works
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            From discovering events to unlocking milestone badges in 4 seamless steps.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-lg">
              1
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">Hyperlocal Discovery</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Filter by domains like AI/ML, Web Dev, Cybersecurity, or Hackathons. Search within custom distance radius on OpenStreetMap.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-lg">
              2
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">Secure Digital Ticket</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Register instantly. An opaque cryptographic QR token is generated and emailed to your inbox and stored in your profile passbook.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="w-12 h-12 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold text-lg">
              3
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">Instant QR Check-In</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Event staff scan your pass on-site. Server records exact timestamp, prevents duplicate scans, and increments verified attendance.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-lg">
              4
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">Coins & Certificates</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Get +10 EventCoins automatically credited, unlock milestone badges, and download your personalized PDF certificate.
            </p>
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-[#11468C] via-[#0F528C] to-[#0798F2] text-white p-8 sm:p-12 relative overflow-hidden shadow-xl shadow-[#11468C]/20">
          <div className="relative z-10 max-w-2xl space-y-4">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Ready to Join the Hyperlocal Movement?
            </h2>
            <p className="text-sky-100 text-sm sm:text-base leading-relaxed">
              Create your student profile in seconds, RSVP to upcoming meetups &amp; hackathons, and collect verified sponsor-branded certificates.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/signup"
                className="px-6 py-3 rounded-xl bg-[#F2BC79] hover:bg-[#F2C4B3] text-[#11468C] font-extrabold text-sm shadow-md transition-all"
              >
                Create Free Account
              </Link>
              <Link
                to="/hackathons"
                className="px-6 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm border border-white/30 transition-all"
              >
                Browse Hackathons
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
