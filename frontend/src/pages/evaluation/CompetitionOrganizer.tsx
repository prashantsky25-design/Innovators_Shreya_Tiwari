import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowLeft, ArrowRight, Check, Copy, Plus, RefreshCw, Search, Settings2, Trash2, X } from 'lucide-react';
import { api } from '../../services/api.js';
import { artifactLabels, competitionTemplate, moduleLabels, newRound, queuedReviewPath, roundStatusLabels, roundTypeLabels, type Artifact, type Competition, type CompetitionRound, type RoundType } from '../../types/competition.js';
import './competition-organizer.css';

const CompetitionFlow = lazy(() => import('./CompetitionFlow.js').then((module) => ({ default: module.CompetitionFlow })));

type Management = {
  title: string;
  competition: Competition | null;
  configLocked?: boolean;
  activeRoundId?: string;
  reviewCount?: number;
  liveJudgingAvailable?: boolean;
  ai?: { configured: boolean; model?: string; error?: string; enabledForRound: boolean; requested: boolean; ready: number; pending: number; approvalToken?: string };
  submissions?: {
    id: string; name: string; teamName: string; track: string; reviewed: boolean; score?: number; decision?: 'approved' | 'rejected'; assigned: number; analysis: string; liveReviewOnly?: boolean;
    aiStatus?: string; aiError?: string;
    proposal?: { feedback: string; trackFit: 'fits' | 'mismatch'; criteria: { key: string; score: number; reason: string }[] };
  }[];
  qualifiedTeams?: { id: string; teamName: string; name: string; track: string; submissionId?: string; score?: number; decision?: 'approved' | 'rejected' }[];
  qualificationOverrides?: { submissionId: string; qualifies: boolean; reason: string }[];
  ranking?: { id: string; name: string; teamName?: string; track: string; score: number; roundScore: number; rank: number; qualifies: boolean }[];
};

const dateFields = [
  ['opensAt', 'Submissions open'], ['submissionDeadline', 'Submission deadline'],
  ['evaluationOpensAt', 'Evaluation opens'], ['evaluationDeadline', 'Evaluation deadline'], ['resultsAt', 'Earliest publication'],
] as const;

function localDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return '';
  return new Date(date.valueOf() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const analysisLabels: Record<string, string> = {
  completed: 'Evidence ready', failed: 'Unavailable', manual: 'Manual review',
  queued: 'Queued', running: 'Processing', withdrawn: 'Permission withdrawn',
};

export function CompetitionOrganizer() {
  const { eventId = '' } = useParams();
  const [query] = useSearchParams();
  const { hash, pathname } = useLocation();
  const navigate = useNavigate();
  const [result, setResult] = useState<{ roundId: string; data: Management }>();
  const [fetching, setFetching] = useState(false);
  const [draft, setDraft] = useState<Competition>();
  const [selected, setSelected] = useState('');
  const viewRound = query.get('round') ?? '';
  const [showSetup, setShowSetup] = useState(false);
  const [panel, setPanel] = useState<'submissions' | 'rankings'>();
  const [search, setSearch] = useState('');
  const [template, setTemplate] = useState<RoundType>('PITCH_DECK');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [track, setTrack] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, { qualifies: boolean; reason: string }>>({});

  useEffect(() => {
    let active = true;
    setFetching(true);
    api.getCompetitionManagement(eventId, viewRound).then((data: Management) => {
      if (active) { setResult({ roundId: viewRound, data }); setError(''); }
    }).catch((problem: Error) => { if (active) setError(problem.message); })
      .finally(() => { if (active) setFetching(false); });
    return () => { active = false; };
  }, [eventId, viewRound, refresh]);

  const data = result?.data;
  const savedPlan = data?.competition;
  const plan = draft ?? savedPlan;
  const rounds = plan?.rounds ?? [];
  const round = rounds.find((item) => item.id === selected) ?? rounds[0];
  const order = rounds.findIndex((item) => item.id === round?.id);
  const loadingRound = result?.roundId !== viewRound;
  const operating = savedPlan?.rounds.find((item) => item.id === data?.activeRoundId);
  const submissions = data?.submissions ?? [];
  const ai = data?.ai;
  const liveDemo = operating?.type === 'LIVE_DEMO';
  const canUseAi = Boolean(ai?.configured && ai.enabledForRound);
  const teamNames = new Map(submissions.map((item) => [item.id, item.teamName]));
  const ranked = data?.ranking ?? [];
  const firstPending = submissions.find((item) => !item.reviewed && !item.proposal);
  const finalRound = operating?.id === savedPlan?.rounds.at(-1)?.id;
  const aiStatusMessage = liveDemo ? 'Judges enter marks from the live presentation.' : !ai?.configured
    ? (ai?.error ?? 'Start the local Ollama server to enable AI scoring.')
    : !ai.enabledForRound ? 'This round requires multiple independent judges — AI batch scoring is not available.'
    : !ai.requested ? ai.model ? `Local model · ${ai.model}` : 'AI scoring has not started for this round.'
    : ai.pending ? `AI scoring is processing ${ai.pending} submission${ai.pending === 1 ? '' : 's'}.`
    : ai.ready ? `${ai.ready} AI score${ai.ready === 1 ? '' : 's'} ready.`
    : 'No AI scores available. Check participant consent and scoring status below.';
  const allReviewed = submissions.length > 0 && !firstPending;
  const reviewedCount = (data?.reviewCount ?? 0) + (ai?.ready ?? 0);
  const rankingsAvailable = Boolean(allReviewed && (operating?.status === 'closed' || operating?.status === 'published'));
  const rankingsVisible = rankingsAvailable && panel !== 'submissions';
  const selectionCount = ranked.filter((item) => overrides[item.id]?.qualifies ?? item.qualifies).length;
  const queryText = search.trim().toLocaleLowerCase();
  const visibleSubmissions = submissions.filter((item) =>
    !queryText || [item.name, item.teamName, item.track].some((value) => value?.toLocaleLowerCase().includes(queryText)));
  const operatingIndex = savedPlan?.rounds.findIndex((item) => item.id === operating?.id) ?? -1;
  const previousRound = savedPlan?.rounds[operatingIndex - 1];
  const existingRounds = Boolean(savedPlan?.rounds.length);
  const displaySetup = showSetup || !existingRounds;
  const canEdit = Boolean(data && !data.configLocked && !busy);
  const total = rounds.reduce((sum, item) => sum + item.weight, 0);

  useEffect(() => {
    if (!displaySetup && !loadingRound && operating && hash === '#round-management') {
      document.getElementById('round-management')?.scrollIntoView({ block: 'start' });
    }
  }, [displaySetup, hash, loadingRound, operating?.id]);

  useEffect(() => {
    if (loadingRound || !ai || (!ai.pending && (ai.configured || !ai.enabledForRound || operating?.status === 'published'))) return;
    const timer = window.setTimeout(() => setRefresh((value) => value + 1), ai.pending ? 2500 : 8000);
    return () => window.clearTimeout(timer);
  }, [loadingRound, ai, operating?.status, result]);

  function selectRound(id: string) {
    setConfirmPublish(false);
    setPanel(undefined);
    setSearch('');
    setTrack('');
    setOverrides({});
    setError('');
    setMessage('');
    navigate({ pathname, search: new URLSearchParams({ round: id }).toString(), hash: '#round-management' },
      { replace: true, preventScrollReset: true });
  }

  function changeRounds(next: CompetitionRound[]) {
    setDraft({ scoring: plan?.scoring ?? 'final-only', rounds: next });
  }

  function patch(changes: Partial<CompetitionRound>) {
    if (round) changeRounds(rounds.map((item) => item.id === round.id ? { ...item, ...changes } : item));
  }

  function move(offset: number) {
    const next = [...rounds];
    const to = order + offset;
    if (to < 0 || to >= next.length) return;
    [next[order], next[to]] = [next[to], next[order]];
    changeRounds(next);
  }

  async function run(action: () => Promise<unknown>, confirmation: string, reset = false) {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await action();
      if (reset) {
        setDraft(undefined);
        setShowSetup(false);
      }
      setMessage(confirmation);
      setConfirmPublish(false);
      setOverrides({});
      setTrack('');
      setRefresh((value) => value + 1);
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (plan) void run(() => api.saveCompetition(eventId, plan), 'Competition configuration saved.', true);
  }

  function closeRoundAndJudge(roundId: string) {
    return run(async () => {
      await api.changeCompetitionRound(eventId, roundId, 'close');
      setRefresh((value) => value + 1);
      const current: Management = await api.getCompetitionManagement(eventId, roundId);
      const first = current.submissions?.find((item) => !item.reviewed);
      if (first) navigate(queuedReviewPath(first.id));
    }, 'Submissions closed. Judges can review projects.');
  }

  return <div id="round-management" className="civic-container civic-workspace competition-workspace organizer-rounds">
    <header className="organizer-rounds-header">
      <Link className="civic-text-link" to="/organizer/dashboard"><ArrowLeft size={16} aria-hidden="true" /> Dashboard</Link>
      <div>
        <h1>{displaySetup ? 'Round Builder' : 'Judging'}</h1>
        {data?.title && <p>{data.title}</p>}
      </div>
      {existingRounds && <button className="civic-button" type="button" aria-expanded={showSetup}
        onClick={() => setShowSetup((value) => !value)}>
        {showSetup ? <><ArrowLeft size={16} aria-hidden="true" /> Back to judging</> :
          <><Settings2 size={16} aria-hidden="true" /> Round setup</>}
      </button>}
    </header>
    {error && <p className="civic-status" role="alert">{error} {(!data || loadingRound) && <button type="button" className="civic-button" onClick={() => {
      setError('');
      setRefresh((value) => value + 1);
    }}>Retry</button>}</p>}
    {message && <p className="civic-status" role="status">{message}</p>}
    {!data && !error && <p role="status">Loading competition…</p>}
    {data && displaySetup && <form className="competition-config" onSubmit={save}>
      <aside className="competition-tools">
        <h2>Round order</h2>
        {rounds.length === 0 && <p>Add a round to start building the competition.</p>}
        <ol className="round-order">
          {rounds.map((item, index) => <li key={item.id}>
            <button type="button" aria-pressed={round?.id === item.id} onClick={() => setSelected(item.id)}>
              <span className="civic-kicker">{String(index + 1).padStart(2, '0')}</span>
              <span>{item.title || 'Untitled round'}</span>
            </button>
          </li>)}
        </ol>
        {canEdit && <>
          <label className="civic-field"><span>Round template</span><select value={template} onChange={(event) => setTemplate(event.target.value as RoundType)}>
            {Object.entries(roundTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
          <button type="button" className="civic-button" disabled={rounds.length >= 30} onClick={() => {
            const next = newRound(template); changeRounds([...rounds, next]); setSelected(next.id);
          }}><Plus size={17} aria-hidden="true" />Add round</button>
          {rounds.length === 0 && <>
            <button type="button" className="civic-button" onClick={() => changeRounds(competitionTemplate(false))}>Load 3-round template</button>
            <button type="button" className="civic-button" onClick={() => changeRounds(competitionTemplate(true))}>Load 4-round template</button>
          </>}
        </>}
      </aside>
      {round && <div className="competition-core">
        <div className="competition-pipeline">
          <h2>Competition workflow</h2>
          <Suspense fallback={<p role="status">Loading visual workflow…</p>}>
            <CompetitionFlow rounds={rounds} selected={round.id} locked={!canEdit} onSelect={setSelected}
              onReorder={(ids) => changeRounds(ids.map((id) => rounds.find((item) => item.id === id)!))} />
          </Suspense>
        </div>
        <div className="civic-actions">
          <label className="civic-field"><span>Final scoring</span>
            <select disabled={!canEdit} value={plan?.scoring ?? 'final-only'} onChange={(event) =>
              setDraft({ rounds, scoring: event.target.value === 'cumulative' ? 'cumulative' : 'final-only' })}>
              <option value="final-only">Final round score</option><option value="cumulative">Weighted across rounds</option>
            </select>
          </label>
          {plan?.scoring === 'cumulative' && <span className="civic-kicker">{total}% of 100%</span>}
          {canEdit && <button className="civic-button civic-button-primary" disabled={!draft}>Save competition</button>}
          {data.configLocked && <p role="status">Configuration locked. The competition has started.</p>}
        </div>
      </div>}
      {round && <fieldset className="competition-inspector" disabled={!canEdit} key={round.id}>
        <legend>Round {order + 1} settings</legend>
        {canEdit && <div className="civic-actions">
          <button type="button" className="civic-icon-button" aria-label="Move round earlier" disabled={order === 0} onClick={() => move(-1)}><ArrowUp size={18} /></button>
          <button type="button" className="civic-icon-button" aria-label="Move round later" disabled={order === rounds.length - 1} onClick={() => move(1)}><ArrowDown size={18} /></button>
          <button type="button" className="civic-icon-button" aria-label="Duplicate round" disabled={rounds.length >= 30} onClick={() => {
            const copy = { ...round, id: crypto.randomUUID(), title: (round.title + ' copy').slice(0, 100) };
            changeRounds([...rounds.slice(0, order + 1), copy, ...rounds.slice(order + 1)]); setSelected(copy.id);
          }}><Copy size={18} /></button>
          <button type="button" className="civic-icon-button" aria-label="Remove round" onClick={() => {
            changeRounds(rounds.filter((item) => item.id !== round.id)); setSelected('');
          }}><Trash2 size={18} /></button>
        </div>}
        <label className="civic-field"><span>Name</span><input required maxLength={100} value={round.title} onChange={(event) => patch({ title: event.target.value })} /></label>
        <label className="civic-field"><span>Round type</span><select value={round.type} onChange={(event) => patch({ type: event.target.value as RoundType })}>
          {Object.entries(roundTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label className="civic-field"><span>Format</span><select value={round.mode} onChange={(event) => patch({ mode: event.target.value as CompetitionRound['mode'] })}>
          <option value="online">Online</option><option value="in-person">In person</option><option value="hybrid">Hybrid</option>
        </select></label>
        <label className="civic-field"><span>Participant instructions</span><textarea rows={3} maxLength={3000} value={round.instructions} onChange={(event) => patch({ instructions: event.target.value })} /></label>
        <details><summary>Dates and deadlines</summary>
          <p>Dates use your browser’s time zone.</p>
          {dateFields.map(([field, label]) => <label key={field} className="civic-field"><span>{label}</span>
            <input type="datetime-local" value={localDate(round[field])} onChange={(event) => patch({ [field]: event.target.value ? new Date(event.target.value).toISOString() : undefined })} />
          </label>)}
        </details>
        <details><summary>Submission requirements</summary>
          {Object.entries(artifactLabels).map(([code, label]) => {
            const field = code as Artifact;
            const value = round.requiredArtifacts.includes(field) ? 'required' : round.optionalArtifacts.includes(field) ? 'optional' : 'off';
            return <label key={field} className="civic-field"><span>{label}</span><select value={value} onChange={(event) => {
              const chosen = event.target.value;
              patch({
                requiredArtifacts: [...round.requiredArtifacts.filter((item) => item !== field), ...(chosen === 'required' ? [field] : [])],
                optionalArtifacts: [...round.optionalArtifacts.filter((item) => item !== field), ...(chosen === 'optional' ? [field] : [])],
              });
            }}><option value="off">Hidden</option><option value="optional">Optional</option><option value="required">Required</option></select></label>;
          })}
          <label className="check-line"><input type="checkbox" checked={round.allowResubmission} onChange={(event) => patch({ allowResubmission: event.target.checked })} />Allow replacement submissions</label>
        </details>
        <details><summary>Analysis and human review</summary>
          {Object.entries(moduleLabels).map(([code, label]) => {
            const module = code as keyof typeof moduleLabels;
            return <label className="check-line" key={code}><input type="checkbox" checked={round.modules.includes(module)}
              onChange={(event) => patch({ modules: event.target.checked ? [...round.modules, module] : round.modules.filter((item) => item !== module) })} />{label}</label>;
          })}
          <label className="civic-field"><span>Required human reviews</span><input type="number" min={1} max={6} value={round.requiredJudges} onChange={(event) => patch({ requiredJudges: Number(event.target.value) })} /></label>
          <p>Rounds with one required review can use batch AI scoring and organizer approval.</p>
        </details>
        <details><summary>Rubric · {round.criteria.reduce((sum, item) => sum + item.weight, 0)}%</summary>
          {round.criteria.map((criterion, index) => {
            const edit = (changes: Partial<typeof criterion>) => patch({ criteria: round.criteria.map((item, i) => i === index ? { ...item, ...changes } : item) });
            return <div className="rubric-editor-row" key={index}>
              <label className="civic-field"><span>Criterion {index + 1}</span><input maxLength={120} value={criterion.title} onChange={(event) => edit({ title: event.target.value })} /></label>
              <label className="civic-field"><span>Weight %</span><input type="number" min={1} max={100} value={criterion.weight} onChange={(event) => edit({ weight: Number(event.target.value) })} /></label>
              <label className="civic-field"><span>Description</span><input maxLength={350} value={criterion.description ?? ''} onChange={(event) => edit({ description: event.target.value })} /></label>
              <label className="civic-field"><span>Scoring anchor</span><input maxLength={350} value={criterion.anchor ?? ''} onChange={(event) => edit({ anchor: event.target.value })} /></label>
              {round.criteria.length > 2 && <button className="civic-button" type="button" onClick={() => patch({ criteria: round.criteria.filter((_item, i) => i !== index) })}>Remove criterion</button>}
            </div>;
          })}
          <button className="civic-button" type="button" disabled={round.criteria.length >= 12} onClick={() => patch({ criteria: [...round.criteria, { key: '', title: '', weight: 1 }] })}>Add criterion</button>
        </details>
        <details open><summary>Qualification policy</summary>
          <label className="civic-field"><span>Advance projects</span><select value={round.qualification.method} onChange={(event) =>
            patch({ qualification: { method: event.target.value as CompetitionRound['qualification']['method'], value: event.target.value === 'threshold' ? 70 : 1 } })}>
            <option value="all">All approved projects</option><option value="top">Top number of projects</option>
            <option value="percentage">Top percentage</option><option value="threshold">Minimum score threshold</option>
          </select></label>
          {round.qualification.method === 'threshold' && <div className="civic-field-help" style={{marginTop: '-8px', marginBottom: '12px', padding: '12px', background: '#e3f2fd', borderRadius: '4px'}}>
            <p style={{margin: 0, fontSize: '14px', color: '#1565c0'}}>
              ℹ️ Teams scoring below the minimum will be automatically excluded and marked with ⚠️ in rankings.
            </p>
          </div>}
          {round.qualification.method !== 'all' && <label className="civic-field">
            <span>{round.qualification.method === 'top' ? 'Number of teams to advance' : round.qualification.method === 'percentage' ? 'Percentage to advance' : '⭐ Minimum qualifying score'}</span>
            <input type="number" min={round.qualification.method === 'threshold' ? 0 : 1} max={round.qualification.method === 'top' ? 5000 : 100} 
              value={round.qualification.value} placeholder={round.qualification.method === 'threshold' ? 'e.g., 70' : undefined}
              onChange={(event) => patch({ qualification: { ...round.qualification, value: Number(event.target.value) } })} />
            {round.qualification.method === 'threshold' && <small style={{color: '#666'}}>Teams must score {round.qualification.value}/100 or higher to qualify</small>}
          </label>}
          {plan?.scoring === 'cumulative' && <label className="civic-field"><span>Contribution to final score (%)</span>
            <input type="number" min={0} max={100} value={round.weight} onChange={(event) => patch({ weight: Number(event.target.value) })} />
          </label>}
          {round.qualification.method === 'threshold' ? 
            <p>Teams below {round.qualification.value} points will be automatically excluded from advancing.</p> :
            <p>Qualification criteria are shown for reference. Organizers manually select which teams advance.</p>
          }
        </details>
      </fieldset>}
    </form>}
    {!displaySetup && savedPlan && operating && (
      <div className="organizer-rounds-layout">
        <nav className="organizer-round-nav" aria-label="Competition rounds">
          <h2>Rounds</h2>
          <ol>{savedPlan.rounds.map((item, index) => (
            <li key={item.id}>
              <button type="button" onClick={() => selectRound(item.id)} disabled={busy}
                aria-current={(loadingRound ? viewRound : operating.id) === item.id ? 'step' : undefined}>
                <span className="organizer-round-number" aria-hidden="true">
                  {item.status === 'published' ? <Check size={15} /> : index + 1}
                </span>
                <span>
                  <strong>{item.title}</strong>
                  <small>{roundStatusLabels[item.status]}{item.status === 'published' && item.qualifiedCount != null ? ` · ${item.qualifiedCount} advanced` : ''}</small>
                </span>
              </button>
            </li>
          ))}</ol>
        </nav>
        {loadingRound ? !error && <p className="organizer-round-placeholder" role="status">Loading round…</p> : (
          <section className="organizer-round-main" aria-labelledby="current-round-title">
            <header className="organizer-round-heading">
              <div>
                <h2 id="current-round-title">{operating.title}</h2>
                <p className="organizer-round-state" data-state={operating.status}>{roundStatusLabels[operating.status]}</p>
              </div>
              <button className="civic-button organizer-round-refresh" type="button" disabled={busy || fetching}
                onClick={() => { setError(''); setRefresh((value) => value + 1); }}>
                <RefreshCw size={15} aria-hidden="true" className={fetching ? 'spin' : ''} /> {fetching ? 'Refreshing…' : 'Refresh status'}
              </button>
            </header>

            <div className="organizer-round-controls">
              <dl className="organizer-round-metrics">
                <div><dt>{liveDemo ? 'Assessments opened' : 'Received'}</dt><dd>{submissions.length}</dd></div>
                <div><dt>Scored</dt><dd>{reviewedCount}<small> / {submissions.length}</small></dd></div>
                <div>
                  <dt>{finalRound ? 'Final selection' : 'Advancement'}</dt>
                  <dd>{operating.qualification.method === 'top' ? `Top ${operating.qualification.value}`
                    : operating.qualification.method === 'percentage' ? `Top ${operating.qualification.value}%`
                    : operating.qualification.method === 'threshold' ? `${operating.qualification.value}+` : 'All approved'}</dd>
                </div>
              </dl>
              {operating.status !== 'draft' && (
                <div className="organizer-round-progress" role="progressbar" aria-label="Submission reviews"
                  aria-valuemin={0} aria-valuemax={Math.max(submissions.length, 1)} aria-valuenow={reviewedCount}
                  aria-valuetext={`${reviewedCount} of ${submissions.length} reviewed`}>
                  <span style={{ width: `${submissions.length ? reviewedCount / submissions.length * 100 : 0}%` }} />
                </div>
              )}
              <div className="organizer-round-next">
                <p>{
                  operating.status === 'draft' ? previousRound && previousRound.status !== 'published'
                    ? `Publish ${previousRound.title} results to open this round.`
                    : 'Open the round when you’re ready to receive submissions.'
                    : liveDemo && operating.status === 'open' ? 'Open a team’s assessment during the video call to enter marks and record a decision.'
                    : operating.status === 'open' ? submissions.length === 0 && data?.qualifiedTeams?.length
                      ? 'Waiting for qualified teams to submit their materials.'
                      : canUseAi
                      ? 'Start AI judging when submissions are in. You’ll approve the proposed results together.'
                      : 'Close submissions when you’re ready to start judging.'
                    : operating.status === 'published' ? finalRound ? 'Participants can now view the final results.' : 'Selected teams can submit as soon as the next round opens.'
                    : submissions.length === 0 && operating.status === 'closed' && !ai?.requested
                    ? 'This round was closed before any teams submitted. Reopen it so qualified teams can send their work.'
                    : submissions.length === 0 ? 'No submissions yet. Teams that qualified from the previous round can submit once this round is open.'
                    : ai?.pending ? `AI scoring in progress. ${ai.pending} submission${ai.pending === 1 ? '' : 's'} remaining in the queue.`
                    : rankingsAvailable ? 'Scores are ready. Confirm the selection before publishing.'
                    : ai?.requested ? 'Some submissions need manual review. You can also retry the AI queue.'
                    : liveDemo ? 'Record the remaining live demo assessments.' : 'Start AI judging or review the submissions manually.'
                }</p>
                <div className="civic-actions">
                  {operating.status === 'draft' && <button className="civic-button civic-button-primary"
                    disabled={busy || Boolean(draft) || Boolean(previousRound && previousRound.status !== 'published')}
                    onClick={() => void run(() => api.changeCompetitionRound(eventId, operating.id, 'open'), 'Round opened.')}>Open round <ArrowRight size={16} aria-hidden="true" /></button>}
                  {operating.status === 'open' && <>
                    <button className="civic-button civic-button-primary" disabled={busy || (canUseAi && submissions.length === 0)}
                      onClick={() => void run(() => api.changeCompetitionRound(eventId, operating.id, canUseAi ? 'judge' : 'close'), 
                        canUseAi ? 'Submissions closed. AI scoring has started.' : liveDemo ? 'Live Demo closed for submissions.' : 'Submissions closed. Judges can review projects.')}>
                      Close submissions {canUseAi && '(AI scoring will start)'} <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </>}
                  {operating.status === 'closed' && firstPending && !ai?.pending && <>
                    {canUseAi && <button className="civic-button civic-button-primary" disabled={busy}
                      onClick={() => void run(() => api.changeCompetitionRound(eventId, operating.id, 'judge'), 'AI scoring has started.')}>
                      {ai?.requested ? 'Retry AI scoring' : 'Start AI judging'}
                    </button>}
                    {!busy && <Link className={canUseAi ? 'civic-button' : 'civic-button civic-button-primary'} to={queuedReviewPath(firstPending.id)}>
                      {data?.reviewCount ? 'Resume manual review' : 'Review manually'} <ArrowRight size={16} aria-hidden="true" />
                    </Link>}
                  </>}
                  {operating.status === 'closed' && submissions.length === 0 && !ai?.requested && (data?.reviewCount ?? 0) === 0 &&
                    <button className="civic-button civic-button-primary" disabled={busy}
                      onClick={() => void run(() => api.changeCompetitionRound(eventId, operating.id, 'reopen'), 'Round reopened. Qualified teams can now submit.')}>
                      Reopen submissions <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  }
                  {operating.status === 'closed' && allReviewed && !confirmPublish && <button className="civic-button civic-button-primary" disabled={busy}
                    onClick={() => { setPanel('rankings'); setConfirmPublish(true); }}>{finalRound ? 'Review final publication' : 'Review shortlist'} <ArrowRight size={16} aria-hidden="true" /></button>}
                  {operating.status === 'published' && savedPlan.rounds[operatingIndex + 1] && (
                    <button className="civic-button" onClick={() => selectRound(savedPlan.rounds[operatingIndex + 1].id)}>Go to next round <ArrowRight size={16} aria-hidden="true" /></button>
                  )}
                </div>
              </div>
            </div>

            {data?.qualifiedTeams && <section className="organizer-round-records" aria-labelledby="qualified-teams-heading">
              <div className="organizer-round-list-heading organizer-roster-heading">
                <div>
                  <h3 id="qualified-teams-heading">Qualified teams</h3>
                  <p>Advanced from {previousRound?.title}</p>
                </div>
                <span>{data.qualifiedTeams.length} {data.qualifiedTeams.length === 1 ? 'team' : 'teams'}</span>
              </div>
              {data.qualifiedTeams.length > 0 ? (
                <ul className="organizer-roster-list">
                  {data.qualifiedTeams.map((team) => (
                    <li key={team.id}>
                      <div className="organizer-submission-name">
                        <strong>{team.teamName || team.name}</strong>
                        <p>{[team.teamName && team.name, team.track].filter(Boolean).join(' · ')}</p>
                      </div>
                      <div className="civic-actions">
                        {team.decision && <span className="organizer-evidence">{team.score}/100 · {team.decision === 'approved' ? 'Approved' : 'Declined'}</span>}
                        {team.submissionId ? (
                          <Link className="civic-text-link" to={`/judging/${team.submissionId}`} aria-label={`Open ${operating.title} assessment for ${team.teamName || team.name}`}>
                            {liveDemo ? team.decision ? 'View assessment' : 'Judge live demo' : 'Open submission'} <ArrowRight size={16} aria-hidden="true" />
                          </Link>
                        ) : data.liveJudgingAvailable ? (
                          <button type="button" className="civic-button" disabled={busy}
                            aria-label={`Judge live demo for ${team.teamName || team.name}`} onClick={() => void run(async () => {
                              const result = await api.openLiveDemoReview(eventId, operating.id, team.id);
                              navigate(`/judging/${result.submissionId}`);
                            }, '')}>Judge live demo <ArrowRight size={16} aria-hidden="true" /></button>
                        ) : <span className="organizer-evidence">{liveDemo ? 'Judging unavailable' : 'Awaiting submission'}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="organizer-round-empty">No teams advanced from the previous round.</p>}
            </section>}

            <div className="organizer-round-records">
              <div className="organizer-round-tabs" role="group" aria-label="Round records">
                <button type="button" aria-pressed={!rankingsVisible} onClick={() => setPanel('submissions')}>
                  {liveDemo ? 'Assessments' : 'Submissions'} <span>{submissions.length}</span>
                </button>
                <button type="button" disabled={!rankingsAvailable} aria-pressed={rankingsVisible} onClick={() => setPanel('rankings')}>
                  Rankings {rankingsAvailable && <span>{ranked.length}</span>}
                </button>
              </div>

              {rankingsVisible ? (
                <section className="organizer-round-list" aria-label="Rankings">
                  <div className="organizer-round-list-heading">
                    <div>
                      <h3>{operating.status === 'published' ? 'Published rankings' : finalRound ? 'Provisional final rankings' : 'Provisional shortlist'}</h3>
                      {ranked.length > 0 && operating.status === 'closed' && !finalRound && operating.qualification.method === 'threshold' &&
                        <p>Teams scoring {operating.qualification.value}+ are qualified. Teams below threshold are marked with ⚠️.</p>}
                      {ranked.length > 0 && operating.status === 'closed' && !finalRound && operating.qualification.method !== 'threshold' &&
                        <p>All qualifying teams are selected by default. Remove teams that should not advance.</p>}
                    </div>
                    {new Set(ranked.map((item) => item.track)).size > 1 && <label className="civic-field organizer-track-filter">
                      <span>Track</span><select value={track} onChange={(event) => setTrack(event.target.value)}>
                        <option value="">All tracks</option>
                        {[...new Set(ranked.map((item) => item.track))].map((name) => <option key={name}>{name}</option>)}
                      </select>
                    </label>}
                  </div>
                  {confirmPublish && <div className="organizer-publish-panel">
                    <div><strong>{selectionCount} selected</strong><p>{ai?.approvalToken
                      ? 'Approve the proposed scores and track decisions together, then publish.'
                      : finalRound ? 'Publishing releases the final results.' : 'Publishing confirms which teams advance.'}</p></div>
                    <div className="civic-actions">
                      <button className="civic-text-link" type="button" disabled={busy}
                        onClick={() => { setConfirmPublish(false); setOverrides({}); }}>Cancel</button>
                      <button className="civic-button civic-button-primary" disabled={busy || Object.values(overrides).some((entry) => !entry.reason.trim())}
                        onClick={() => void run(() => api.changeCompetitionRound(eventId, operating.id, 'publish', Object.entries(overrides).map(([submissionId, entry]) => ({
                          submissionId, ...entry,
                        })), ai?.approvalToken), 'Results published.')}>{ai?.approvalToken ? 'Approve AI scores and publish' : 'Approve and publish results'}</button>
                    </div>
                  </div>}
                  {ranked.length === 0 ? <p className="organizer-round-empty">No projects were approved for ranking.</p> : (
                    <ol className="organizer-ranking-list">
                      {ranked.filter((item) => !track || item.track === track).map((item) => {
                        const isSelected = overrides[item.id]?.qualifies ?? item.qualifies;
                        const qualificationChange = data?.qualificationOverrides?.find((entry) => entry.submissionId === item.id);
                        const teamName = item.teamName || teamNames.get(item.id);
                        const belowThreshold = operating.qualification.method === 'threshold' && item.score < operating.qualification.value;
                        return <li key={item.id} className="organizer-ranking-row" data-selected={isSelected} data-below-threshold={belowThreshold}>
                          <span className="organizer-ranking-number" aria-label={`Rank ${item.rank}`}>{item.rank}</span>
                          <div className="organizer-submission-name">
                            <strong>{item.name}</strong><p>{teamName ? `${teamName} · ${item.track}` : item.track}</p>
                            {belowThreshold && <small style={{color: '#d32f2f'}}>⚠️ Below minimum score ({operating.qualification.value})</small>}
                            {qualificationChange && <small>Selection change · {qualificationChange.reason}</small>}
                          </div>
                          <div className="organizer-ranking-score"><strong>{item.score}<small>/100</small></strong>
                            {item.roundScore !== item.score && <p>{item.roundScore}/100 this round</p>}
                          </div>
                          <span className="organizer-selection">
                            {isSelected ? <Check size={15} aria-hidden="true" style={{color: '#2e7d32'}} /> : <X size={15} aria-hidden="true" style={{color: '#d32f2f'}} />}
                            {isSelected ? 'Qualified' : belowThreshold ? 'Below threshold' : 'Not selected'}
                          </span>
                          {confirmPublish && <div className="organizer-ranking-edit">
                            {overrides[item.id] ? <>
                              <label className="civic-field"><span>Reason for changing {item.name}’s selection</span>
                                <input type="text" maxLength={800} required value={overrides[item.id].reason} onChange={(event) =>
                                  setOverrides({ ...overrides, [item.id]: { ...overrides[item.id], reason: event.target.value } })} />
                              </label>
                              <button type="button" className="civic-button" onClick={() => {
                                const next = { ...overrides }; delete next[item.id]; setOverrides(next);
                              }}>Use policy result</button>
                            </> : <button type="button" className="civic-text-link" onClick={() =>
                              setOverrides({ ...overrides, [item.id]: { qualifies: !item.qualifies, reason: '' } })}>
                              {item.qualifies ? 'Remove from shortlist' : 'Add to shortlist'}
                            </button>}
                          </div>}
                        </li>;
                      })}
                    </ol>
                  )}
                </section>
              ) : (
                <section className="organizer-round-list" aria-label="Submissions">
                  {submissions.length > 0 && (operating.status !== 'published' || ai?.requested) &&
                    <p className="organizer-ai-status" role="status">{aiStatusMessage}</p>}
                  {submissions.length > 0 && <div className="organizer-round-list-heading organizer-submission-toolbar">
                    <label className="organizer-round-search">
                      <Search size={18} aria-hidden="true" />
                      <span className="sr-only">Search submissions</span>
                      <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search teams or projects" />
                    </label>
                    {queryText && <p aria-live="polite">{visibleSubmissions.length} of {submissions.length} submissions</p>}
                  </div>}
                  {visibleSubmissions.length ? (
                    <table className="organizer-submissions-table">
                      <thead><tr><th scope="col">Project</th><th scope="col">Evidence</th><th scope="col">Score</th><th scope="col" className="organizer-submission-action"><span className="sr-only">Review</span></th></tr></thead>
                      <tbody>{visibleSubmissions.map((item) => {
                        const scoreSource = item.proposal ? operating.status === 'published' ? 'AI · approved' : 'AI · proposed'
                          : item.reviewed ? 'Manual review' : undefined;
                        const scorePending = item.aiStatus === 'queued' || item.aiStatus === 'running';
                        return (
                        <tr key={item.id}>
                          <td><div className="organizer-submission-name">
                            <strong>{item.name}</strong><p>{item.teamName} · {item.track}</p>
                            <small className="organizer-submission-mobile">{item.liveReviewOnly ? 'Live presentation' : analysisLabels[item.analysis] ?? 'Unavailable'} · {item.score !== undefined ? `${item.score}/100 · ${scoreSource}` : scorePending ? 'AI pending' : 'Unscored'}{item.decision === 'rejected' ? ' · Rejected' : ''}</small>
                            {item.proposal && <details className="organizer-ai-breakdown">
                              <summary>{operating.status === 'published' ? 'Approved AI score' : 'Proposed AI score'} · {item.score}/100</summary>
                              {item.proposal.trackFit === 'mismatch' && <p>AI flagged this project as outside the selected track.</p>}
                              <p>{item.proposal.feedback}</p>
                              <ul>{item.proposal.criteria.map((criterion) => <li key={criterion.key}>
                                <strong>{operating.criteria.find((row) => row.key === criterion.key)?.title} · {criterion.score}/100</strong>
                                <p>{criterion.reason}</p>
                              </li>)}</ul>
                            </details>}
                            {item.aiError && !item.proposal && !item.reviewed && <small>{item.aiError}</small>}
                          </div></td>
                          <td><span className="organizer-evidence" data-status={item.analysis}>{item.liveReviewOnly ? 'Live presentation' : analysisLabels[item.analysis] ?? 'Unavailable'}</span></td>
                          <td className="organizer-submission-score">{item.score !== undefined ? <>{item.score}<small>/100</small>
                            <p>{scoreSource}{item.decision === 'rejected' ? ' · Rejected' : ''}</p></> :
                            <small>{scorePending ? 'AI pending' : 'Unscored'}</small>}</td>
                          <td className="organizer-submission-action"><Link className="civic-text-link" to={`/judging/${item.id}`} aria-label={`Open review for ${item.teamName || item.name}`}>
                            <span>Open review</span> <ArrowRight size={16} aria-hidden="true" />
                          </Link></td>
                        </tr>
                        );
                      })}</tbody>
                    </table>
                  ) : <p className="organizer-round-empty">{queryText ? 'No submissions match your search.' : liveDemo ? 'No live assessments recorded yet.' : submissions.length === 0 && operating.status !== 'open' ? 'No submissions were received for this round.' : 'No submissions yet — this round is open for teams on the shortlist.'}</p>}
                </section>
              )}
            </div>
          </section>
        )}
      </div>
    )}
  </div>;
}
