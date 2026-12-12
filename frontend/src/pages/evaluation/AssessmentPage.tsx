import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AnalysisConsent } from '../../components/AnalysisConsent.js';
import { useLocale } from '../../context/LocaleContext.js';
import { api } from '../../services/api.js';

type CriterionResult = { title: string; weight: number; score: number };

type Report = {
  projectTitle: string; versionId?: string; score: number; decision: string; feedback?: string;
  criteria: CriterionResult[];
  rounds: { title: string; weight: number; score: number; criteria: CriterionResult[] }[];
  canAppeal: boolean;
  roundTitle?: string;
  approvedAiModel?: string;
  qualification?: boolean;
  finalPlacement?: { score: number; rank: number };
  appeal?: { reason: string; response?: string };
};

export function AssessmentPage() {
  const { id = '' } = useParams();
  const { t } = useLocale();
  const [report, setReport] = useState<Report>();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api.getAssessment(id).then((data) => { if (active) setReport(data); })
      .catch((problem: Error) => { if (active) setError(problem.message); });
    return () => { active = false; };
  }, [id]);
  const criterionList = (criteria: CriterionResult[]) => <ul className="civic-evaluation-list">
    {criteria.map((item, index) => <li key={index}><span>{item.title} · {item.weight}%</span><strong>{item.score}/100</strong></li>)}
  </ul>;
  return <div className="civic-container civic-workspace">
    <h1>{t('Your project assessment', 'तुमच्या प्रकल्पाचे परीक्षण')}</h1>
    {error && <p role="alert">{error}</p>}
    {report && <>
      <section className="civic-submission">
        {report.roundTitle && <p className="civic-kicker">{report.roundTitle}</p>}
        <h2>{report.projectTitle} · {report.score}/100</h2>
        <p>{report.decision === 'approved' ? t('Accepted', 'स्वीकृत') : t('Rejected', 'नामंजूर')}</p>
        {report.approvedAiModel && <p>{t('AI scores approved by the organizer', 'आयोजकांनी AI गुण मंजूर केले')}</p>}
        {report.finalPlacement && <p className="civic-status">{t('Final score', 'अंतिम गुण')} <strong>{report.finalPlacement.score}/100</strong> · {t('Rank', 'क्रमांक')} {report.finalPlacement.rank}</p>}
        {report.qualification !== undefined && <p role="status">{report.qualification
          ? t('Qualified under the published round policy', 'जाहीर केलेल्या फेरीच्या नियमानुसार पात्र')
          : t('Not shortlisted', 'निवड झाली नाही')}</p>}
        {report.versionId && <p className="civic-kicker">{t('Reviewed version', 'परीक्षण केलेली आवृत्ती')} {report.versionId}</p>}
        {report.criteria.length > 0 && criterionList(report.criteria)}
        {report.rounds.map((round) => <details key={round.title}>
          <summary><strong>{round.title}</strong> · {round.score}/100 · {round.weight}% {t('of final score', 'अंतिम गुणांपैकी')}</summary>
          {criterionList(round.criteria)}
        </details>)}
        <h3>{t('Feedback and next steps', 'अभिप्राय आणि पुढील पावले')}</h3>
        <p className="whitespace-pre-wrap">{report.feedback}</p>
      </section>
      {report.canAppeal && <section className="civic-submission">
        <h2>{t('Request a review', 'पुनर्परीक्षणाची विनंती')}</h2>
        {report.appeal ? <><p>{report.appeal.reason}</p><p>{report.appeal.response || t('Awaiting organizer response.', 'आयोजकांच्या उत्तराची प्रतीक्षा आहे.')}</p></>
          : <form className="civic-form" onSubmit={async (event) => {
            event.preventDefault();
            setSaving(true);
            setError('');
            try {
              await api.fileAppeal(id, reason);
              setReport({ ...report, appeal: { reason } });
            } catch (problem) { setError((problem as Error).message); }
            finally { setSaving(false); }
          }}>
            <label className="civic-field">{t('What should the organizer reconsider?', 'आयोजकांनी कशाचा पुनर्विचार करावा?')}
              <textarea required maxLength={2000} value={reason} onChange={(event) => setReason(event.target.value)} />
            </label>
            <button className="civic-button" disabled={saving}>{t('Submit appeal', 'अपील सादर करा')}</button>
          </form>}
      </section>}
    </>}
  </div>;
}

export function PrivacyPage() {
  const { t } = useLocale();
  return <div className="civic-container civic-workspace">
    <h1>{t('Privacy and permissions', 'गोपनीयता आणि परवानग्या')}</h1>
    <AnalysisConsent />
  </div>;
}
