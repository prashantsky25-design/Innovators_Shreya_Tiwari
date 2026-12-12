import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, getAuthRedirect, getUserHomePath } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.js';
import { useLocale } from '../../context/LocaleContext.js';
import { GoogleSignInButton } from '../../components/GoogleSignInButton.js';

export function Signup() {
  const { t } = useLocale();
  const { login } = useAuth();
  const navigate = useNavigate();
  const redirect = getAuthRedirect();
  const [role, setRole] = useState<'participant' | 'organizer'>('participant');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [organization, setOrganization] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailed(false);
    try {
      const result = await api.register({ name, email, password, role, organization });
      login(result.token, result.user);
      navigate(redirect ?? getUserHomePath(result.user));
    } catch { setFailed(true); }
    finally { setBusy(false); }
  };

  return <div className="civic-container civic-workspace max-w-xl">
    <h1>{t('Create your account', 'तुमचे खाते तयार करा')}</h1>
    <section className="civic-submission">
      <form className="civic-form" onSubmit={submit}>
        <label className="civic-field"><span>{t('Account type', 'खात्याचा प्रकार')}</span><select value={role} onChange={(event) => setRole(event.target.value === 'organizer' ? 'organizer' : 'participant')}>
          <option value="participant">{t('Participant', 'सहभागी')}</option>
          <option value="organizer">{t('Organizer', 'आयोजक')}</option>
        </select></label>
        <label className="civic-field"><span>{t('Full name', 'पूर्ण नाव')}</span><input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label className="civic-field"><span>{t('Email address', 'ईमेल पत्ता')}</span><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label className="civic-field"><span>{t('College or organization (optional)', 'महाविद्यालय किंवा संस्था (ऐच्छिक)')}</span><input value={organization} autoComplete="organization" onChange={(event) => setOrganization(event.target.value)} /></label>
        <label className="civic-field"><span>{t('Password (at least 6 characters)', 'पासवर्ड (किमान ६ अक्षरे)')}</span><input type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        {failed && <p role="alert">{t('Your account could not be created. Check the details or sign in if you already have an account.', 'खाते तयार झाले नाही. माहिती तपासा किंवा आधीच खाते असल्यास प्रवेश करा.')}</p>}
        <button className="civic-button civic-button-primary" disabled={busy}>{busy ? t('Creating account…', 'खाते तयार करत आहोत…') : t('Create account', 'खाते तयार करा')}</button>
      </form>
      <GoogleSignInButton role={role} />
      <Link to={redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login'} className="civic-text-link">{t('Sign in to an existing account', 'विद्यमान खात्यात प्रवेश करा')}</Link>
    </section>
  </div>;
}
