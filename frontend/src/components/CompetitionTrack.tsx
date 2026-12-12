import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useLocale } from '../context/LocaleContext.js';
import { artifactLabels, type CompetitionRound } from '../types/competition.js';

export function CompetitionTrack({ rounds, selected, registered }: {
  rounds: CompetitionRound[]; selected?: string; registered: boolean;
}) {
  const { locale, t } = useLocale();
  const { pathname } = useLocation();
  const format = new Intl.DateTimeFormat(locale === 'mr' ? 'mr-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  const status = (round: CompetitionRound) => {
    if (round.outcome === 'qualified') return t('Qualified', 'पात्र');
    if (round.outcome === 'not-qualified') return t('Not shortlisted', 'निवड झाली नाही');
    if (round.status === 'published') return t('Results published', 'निकाल जाहीर');
    if (round.submissionId) return round.status === 'closed'
      ? t('Under review', 'परीक्षण सुरू आहे') : t('Submitted', 'सादर केले आहे');
    if (registered && !round.eligible) return t('Locked', 'बंद');
    if (round.canSubmit) return t('Ready to submit', 'सादर करण्यासाठी तयार');
    if (round.status === 'closed') return t('Submissions closed', 'सादरीकरण बंद');
    if (round.status === 'open' && (!round.opensAt || new Date(round.opensAt) <= new Date())) {
      return round.submissionDeadline && new Date(round.submissionDeadline) < new Date()
        ? t('Submission deadline passed', 'सादरीकरणाची मुदत संपली') : t('Submissions open', 'सादरीकरण सुरू');
    }
    return t('Upcoming', 'आगामी');
  };

  return <section className="civic-submission competition-track" aria-labelledby="competition-track-heading">
    <h2 id="competition-track-heading">{t('Competition rounds', 'स्पर्धेच्या फेऱ्या')}</h2>
    <ol>
      {rounds.map((round, index) => <li key={round.id}>
        <div className="track-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</div>
        <div>
          <h3>{round.title}</h3>
          <p>{status(round)}{typeof round.score === 'number' && ` · ${round.score}/100`}</p>
          {round.submissionDeadline && <p>{t('Submit by', 'सादरीकरणाची अंतिम वेळ')} <time dateTime={round.submissionDeadline}>{format.format(new Date(round.submissionDeadline))}</time></p>}
          {round.requiredArtifacts.length > 0 && <p>{t('Required', 'आवश्यक')} · {round.requiredArtifacts.map((artifact) => artifactLabels[artifact]).join(', ')}</p>}
        </div>
        {round.outcome && round.submissionId ? <Link className="civic-text-link" to={`/assessments/${round.submissionId}`}>{t('View assessment', 'परीक्षण पहा')}<ChevronRight size={18} aria-hidden="true" /></Link>
          : <Link className="civic-text-link" to={`${pathname}?round=${encodeURIComponent(round.id)}#submission-title`} aria-current={selected === round.id ? 'step' : undefined}>
            {t('Round details', 'फेरीची माहिती')}<ChevronRight size={18} aria-hidden="true" />
          </Link>}
      </li>)}
    </ol>
  </section>;
}
