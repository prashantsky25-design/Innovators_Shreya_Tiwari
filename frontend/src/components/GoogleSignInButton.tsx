import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, getUserHomePath, getAuthRedirect } from '../services/api.js';
import { useAuth } from '../context/AuthContext.js';
import { useLocale } from '../context/LocaleContext.js';
import { signInWithFirebaseGoogle, isFirebaseConfigured } from '../services/firebase.js';

interface GoogleIdentity {
  accounts: { id: {
    initialize: (config: { client_id: string; callback: (result: { credential?: string }) => void }) => void;
    prompt: () => void;
  } };
}

function googleIdentity() {
  return (window as Window & { google?: GoogleIdentity }).google?.accounts.id;
}

export function GoogleSignInButton({ role = 'participant' }: { role?: 'participant' | 'organizer' }) {
  const { login } = useAuth();
  const { t } = useLocale();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  async function finish(credential: string) {
    setBusy(true);
    setFailed(false);
    try {
      const result = await api.googleAuth({ credential, role });
      login(result.token, result.user);
      navigate(getAuthRedirect() ?? getUserHomePath(result.user));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!isFirebaseConfigured && clientId) {
      googleIdentity()?.initialize({ client_id: clientId, callback: ({ credential }) => {
        if (credential) void finish(credential);
      } });
    }
  }, [clientId, role]);

  if (!isFirebaseConfigured && !clientId) return null;
  return <div>
    <button type="button" className="civic-button" disabled={busy} onClick={async () => {
      if (!isFirebaseConfigured) {
        const google = googleIdentity();
        if (google) google.prompt();
        else setFailed(true);
        return;
      }
      setBusy(true);
      setFailed(false);
      try {
        const result = await signInWithFirebaseGoogle();
        if (!result.success || !result.idToken) setFailed(true);
        else await finish(result.idToken);
      } finally { setBusy(false); }
    }}>{busy ? t('Signing in…', 'प्रवेश करत आहोत…') : t('Continue with Google', 'Google सह पुढे जा')}</button>
    {failed && <p role="alert">{t('Google sign-in failed. Try again or use email sign-in.', 'Google प्रवेश अयशस्वी झाला. पुन्हा प्रयत्न करा किंवा ईमेल वापरा.')}</p>}
  </div>;
}
