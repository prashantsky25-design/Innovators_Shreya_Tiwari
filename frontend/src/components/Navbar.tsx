import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Award, Bell, ChevronDown, Coins, Compass, FileBadge2, LayoutDashboard, LogOut, Menu, Moon,
  Plus, QrCode, ScanLine, Settings, Sun, Trophy, X, type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useLocale } from '../context/LocaleContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { getUserHomePath, getUserSlug } from '../services/api.js';
import { LanguagePicker } from './LanguagePicker.js';

type NavItem = { to: string; label: string; Icon?: LucideIcon; aliases?: string[]; includeChildren?: boolean };
type NavMenu = 'site' | 'account';

function NavigationLinks({ items, pathname, close }: { items: NavItem[]; pathname: string; close?: () => void }) {
  return <ul className="site-nav-links">
    {items.map(({ to, label, Icon, aliases = [], includeChildren }) => {
      const paths = [to, ...aliases];
      const current = paths.includes(pathname) ? 'page' :
        includeChildren && paths.some((path) => pathname.startsWith(path + '/')) ? 'location' : undefined;
      return <li key={to}>
        <Link to={to} aria-current={current} onClick={close}>
          {Icon && <Icon size={16} aria-hidden="true" />}
          <span>{label}</span>
        </Link>
      </li>;
    })}
  </ul>;
}

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t } = useLocale();
  const navigate = useNavigate();
  const location = useLocation();
  const pathname = location.pathname.replace(/\/$/, '') || '/';
  const [menu, setMenu] = useState<{ name: NavMenu; locationKey: string } | null>(null);
  const [failedAvatar, setFailedAvatar] = useState('');
  const siteButton = useRef<HTMLButtonElement>(null);
  const sitePanel = useRef<HTMLElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const accountPanel = useRef<HTMLElement>(null);
  const openMenu = menu?.locationKey === location.key ? menu.name : undefined;
  const close = () => setMenu(null);
  const toggle = (name: NavMenu) => setMenu(openMenu === name ? null : { name, locationKey: location.key });

  useEffect(() => {
    setMenu((current) => current?.locationKey === location.key ? current : null);
  }, [location.key]);

  useEffect(() => {
    if (!openMenu) return;
    const button = openMenu === 'site' ? siteButton.current : accountButton.current;
    const panel = openMenu === 'site' ? sitePanel.current : accountPanel.current;
    const desktop = window.matchMedia('(min-width: 76rem)');
    const dismissOutside = ({ target }: Event) => {
      if (target instanceof Node && !button?.contains(target) && !panel?.contains(target)) setMenu(null);
    };
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setMenu(null);
      button?.focus();
    };
    const dismissOnResize = () => setMenu(null);
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    desktop.addEventListener('change', dismissOnResize);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('focusin', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
      desktop.removeEventListener('change', dismissOnResize);
    };
  }, [openMenu]);

  const organizer = user?.role === 'organizer';
  const participant = user?.role === 'participant';
  const admin = user?.role === 'admin';
  const participantPath = `/participants/${getUserSlug(user)}`;
  const workspace: NavItem = {
    to: getUserHomePath(user),
    aliases: [admin ? '/admin/dashboard' : organizer ? '/organizer/dashboard' : '/participant/dashboard'],
    label: admin ? t('Administration', 'प्रशासन') : t('Dashboard', 'कार्यक्षेत्र'),
    Icon: LayoutDashboard,
  };
  const browse: NavItem[] = [
    { to: '/events', label: t('Events', 'कार्यक्रम'), includeChildren: true },
    { to: '/hackathons', label: t('Hackathons', 'हॅकाथॉन'), includeChildren: true },
    ...(!organizer ? [{ to: '/leaderboard', label: t('Leaderboard', 'गुणतालिका') }] : []),
  ];
  const shortcuts: NavItem[] = organizer ? [
    { to: '/organizer/events/new', label: t('Add event', 'कार्यक्रम जोडा'), Icon: Plus },
    { to: '/organizer/scanner', label: t('Gate scanner', 'प्रवेश स्कॅनर'), Icon: ScanLine },
  ] : participant ? [
    { to: `${participantPath}/tickets`, aliases: ['/participant/tickets'], label: t('My QR pass', 'माझे QR प्रवेशपत्र'), Icon: QrCode },
    { to: `${participantPath}/certificates`, aliases: ['/participant/certificates'], label: t('Certificates', 'प्रमाणपत्रे'), Icon: FileBadge2 },
  ] : [];
  const accountLinks: NavItem[] = [
    { to: '/judging', label: t('Assigned assessments', 'नेमलेली परीक्षणे'), Icon: Award, includeChildren: true },
    ...(participant ? [
      { to: `${participantPath}/rewards`, aliases: ['/participant/rewards'], label: t('EventCoins & rewards', 'इव्हेंट कॉइन्स आणि बक्षिसे'), Icon: Coins },
      { to: `${participantPath}/profile`, aliases: ['/participant/profile'], label: t('Profile settings', 'प्रोफाइल सेटिंग्ज'), Icon: Settings },
    ] : []),
  ];
  const notifications: NavItem = {
    to: participant ? `${participantPath}/notifications` : '/participant/notifications',
    aliases: ['/participant/notifications'],
    label: t('Notifications', 'सूचना'),
    Icon: Bell,
  };
  const signOut = () => {
    close();
    logout();
    navigate('/');
  };

  return (
    <header className="civic-nav sticky top-0 z-50 w-full">
      <a className="civic-skip-link civic-button" href="#main-content">{t('Skip to content', 'मुख्य मजकुराकडे जा')}</a>
      <div className="site-nav-bar">
        <Link to="/" className="civic-wordmark" aria-label="NexusGate" onClick={close}>
          <img src="/favicon.svg?v=nexusgate" alt="" width={24} height={24} />
          NEXUSGATE<span aria-hidden="true">.</span>
        </Link>

        <nav className="site-nav-desktop" aria-label={t('Main navigation', 'मुख्य नेव्हिगेशन')}>
          <NavigationLinks items={browse} pathname={pathname} />
          {user && <div className="site-nav-shortcuts">
            <NavigationLinks items={[...(organizer || admin ? [workspace] : []), ...shortcuts]} pathname={pathname} />
          </div>}
        </nav>

        <div className="site-nav-tools">
          <div className="site-nav-language"><LanguagePicker /></div>
          <button type="button" onClick={toggleTheme} className="site-nav-icon" aria-label={t('Toggle theme', 'रंगसंगती बदला')} aria-pressed={theme === 'dark'}>
            {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>

          {user ? <>
            {participant && <Link className="site-nav-rewards" to={`${participantPath}/rewards`} aria-label={`${t('EventCoins balance', 'इव्हेंट कॉइन्स शिल्लक')} ${user.eventCoinsBalance ?? 0}`}>
              <Coins size={16} aria-hidden="true" /><span>{user.eventCoinsBalance ?? 0}</span>
            </Link>}
            <Link className="site-nav-icon site-nav-notifications" to={notifications.to} aria-label={notifications.label} aria-current={pathname === notifications.to || pathname === '/participant/notifications' ? 'page' : undefined}>
              <Bell size={18} aria-hidden="true" />
            </Link>
            <div className="site-nav-account">
              <button type="button" ref={accountButton} className="site-nav-account-toggle" aria-expanded={openMenu === 'account'}
                aria-controls="account-navigation" aria-label={`${t('Account', 'खाते')} · ${user.name}`} onClick={() => toggle('account')}>
                {user.avatarUrl && user.avatarUrl !== failedAvatar
                  ? <img src={user.avatarUrl} alt="" onError={() => setFailedAvatar(user.avatarUrl ?? '')} />
                  : <span className="site-nav-initial" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span>}
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              <nav id="account-navigation" ref={accountPanel} className="site-nav-account-panel" aria-label={t('Account navigation', 'खाते नेव्हिगेशन')} hidden={openMenu !== 'account'}>
                <p className="site-nav-account-name">{user.name}</p>
                <NavigationLinks items={[workspace, ...accountLinks]} pathname={pathname} close={close} />
                <button type="button" className="site-nav-signout" onClick={signOut}><LogOut size={16} aria-hidden="true" />{t('Sign out', 'बाहेर पडा')}</button>
              </nav>
            </div>
          </> : <div className="site-nav-auth">
              <Link className="site-nav-signin" to="/login" aria-current={pathname === '/login' ? 'page' : undefined}>{t('Sign in', 'प्रवेश करा')}</Link>
              <Link className="civic-button civic-button-primary" to="/signup" aria-current={pathname === '/signup' ? 'page' : undefined}>{t('Join free', 'मोफत नोंदणी')}</Link>
          </div>}

          <button type="button" ref={siteButton} className="site-nav-icon site-nav-menu-toggle" aria-label={t('Toggle menu', 'मेनू उघडा किंवा बंद करा')}
            aria-expanded={openMenu === 'site'} aria-controls="site-menu" onClick={() => toggle('site')}>
            {openMenu === 'site' ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <nav id="site-menu" ref={sitePanel} className="site-nav-panel" aria-label={t('Site menu', 'साइट मेनू')} hidden={openMenu !== 'site'}>
        <div className="site-nav-panel-inner">
          <section>
            <h2>{t('Explore', 'शोधा')}</h2>
            <NavigationLinks items={[{ to: '/', label: t('Home', 'मुखपृष्ठ') }, ...browse]} pathname={pathname} close={close} />
          </section>
          {user && <section>
            <h2>{t('Workspace', 'कार्यक्षेत्र')}</h2>
            <NavigationLinks items={[workspace, ...shortcuts, notifications, ...accountLinks]} pathname={pathname} close={close} />
          </section>}
          <div className="site-nav-panel-footer">
            <LanguagePicker />
            {user ? <button type="button" className="site-nav-signout" onClick={signOut}><LogOut size={16} aria-hidden="true" />{t('Sign out', 'बाहेर पडा')}</button> :
              <div className="civic-actions">
                <Link className="civic-button" to="/login" onClick={close}>{t('Sign in', 'प्रवेश करा')}</Link>
                <Link className="civic-button civic-button-primary" to="/signup" onClick={close}>{t('Join free', 'मोफत नोंदणी')}</Link>
              </div>}
          </div>
        </div>
      </nav>
    </header>
  );
}
