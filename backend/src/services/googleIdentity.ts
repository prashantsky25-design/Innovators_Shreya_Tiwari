import jwt, { JwtPayload } from 'jsonwebtoken';
import { config } from '../config/env.js';

interface IdentityPayload extends JwtPayload {
  email?: string;
  email_verified?: boolean;
  name?: string;
  given_name?: string;
  picture?: string;
  hd?: string;
  auth_time?: number;
  firebase?: { sign_in_provider?: string; identities?: Record<string, string[]> };
}

const firebaseCertificates = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const googleCertificates = 'https://www.googleapis.com/oauth2/v1/certs';
const cache = new Map<string, { validUntil: number; certificates: Promise<Record<string, string>> }>();

async function publicKey(endpoint: string, kid: string) {
  let entry = cache.get(endpoint);
  if (!entry || entry.validUntil <= Date.now()) {
    const next = {
      validUntil: Date.now() + 10000,
      certificates: fetch(endpoint, { redirect: 'error', signal: AbortSignal.timeout(8000) }).then(async (response) => {
        if (!response.ok) throw new Error('Signing keys unavailable.');
        const certificates = await response.json() as Record<string, string>;
        const seconds = Number(response.headers.get('Cache-Control')?.match(/max-age=(\d+)/i)?.[1] ?? 0);
        next.validUntil = Date.now() + Math.min(seconds, 86400) * 1000;
        return certificates;
      }),
    };
    cache.set(endpoint, next);
    entry = next;
  }
  const certificates = await entry.certificates;
  const certificate = Object.hasOwn(certificates, kid) && certificates[kid];
  if (typeof certificate !== 'string') throw new Error('Unrecognized signing key.');
  return certificate;
}

export async function verifyGoogleIdentity(credential: unknown) {
  if (typeof credential !== 'string' || credential.length > 12000) throw new Error('A verified ID token is required.');
  const parsed = jwt.decode(credential, { complete: true });
  if (!parsed || parsed.header.alg !== 'RS256' || typeof parsed.header.kid !== 'string' || typeof parsed.payload === 'string') {
    throw new Error('Invalid ID token.');
  }
  const firebaseIssuer = `https://securetoken.google.com/${config.firebaseProjectId}`;
  const firebase = Boolean(config.firebaseProjectId && parsed.payload.iss === firebaseIssuer);
  const audience = firebase ? config.firebaseProjectId : config.googleClientId;
  if (!audience) throw new Error('Google sign-in is not configured for this token.');
  const issuers = firebase ? [firebaseIssuer] : ['https://accounts.google.com', 'accounts.google.com'];
  if (!issuers.includes(parsed.payload.iss)) throw new Error('Invalid token issuer.');
  const certificate = await publicKey(firebase ? firebaseCertificates : googleCertificates, parsed.header.kid);
  const claims = jwt.verify(credential, certificate, { algorithms: ['RS256'], issuer: issuers as [string, ...string[]], audience }) as IdentityPayload;
  const now = Date.now() / 1000;
  const validIssuedAt = Number.isFinite(claims.iat) && claims.iat <= now;
  const validAuthTime = !firebase || (Number.isFinite(claims.auth_time) && claims.auth_time <= now);
  const validProvider = !firebase || claims.firebase?.sign_in_provider === 'google.com';
  if (!Number.isFinite(claims.exp) || !validIssuedAt || !validAuthTime || !validProvider ||
      !claims.sub || claims.sub.length > 128 || claims.email_verified !== true || typeof claims.email !== 'string') {
    throw new Error('A verified Google account is required.');
  }
  const googleId = firebase ? claims.firebase.identities?.['google.com']?.[0] : claims.sub;
  if (!googleId || typeof googleId !== 'string') throw new Error('No verified Google identity.');
  const email = claims.email.toLowerCase().trim();
  return {
    email, name: claims.name || claims.given_name, avatar: claims.picture, googleId,
    firebaseUid: firebase ? claims.sub : undefined,
    authoritative: email.endsWith('@gmail.com') || (!firebase && typeof claims.hd === 'string' && claims.hd.length > 0),
  };
}
