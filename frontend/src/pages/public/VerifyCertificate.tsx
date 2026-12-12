import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, resolveAssetUrl } from '../../services/api.js';
import { CheckCircle2, Download } from 'lucide-react';

export function VerifyCertificate() {
  const { certificateId } = useParams<{ certificateId: string }>();
  const [certificate, setCertificate] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!certificateId) return;
    let active = true;
    setLoading(true);
    setError('');
    api.verifyCertificate(certificateId).then((result) => {
      if (!active) return;
      if (!result.success || !result.certificate) throw new Error('This certificate could not be found.');
      setCertificate(result.certificate);
    }).catch((failure: Error) => {
      if (active) setError(failure.message || 'This certificate could not be verified.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [certificateId]);

  return (
    <div className="civic-container civic-workspace max-w-2xl">
      <header className="page-heading"><h1>Verify a certificate</h1></header>
      {loading ? <p role="status">Checking the certificate…</p> : error ? (
        <p role="alert" className="civic-status">{error}</p>
      ) : certificate && (
        <section className="workspace-section">
          <p className="civic-status"><CheckCircle2 size={18} aria-hidden="true" /> Certificate verified</p>
          <h2>{certificate.eventTitle}</h2>
          <dl className="certificate-details">
            <div><dt>Recipient</dt><dd>{certificate.participantName}</dd></div>
            <div><dt>Event date</dt><dd><time dateTime={certificate.eventDate}>{new Date(certificate.eventDate).toLocaleDateString()}</time></dd></div>
            <div><dt>Issued</dt><dd><time dateTime={certificate.issuedAt}>{new Date(certificate.issuedAt).toLocaleString()}</time></dd></div>
            <div><dt>Certificate ID</dt><dd><code>{certificate.certificateId}</code></dd></div>
            {certificate.themeName && <div><dt>Theme</dt><dd>{certificate.themeName} · {certificate.fontFamily || 'Helvetica'}</dd></div>}
            {certificate.sponsors?.length > 0 && <div><dt>Sponsors</dt><dd>{certificate.sponsors.map((sponsor: { name: string }) => sponsor.name).join(', ')}</dd></div>}
          </dl>
          <div className="civic-actions">
            <a href={resolveAssetUrl(certificate.pdfPath)} target="_blank" rel="noreferrer" className="civic-button">
              <Download size={16} aria-hidden="true" /> Open PDF
            </a>
            <Link to="/events" className="civic-text-link">Find an event</Link>
          </div>
        </section>
      )}
    </div>
  );
}
