import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { Mail, MapPin, Calendar, Clock, Globe } from 'lucide-react';

export const Footer: React.FC = () => {
  const { user } = useAuth();
  const hostTarget =
    user?.role === 'organizer' || user?.role === 'admin'
      ? '/organizer/dashboard'
      : '/login?redirect=/organizer/dashboard';

  return (
    <footer className="bg-[#FDF7F4] dark:bg-[#07152B] border-t border-[#F2C4B3]/60 dark:border-[#0F528C]/40 transition-colors pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Column 1: Brand & Socials */}
          <div className="md:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center">
              <div className="h-12 px-3 py-1.5 rounded-2xl bg-white shadow-xs border border-[#F2C4B3]/70 dark:border-slate-700 flex items-center justify-center">
                <img
                  src="/logo.png"
                  alt="NexusGate — Events, Hackathons & Verified Access"
                  className="h-9 w-auto object-contain"
                />
              </div>
            </Link>

            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#11468C] dark:text-[#F2BC79]">
              NEXUSGATE · HYPERLOCAL STUDENT &amp; BUILDER HUB
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-xs">
              Empowering students, developers, and campus communities to discover hackathons, attend local meetups, and earn sponsor-branded verified certificates.
            </p>

            {/* Circular Social Icons */}
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="#social-instagram"
                aria-label="Instagram"
                onClick={(e) => e.preventDefault()}
                className="w-9 h-9 rounded-full bg-white dark:bg-slate-900 border border-[#E8DFD3] dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:border-rose-300 transition-colors shadow-2xs"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href="https://www.linkedin.com/in/prashant-sk-yadav"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn — Prashant Yadav"
                className="w-9 h-9 rounded-full bg-white dark:bg-slate-900 border border-[#E8DFD3] dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#0798F2] hover:border-[#0798F2] transition-colors shadow-2xs"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect width="4" height="12" x="2" y="9" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
              <a
                href="#social-twitter"
                aria-label="Twitter"
                onClick={(e) => e.preventDefault()}
                className="w-9 h-9 rounded-full bg-white dark:bg-slate-900 border border-[#E8DFD3] dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-sky-500 hover:border-sky-300 transition-colors shadow-2xs"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
                </svg>
              </a>
              <a
                href="#social-web"
                aria-label="Website"
                onClick={(e) => e.preventDefault()}
                className="w-9 h-9 rounded-full bg-white dark:bg-slate-900 border border-[#E8DFD3] dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-emerald-600 hover:border-emerald-300 transition-colors shadow-2xs"
              >
                <Globe className="w-4 h-4" />
              </a>
            </div>

            <div className="pt-3 border-t border-[#E8DFD3] dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
              Built for Students, Campus Communities &amp; Innovators
              <br />
              <span className="text-[10px] text-slate-400">From Connections to Creations</span>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="font-serif text-sm font-bold text-[#11468C] dark:text-slate-100 flex items-center gap-1.5">
              Quick Links
              <span className="w-1.5 h-1.5 rounded-full bg-[#0798F2] inline-block" />
            </h4>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link to="/" className="hover:text-[#0798F2] transition-colors">Home</Link></li>
              <li><Link to="/events" className="hover:text-[#0798F2] transition-colors">Events &amp; Meetups</Link></li>
              <li><Link to="/hackathons" className="hover:text-[#0798F2] transition-colors">Hackathons</Link></li>
              <li><Link to="/leaderboard" className="hover:text-[#0798F2] transition-colors">Leaderboard</Link></li>
              <li><Link to="/participant/rewards" className="hover:text-[#0798F2] transition-colors">EventCoins &amp; Badges</Link></li>
            </ul>
          </div>

          {/* Column 3: Participate */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="font-serif text-sm font-bold text-[#11468C] dark:text-slate-100 flex items-center gap-1.5">
              Participate
              <span className="w-1.5 h-1.5 rounded-full bg-[#F2BC79] inline-block" />
            </h4>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link to="/signup" className="hover:text-[#0798F2] transition-colors">Register as Student</Link></li>
              <li><Link to="/login" className="hover:text-[#0798F2] transition-colors">Login / Sign In</Link></li>
              <li><Link to="/participant/tickets" className="hover:text-[#0798F2] transition-colors">My QR Passes</Link></li>
              <li><Link to="/participant/certificates" className="hover:text-[#0798F2] transition-colors">My Certificates</Link></li>
              <li className="pt-1">
                <Link
                  to={hostTarget}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#11468C] dark:text-[#F2BC79] hover:text-[#0798F2] hover:underline"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0798F2] inline-block" />
                  Want to host an event? Organizer Portal →
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Live Hub Card */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="font-serif text-sm font-bold text-[#11468C] dark:text-slate-100 flex items-center gap-1.5">
              Contact
              <span className="w-1.5 h-1.5 rounded-full bg-[#0798F2] inline-block" />
            </h4>
            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#0798F2] shrink-0" />
                <span>hello@nexusgate.io</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#0F528C] dark:text-[#F2BC79] shrink-0" />
                <span>Hyperlocal Campus &amp; Tech Network</span>
              </div>
            </div>

            {/* Highlight Card matching reference */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-[#F2C4B3]/70 dark:border-[#0F528C]/40 shadow-xs space-y-2">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#11468C] dark:text-slate-200">
                <Calendar className="w-3.5 h-3.5 text-[#0798F2]" />
                <span>LIVE SEASON 2026</span>
              </div>
              <div className="text-xs font-extrabold text-[#0F528C] dark:text-[#F2BC79]">
                Hackathons &amp; Campus Meetups
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Instant QR Tickets • AI Sponsor Certificates
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F2BC79]/25 dark:bg-[#F2BC79]/15 border border-[#F2BC79]/50 text-[10px] font-bold text-[#11468C] dark:text-[#F2BC79]">
                <Clock className="w-3 h-3" />
                <span>Open to Students • Verified</span>
              </div>
            </div>
          </div>
        </div>

        {/* Developer Attribution Bar */}
        <div className="mt-10 pt-5 border-t border-[#E8DFD3] dark:border-slate-800 text-center text-xs text-slate-600 dark:text-slate-400">
          Developed by :{' '}
          <a
            href="https://www.linkedin.com/in/prashant-sk-yadav"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-[#11468C] dark:text-[#F2BC79] hover:text-[#0798F2] hover:underline"
          >
            Prashant Yadav
          </a>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-4 pt-4 border-t border-[#E8DFD3]/70 dark:border-slate-800/70 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500 dark:text-slate-400">
          <div>
            © {new Date().getFullYear()} NexusGate | Hyperlocal Student &amp; Builder Community. All rights reserved.
          </div>
          <div className="flex items-center gap-4">
            <span>Privacy Policy</span>
            <span>•</span>
            <span>Terms &amp; Conditions</span>
            <span>•</span>
            <span>Code of Conduct</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
