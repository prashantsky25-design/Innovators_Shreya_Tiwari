import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, getAuthRedirect, getUserHomePath } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.js';
import { useLocale } from '../../context/LocaleContext.js';
import { GoogleSignInButton } from '../../components/GoogleSignInButton.js';

export function Login() {
  const { t } = useLocale();
  const { login } = useAuth();
  const navigate = useNavigate();
  const redirect = getAuthRedirect();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const [devToken, setDevToken] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => () => dialog.current?.close(), []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailed(false);
    try {
      const result = await api.login({ email, password });
      login(result.token, result.user);
      navigate(redirect ?? getUserHomePath(result.user));
    } catch { setFailed(true); }
    finally { setBusy(false); }
  };

  async function reset(event: FormEvent) {
    event.preventDefault();
    setResetStatus('sending');
    try {
      const result = await api.forgotPassword({ email: resetEmail });
      setDevToken(result.devResetToken ?? '');
      setResetStatus('sent');
    } catch { setResetStatus('failed'); }
  }

  return <div className="civic-container civic-workspace max-w-xl">
    <h1>{t('Sign in to NexusGate', 'NexusGate मध्ये प्रवेश करा')}</h1>
    <section className="civic-submission">
      <form className="civic-form" onSubmit={submit}>
        <label className="civic-field"><span>{t('Email address', 'ईमेल पत्ता')}</span>
          <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="civic-field"><span>{t('Password', 'पासवर्ड')}</span>
          <input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        {failed && <p role="alert">{t('Sign-in failed. Check your email and password and try again.', 'प्रवेश अयशस्वी झाला. ईमेल आणि पासवर्ड तपासून पुन्हा प्रयत्न करा.')}</p>}
        <div className="civic-actions">
          <button className="civic-button civic-button-primary" disabled={busy}>{busy ? t('Signing in…', 'प्रवेश करत आहोत…') : t('Sign in', 'प्रवेश करा')}</button>
          <button type="button" className="civic-button" onClick={() => {
            setResetEmail(email); setResetStatus('idle'); setDevToken(''); dialog.current?.showModal();
          }}>{t('Forgot password?', 'पासवर्ड विसरलात?')}</button>
        </div>
      </form>
      <GoogleSignInButton />
      <Link to={redirect ? `/signup?redirect=${encodeURIComponent(redirect)}` : '/signup'} className="civic-text-link">
        {t('Create an account', 'खाते तयार करा')}
      </Link>
      {import.meta.env.DEV && <details><summary>{t('Demo accounts', 'प्रात्यक्षिक खाती')}</summary>
        <div className="civic-actions mt-2">
          {(['participant', 'organizer'] as const).map((role) => <button key={role} type="button" className="civic-button" onClick={() => {
            setEmail(`${role}@eventsphere.io`);
            setPassword('Password123!');
          }}>{role === 'participant' ? t('Student demo', 'विद्यार्थी प्रात्यक्षिक') : t('Organizer demo', 'आयोजक प्रात्यक्षिक')}</button>)}
        </div>
      </details>}
    </section>
    <dialog ref={dialog} className="civic-submission civic-dialog" aria-labelledby="reset-heading">
      <h2 id="reset-heading">{t('Reset your password', 'पासवर्ड बदला')}</h2>
      {resetStatus === 'sent' ? <>
        <p role="status">{t('If an account exists, a reset link has been sent.', 'खाते अस्तित्वात असल्यास पासवर्ड बदलण्याची लिंक पाठवली आहे.')}</p>
        {devToken && <Link className="civic-text-link" to={`/reset-password?token=${encodeURIComponent(devToken)}&email=${encodeURIComponent(resetEmail)}`}>{t('Open local reset link', 'स्थानिक पासवर्ड लिंक उघडा')}</Link>}
      </> : <form className="civic-form" onSubmit={reset}>
        <label className="civic-field"><span>{t('Account email', 'खात्याचा ईमेल')}</span>
          <input type="email" required value={resetEmail} onChange={(event) => setResetEmail(event.target.value)} />
        </label>
        {resetStatus === 'failed' && <p role="alert">{t('The reset request could not be sent.', 'पासवर्ड बदलण्याची विनंती पाठवता आली नाही.')}</p>}
        <button className="civic-button civic-button-primary" disabled={resetStatus === 'sending'}>{t('Send reset link', 'पासवर्ड बदलण्याची लिंक पाठवा')}</button>
      </form>}
      <button className="civic-button" type="button" onClick={() => dialog.current?.close()}>{t('Close', 'बंद करा')}</button>
    </dialog>
  </div>;
}
