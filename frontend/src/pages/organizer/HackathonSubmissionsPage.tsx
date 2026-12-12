import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../services/api.js';

type Criterion = { title: string; weight: number };
type Listing = {
  customCompetition?: boolean;
  submissions: { _id: string; projectTitle: string; teamName: string; track: string; reviewed: boolean; assignedCount: number; appealPending: boolean }[];
  resultsPublished: boolean;
  allReviewed: boolean;
  reviewedCount: number;
  analysisCounts: Record<string, number>;
  roundCount: 1 | 3 | 4;
  plansLocked: boolean;
  rounds: { id?: string; title: string; weight: number; rubric: { criteria: Criterion[] } }[];
  rubric: { criteria: Criterion[] };
};

export function HackathonSubmissionsPage() {
  const { eventId = '' } = useParams();
  const [data, setData] = useState<Listing>();
  const [roundCount, setRoundCount] = useState<1 | 3 | 4>();
  const [criteria, setCriteria] = useState<Criterion[]>();
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    api.getEventSubmissions(eventId).then((value) => { if (active) setData(value); })
      .catch((error: Error) => { if (active) setMessage(error.message); });
    return () => { active = false; };
  }, [eventId, refresh]);

  const save = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      setCriteria(undefined);
      setRoundCount(undefined);
      setRefresh((value) => value + 1);
    } catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  };

  if (data?.customCompetition) return <div className="civic-container civic-workspace">
    <h1>Project evaluation</h1><p>Manage submissions, reviews, and publication for each competition round.</p>
    <Link className="civic-button civic-button-primary" to={`/organizer/events/${eventId}/competition`}>Open Round Builder</Link>
  </div>;
  return (
    <div className="civic-container civic-workspace">
      <Link to="/organizer/dashboard" className="civic-text-link">Organizer dashboard</Link>
      <header className="civic-section-heading">
        <div><h1>Project evaluation</h1><p>{data ? `${data.reviewedCount} of ${data.submissions.length} assessments approved` : 'Loading the evaluation workspace…'}</p></div>
        {data && <button className="civic-button civic-button-primary" disabled={!data.allReviewed || busy || data.resultsPublished}
          onClick={() => void save(() => api.publishHackathonResults(eventId))}>
          {data.resultsPublished ? 'Results published' : 'Publish official results'}
        </button>}
      </header>
      {data && <div className="civic-actions"><Link to={`/organizer/events/${eventId}/competition`} className="civic-button">Open Round Builder</Link></div>}
      {message && <p role="alert" className="civic-status">{message}</p>}
      {data && <>
        <section className="civic-submission">
          <h2>Judging rounds</h2>
          <p>{data.plansLocked
            ? 'The format is locked because scoring or an organizer decision has started.'
            : 'Choose the format before judges begin scoring. The round weights determine the final score.'}</p>
          {!data.plansLocked && <form className="civic-actions" onSubmit={(event) => {
            event.preventDefault();
            if (roundCount) void save(() => api.setEvaluationRounds(eventId, roundCount));
          }}>
            <label className="civic-field">Judging format
              <select value={roundCount ?? data.roundCount} onChange={(event) => {
                const value = Number(event.target.value);
                setRoundCount(value === 3 || value === 4 ? value : 1);
              }}>
                <option value={1}>Single assessment</option>
                <option value={3}>3 rounds · Pitch Deck, Demo, Final Project</option>
                <option value={4}>4 rounds · Pitch Deck, Demo, Technical Review, Final Project</option>
              </select>
            </label>
            <button className="civic-button civic-button-primary" disabled={busy || !roundCount || roundCount === data.roundCount}>Save judging format</button>
          </form>}
          <ol className="civic-evaluation-list">{data.rounds.map((round, index) => (
            <li key={round.id ?? 'single'}>
              <strong>{index + 1}. {round.title}</strong>
              <span>{round.weight}% of final score</span>
            </li>
          ))}</ol>
        </section>
        <section className="civic-submission">
          <div className="civic-section-heading">
            <h2>Analysis jobs</h2>
            <button className="civic-button" onClick={() => setRefresh((value) => value + 1)}>Refresh status</button>
          </div>
          <dl className="civic-actions">{Object.entries(data.analysisCounts).map(([status, count]) =>
            <div className="civic-status" key={status}><dt>{status}</dt><dd>{count}</dd></div>
          )}</dl>
        </section>
        <details className="civic-submission">
          <summary>{data.roundCount > 1 ? 'Final Project rubric' : 'Scoring rubric'}</summary>
          {criteria ? <form className="civic-form" onSubmit={(event) => {
            event.preventDefault();
            void save(() => api.setRubric(eventId, criteria));
          }}>
            {criteria.map((row, index) => (
              <div className="civic-fields" key={index}>
                <label className="civic-field">Criterion {index + 1}<input required value={row.title}
                  onChange={(event) => setCriteria(criteria.map((item, i) => i === index ? { ...item, title: event.target.value } : item))} /></label>
                <label className="civic-field">Weight (%)<input required type="number" min={1} max={100} value={row.weight}
                  onChange={(event) => setCriteria(criteria.map((item, i) => i === index ? { ...item, weight: Number(event.target.value) } : item))} /></label>
              </div>
            ))}
            <div className="civic-actions">
              <button type="button" className="civic-button" disabled={criteria.length >= 12} onClick={() => setCriteria([...criteria, { title: '', weight: 1 }])}>Add criterion</button>
              <button type="button" className="civic-button" disabled={criteria.length <= 2} onClick={() => setCriteria(criteria.slice(0, -1))}>Remove last criterion</button>
              <button className="civic-button civic-button-primary" disabled={busy}>Save rubric</button>
              <button type="button" className="civic-button" onClick={() => setCriteria(undefined)}>Cancel</button>
            </div>
          </form> : <>
            <ul className="civic-evaluation-list">{data.rubric.criteria.map((row, index) => <li key={index}>{row.title} <strong>{row.weight}%</strong></li>)}</ul>
            {!data.plansLocked && <button className="civic-button" onClick={() => setCriteria(data.rubric.criteria)}>Edit rubric</button>}
          </>}
        </details>
        {data.submissions.length ? <ul className="civic-evaluation-list">
          {data.submissions.map((project) => <li key={project._id}>
            <div><strong>{project.projectTitle}</strong><p>{project.teamName} · {project.track}</p></div>
            <span>{project.appealPending ? 'Appeal pending' : project.reviewed ? 'Decision recorded' : 'Review required'} · {project.assignedCount} assigned</span>
            <Link className="civic-button" to={`/judging/${project._id}`}>Open assessment</Link>
          </li>)}
        </ul> : <p className="civic-status">No project submissions yet.</p>}
      </>}
    </div>
  );
}
