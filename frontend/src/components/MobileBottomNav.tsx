import { NavLink } from 'react-router-dom';
import { Compass, QrCode, User, Trophy, LayoutDashboard, PlusCircle, ScanLine, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useLocale } from '../context/LocaleContext.js';
import { getUserSlug, getUserHomePath } from '../services/api.js';

export function MobileBottomNav() {
  const { user } = useAuth();
  const { t } = useLocale();
  const participant = `/participants/${getUserSlug(user)}`;
  const events = { path: '/events', label: t('Events', 'कार्यक्रम'), Icon: Compass };
  const hackathons = { path: '/hackathons', label: t('Hackathons', 'हॅकाथॉन'), Icon: Trophy };
  const links = user?.role === 'organizer' ? [
    { path: getUserHomePath(user), label: t('Dashboard', 'कार्यक्षेत्र'), Icon: LayoutDashboard },
    { path: '/organizer/events/new', label: t('Add event', 'कार्यक्रम जोडा'), Icon: PlusCircle },
    { path: '/organizer/scanner', label: t('Gate scan', 'प्रवेश स्कॅन'), Icon: ScanLine },
    events,
    hackathons,
  ] : [
    { path: '/', label: t('Home', 'मुखपृष्ठ'), Icon: Home },
    events,
    hackathons,
    ...(user?.role === 'participant' ? [
      { path: `${participant}/tickets`, label: t('QR pass', 'QR प्रवेशपत्र'), Icon: QrCode },
    ] : []),
    { path: user ? getUserHomePath(user) : '/login', label: user ? t('Workspace', 'कार्यक्षेत्र') : t('Sign in', 'प्रवेश करा'), Icon: User },
  ];

  return (
    <nav className="civic-bottom-nav md:hidden" aria-label={t('Quick navigation', 'जलद नेव्हिगेशन')}>
      {links.map(({ path, label, Icon }) => (
        <NavLink key={path} to={path} end={!['/events', '/hackathons'].includes(path)}>
          <Icon size={18} aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
