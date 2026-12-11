import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { getUserSlug, getUserHomePath } from '../services/api.js';
import {
  Compass,
  Trophy,
  Award,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  QrCode,
  Coins,
  LogOut,
  User as UserIcon,
  FileBadge2,
  PlusCircle,
  LayoutDashboard,
  ScanLine,
  Home,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path;
  const isOrganizer = user?.role === 'organizer';
  const isParticipant = user?.role === 'participant';
  const userSlug = getUserSlug(user);
  const participantBase = `/participants/${userSlug}`;
  const organizerBase = `/organizer/${userSlug}`;

  const navLinkClass = (path: string, accent = 'navy') => {
    const activeColors =
      accent === 'amber'
        ? 'bg-[#F2BC79]/25 dark:bg-[#F2BC79]/15 text-[#11468C] dark:text-[#F2BC79] font-bold border border-[#F2BC79]/50'
        : accent === 'emerald'
        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800'
        : 'bg-[#0798F2]/12 dark:bg-[#0798F2]/20 text-[#11468C] dark:text-[#0798F2] font-bold border border-[#0798F2]/30';
    return `flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-xl text-xs lg:text-sm whitespace-nowrap shrink-0 transition-all ${
      isActive(path)
        ? activeColors
        : 'text-slate-600 dark:text-slate-300 hover:text-[#11468C] dark:hover:text-[#0798F2] hover:bg-[#F2C4B3]/15 dark:hover:bg-slate-800/70 font-medium border border-transparent'
    }`;
  };

  return (
    <nav className="sticky top-0 z-40 w-full backdrop-blur-xl bg-white/92 dark:bg-[#07152B]/92 border-b border-slate-200/80 dark:border-[#0F528C]/40 transition-colors">
      <div className="h-1 w-full bg-gradient-to-r from-[#11468C] via-[#0798F2] to-[#F2BC79]" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18 gap-2 sm:gap-4">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2 group py-1 shrink-0">
            <div className="h-10 sm:h-12 px-2.5 py-1 rounded-xl bg-white shadow-sm border border-slate-200/90 flex items-center justify-center group-hover:scale-[1.03] transition-transform">
              <img
                src="/logo.png"
                alt="NexusGate — Events, Hackathons & Verified Access"
                className="h-7 sm:h-9 w-auto object-contain"
              />
            </div>
          </Link>

          {/* Desktop Role-Aware Navigation Links */}
          <div className="hidden md:flex items-center gap-1 bg-slate-50/90 dark:bg-slate-900/80 px-1.5 py-1.5 rounded-2xl border border-slate-200/70 dark:border-slate-800 overflow-x-auto max-w-full scrollbar-none">
            <Link to="/" className={navLinkClass('/')}>
              <Home className="w-4 h-4 text-[#11468C] dark:text-[#0798F2]" />
              Home
            </Link>

            {isOrganizer ? (
              <>
                <Link to={organizerBase} className={navLinkClass(organizerBase)}>
                  <LayoutDashboard className="w-4 h-4 text-[#0798F2]" />
                  Dashboard
                </Link>

                <Link to="/organizer/events/new" className={navLinkClass('/organizer/events/new')}>
                  <PlusCircle className="w-4 h-4 text-[#11468C] dark:text-[#F2BC79]" />
                  Add Event
                </Link>

                <Link to="/organizer/scanner" className={navLinkClass('/organizer/scanner', 'emerald')}>
                  <ScanLine className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Gate Scanner
                </Link>

                <Link to="/events" className={navLinkClass('/events')}>
                  <Compass className="w-4 h-4 text-[#0F528C] dark:text-[#0798F2]" />
                  Events
                </Link>

                <Link to="/hackathons" className={navLinkClass('/hackathons', 'amber')}>
                  <Trophy className="w-4 h-4 text-amber-500" />
                  Hackathons
                </Link>
              </>
            ) : (
              <>
                <Link to="/events" className={navLinkClass('/events')}>
                  <Compass className="w-4 h-4 text-[#0798F2]" />
                  Events
                </Link>

                <Link to="/hackathons" className={navLinkClass('/hackathons', 'amber')}>
                  <Trophy className="w-4 h-4 text-amber-500" />
                  Hackathons
                </Link>

                {isParticipant && (
                  <>
                    <Link to={`${participantBase}/tickets`} className={navLinkClass(`${participantBase}/tickets`, 'emerald')}>
                      <QrCode className="w-4 h-4 text-emerald-500" />
                      My QR Pass
                    </Link>

                    <Link to={`${participantBase}/certificates`} className={navLinkClass(`${participantBase}/certificates`)}>
                      <FileBadge2 className="w-4 h-4 text-[#0798F2]" />
                      Certificates
                    </Link>
                  </>
                )}

                <Link to="/leaderboard" className={navLinkClass('/leaderboard')}>
                  <Award className="w-4 h-4 text-[#F2BC79]" />
                  Leaderboard
                </Link>
              </>
            )}
          </div>

          {/* Right Action Icons & Auth Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-[#11468C]" />
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                {isParticipant && (
                  <Link
                    to="/participant/rewards"
                    className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#FDF7F4] dark:bg-[#F2BC79]/15 border border-[#F2BC79]/60 text-[#11468C] dark:text-[#F2BC79] text-xs font-bold shadow-2xs"
                    title="EventCoins Balance"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#E5A353]" />
                    <span>{user.eventCoinsBalance}</span>
                  </Link>
                )}

                <Link
                  to="/participant/notifications"
                  aria-label="Notifications"
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                </Link>

                <Link
                  to={getUserHomePath(user)}
                  className="flex items-center gap-2 p-1 sm:pl-2.5 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-[#0798F2] transition-colors"
                >
                  <div className="text-left hidden lg:block pr-1">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                      {user.name}
                    </div>
                    <div className="text-[10px] text-[#0F528C] dark:text-[#0798F2] font-semibold capitalize">
                      {isOrganizer ? 'Organizer' : 'Participant'}
                    </div>
                  </div>
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[#11468C] text-white flex items-center justify-center font-bold text-xs">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </Link>

                <button
                  onClick={handleLogout}
                  title="Sign Out"
                  aria-label="Sign out"
                  className="hidden sm:block p-2 text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#11468C] dark:text-slate-200 hover:text-[#0798F2] transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#11468C] to-[#0F528C] hover:from-[#0F528C] hover:to-[#0798F2] rounded-xl shadow-md shadow-[#11468C]/20 transition-all"
                >
                  Join Free
                </Link>
              </div>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
              className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu (Role-Aware) */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-2 pb-6 space-y-2.5">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Home className="w-5 h-5 text-[#11468C] dark:text-[#0798F2]" />
            Home
          </Link>
          {isOrganizer ? (
            <>
              <Link
                to="/organizer/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-[#11468C] dark:text-[#0798F2] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <LayoutDashboard className="w-5 h-5" />
                Organizer Dashboard
              </Link>
              <Link
                to="/organizer/events/new"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <PlusCircle className="w-5 h-5 text-[#0798F2]" />
                Add Event / Hackathon
              </Link>
              <Link
                to="/organizer/scanner"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-800"
              >
                <ScanLine className="w-5 h-5" />
                Gate QR Scanner
              </Link>
              <Link
                to="/events"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Compass className="w-5 h-5 text-[#0F528C]" />
                Browse Events
              </Link>
              <Link
                to="/hackathons"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Trophy className="w-5 h-5 text-amber-500" />
                Browse Hackathons
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/events"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Compass className="w-5 h-5 text-[#0798F2]" />
                Explore Events
              </Link>
              <Link
                to="/hackathons"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Trophy className="w-5 h-5 text-amber-500" />
                Explore Hackathons
              </Link>
              <Link
                to="/leaderboard"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Award className="w-5 h-5 text-[#E5A353]" />
                Leaderboard
              </Link>

              {isParticipant && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                  <Link
                    to="/participant/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-[#11468C] dark:text-[#0798F2] hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <UserIcon className="w-5 h-5" />
                    Participant Hub
                  </Link>
                  <Link
                    to="/participant/tickets"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <QrCode className="w-5 h-5 text-emerald-500" />
                    My Gate QR Pass
                  </Link>
                  <Link
                    to="/participant/certificates"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <FileBadge2 className="w-5 h-5 text-[#0798F2]" />
                    My Certificates
                  </Link>
                  <Link
                    to="/participant/rewards"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Coins className="w-5 h-5 text-[#E5A353]" />
                    EventCoins ({user.eventCoinsBalance})
                  </Link>
                </div>
              )}
            </>
          )}

          {user && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              <LogOut className="w-5 h-5" />
              Sign Out
            </button>
          )}
        </div>
      )}
    </nav>
  );
};
