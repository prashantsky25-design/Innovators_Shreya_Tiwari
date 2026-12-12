import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { useLocale } from '../context/LocaleContext.js';

export function Footer() {
  const { user } = useAuth();
  const { t } = useLocale();
  const hostPath = user?.role === 'organizer' || user?.role === 'admin'
    ? '/organizer/dashboard'
    : '/login?redirect=/organizer/dashboard';

  return (
    <footer className="civic-footer">
      <div className="civic-container">
        <Link to="/" className="civic-wordmark" aria-label="NexusGate">
          <img src="/favicon.svg?v=nexusgate" alt="" width={24} height={24} />
          NEXUSGATE<span aria-hidden="true">.</span>
        </Link>
        <nav className="civic-actions" aria-label={t('Footer', 'तळभाग')}>
          <Link to="/events" className="civic-text-link">{t('Events', 'कार्यक्रम')}</Link>
          <Link to="/hackathons" className="civic-text-link">{t('Hackathons', 'हॅकाथॉन')}</Link>
          <Link to="/leaderboard" className="civic-text-link">{t('Leaderboard', 'गुणतालिका')}</Link>
          {user && <Link to="/judging" className="civic-text-link">{t('Assigned assessments', 'सोपवलेली परीक्षणे')}</Link>}
          {user && <Link to="/privacy" className="civic-text-link">{t('Privacy', 'गोपनीयता')}</Link>}
          {(user?.role === 'organizer' || user?.role === 'admin') &&
            <Link to="/organizer/integrations/university" className="civic-text-link">{t('University integration', 'विद्यापीठ जोडणी')}</Link>}
          <Link to={hostPath} className="civic-text-link">{t('Organizers', 'आयोजक')}</Link>
        </nav>
      </div>
    </footer>
  );
}
