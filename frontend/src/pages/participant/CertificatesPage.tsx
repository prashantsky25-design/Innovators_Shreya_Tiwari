import { useEffect, useState } from 'react';
import { Download, ExternalLink } from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api.js';
import type { CertificateItem } from '../../types/index.js';

export function CertificatesPage() {
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api.getMyCertificates().then((result) => {
      if (!active) return;
      if (!result.success) throw new Error('Certificates unavailable');
      setCertificates(result.certificates ?? []);
      setStatus('ready');
    }).catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [attempt]);

  return (
    <div className="civic-container civic-workspace">
      <header className="page-heading"><h1>Certificates</h1></header>
      {status === 'loading' && <p role="status">Loading certificates…</p>}
      {status === 'error' && <div role="status" className="civic-status">
        Your certificates could not be loaded.
        <button type="button" className="civic-button" onClick={() => { setStatus('loading'); setAttempt(attempt + 1); }}>Try again</button>
      </div>}
      {status === 'ready' && (certificates.length ? (
        <ul className="credential-list">
          {certificates.map((cert) => (
            <li key={cert._id}>
              <div>
                <h2>{cert.eventTitle}</h2>
                <p>{cert.participantName} · <time dateTime={cert.issuedAt}>{new Date(cert.issuedAt).toLocaleDateString()}</time></p>
                <p><code>{cert.certificateId}</code></p>
              </div>
              <div className="civic-actions">
                <a href={resolveAssetUrl(cert.pdfPath)} target="_blank" rel="noreferrer" download className="civic-button">
                  <Download size={16} aria-hidden="true" /> Download PDF
                </a>
                <a href={`/certificates/verify/${cert.certificateId}`} target="_blank" rel="noreferrer" className="civic-text-link">
                  Verify <ExternalLink size={15} aria-hidden="true" />
                </a>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="civic-status">You have no certificates yet. Issued certificates appear here after your attendance is verified.</p>)}
    </div>
  );
}
