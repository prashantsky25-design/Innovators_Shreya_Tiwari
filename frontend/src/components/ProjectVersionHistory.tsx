import { useState } from 'react';
import { useLocale } from '../context/LocaleContext.js';
import { api } from '../services/api.js';

interface Version {
  id: string;
  submittedAt: string;
  projectTitle: string;
  commit?: string;
}

export function ProjectVersionHistory({ id }: { id: string }) {
  const { locale, t } = useLocale();
  const [versions, setVersions] = useState<Version[]>();
  const [failed, setFailed] = useState(false);
  const format = new Intl.DateTimeFormat(locale === 'mr' ? 'mr-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' });

  return <details onToggle={(event) => {
    if (!event.currentTarget.open || versions) return;
    setFailed(false);
    api.getProjectVersions(id).then((result) => setVersions(result.versions)).catch(() => setFailed(true));
  }}>
    <summary className="civic-text-link">{t('Submitted versions', 'सादर केलेल्या आवृत्त्या')}</summary>
    {failed && <p role="status">{t('Version history is unavailable.', 'आवृत्त्यांचा इतिहास उपलब्ध नाही.')}</p>}
    {!failed && !versions && <p role="status">{t('Loading versions…', 'आवृत्त्या लोड होत आहेत…')}</p>}
    {versions && <ul className="civic-evaluation-list">{[...versions].reverse().map((version) => (
      <li key={version.id}>
        <span>{version.projectTitle}</span>
        <time dateTime={version.submittedAt}>{format.format(new Date(version.submittedAt))}</time>
        {version.commit && <code>{version.commit.slice(0, 12)}</code>}
      </li>
    ))}</ul>}
  </details>;
}
