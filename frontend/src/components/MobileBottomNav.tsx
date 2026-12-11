import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { getUserSlug, getUserHomePath } from '../services/api.js';
import { Compass, QrCode, User, Trophy, LayoutDashboard, PlusCircle, ScanLine, FileBadge2, Home } from 'lucide-react';

export const MobileBottomNav: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;
  const isOrganizer = user?.role === 'organizer';
  const isParticipant = user?.role === 'participant';
  const userSlug = getUserSlug(user);
  const participantBase = `/participants/${userSlug}`;

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#07152B]/95 backdrop-blur-md border-t border-slate-200 dark:border-[#0F528C]/40 px-3 py-1.5 transition-colors">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {isOrganizer ? (
          <>
            <Link
              to="/organizer/dashboard"
              className={`flex flex-col items-center py-1 px-2 text-[10px] font-medium transition-colors ${
                isActive('/organizer/dashboard')
                  ? 'text-[#11468C] dark:text-[#0798F2] font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <LayoutDashboard className="w-5 h-5 mb-0.5" />
              <span>Dashboard</span>
            </Link>

            <Link
              to="/organizer/events/new"
              className={`flex flex-col items-center py-1 px-2 text-[10px] font-medium transition-colors ${
                isActive('/organizer/events/new')
                  ? 'text-[#11468C] dark:text-[#0798F2] font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <PlusCircle className="w-5 h-5 mb-0.5 text-[#0798F2]" />
              <span>Add Event</span>
            </Link>

            <Link
              to="/organizer/scanner"
              className="flex flex-col items-center -mt-4 bg-emerald-600 text-white rounded-full p-2.5 shadow-lg shadow-emerald-600/30 active:scale-95 transition-transform"
            >
              <ScanLine className="w-6 h-6" />
              <span className="text-[9px] font-bold mt-0.5">Gate Scan</span>
            </Link>

            <Link
              to="/events"
              className={`flex flex-col items-center py-1 px-2 text-[10px] font-medium transition-colors ${
                isActive('/events')
                  ? 'text-[#11468C] dark:text-[#0798F2] font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Compass className="w-5 h-5 mb-0.5" />
              <span>Events</span>
            </Link>

            <Link
              to="/hackathons"
              className={`flex flex-col items-center py-1 px-2 text-[10px] font-medium transition-colors ${
                isActive('/hackathons')
                  ? 'text-[#11468C] dark:text-[#F2BC79] font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Trophy className="w-5 h-5 mb-0.5 text-amber-500" />
              <span>Hacks</span>
            </Link>
          </>
        ) : (
          <>
            <Link
              to="/"
              className={`flex flex-col items-center py-1 px-2 text-[10px] font-medium transition-colors ${
                isActive('/')
                  ? 'text-[#11468C] dark:text-[#0798F2] font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Home className="w-5 h-5 mb-0.5" />
              <span>Home</span>
            </Link>

            <Link
              to="/events"
              className={`flex flex-col items-center py-1 px-2 text-[10px] font-medium transition-colors ${
                isActive('/events')
                  ? 'text-[#11468C] dark:text-[#0798F2] font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Compass className="w-5 h-5 mb-0.5" />
              <span>Events</span>
            </Link>

            <Link
              to="/hackathons"
              className={`flex flex-col items-center py-1 px-2 text-[10px] font-medium transition-colors ${
                isActive('/hackathons')
                  ? 'text-[#11468C] dark:text-[#F2BC79] font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Trophy className="w-5 h-5 mb-0.5 text-amber-500" />
              <span>Hackathons</span>
            </Link>

            {isParticipant && (
              <>
                <Link
                  to={`${participantBase}/tickets`}
                  className={`flex flex-col items-center py-1 px-2 text-[10px] font-medium transition-colors ${
                    isActive(`${participantBase}/tickets`)
                      ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <QrCode className="w-5 h-5 mb-0.5 text-emerald-500" />
                  <span>QR Pass</span>
                </Link>

                <Link
                  to={`${participantBase}/certificates`}
                  className={`flex flex-col items-center py-1 px-2 text-[10px] font-medium transition-colors ${
                    isActive(`${participantBase}/certificates`)
                      ? 'text-[#11468C] dark:text-[#0798F2] font-bold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <FileBadge2 className="w-5 h-5 mb-0.5 text-[#0798F2]" />
                  <span>Certs</span>
                </Link>
              </>
            )}

            <Link
              to={user ? getUserHomePath(user) : '/login'}
              className={`flex flex-col items-center py-1 px-2 text-[10px] font-medium transition-colors ${
                isActive(getUserHomePath(user)) || isActive('/login')
                  ? 'text-[#11468C] dark:text-[#0798F2] font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <User className="w-5 h-5 mb-0.5" />
              <span>{user ? 'Hub' : 'Sign In'}</span>
            </Link>
          </>
        )}
      </div>
    </div>
  );
};
