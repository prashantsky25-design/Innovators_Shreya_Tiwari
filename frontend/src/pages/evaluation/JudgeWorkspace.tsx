import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { queuedReviewPath, roundManagementPath, type CompetitionRound, type Criterion } from '../../types/competition.js';
import { api, resolveAssetUrl } from '../../services/api.js';

type Assessment = { roundId?: string; score: number; note: string; reviewer: string };
type Evidence = {
  _id: string;
  claim?: string;
  finding: string;
  status: string;
  source: { kind: string; path?: string; url?: string; line?: number; page?: number; sha256?: string };
};
type Workspace = {
  competitionRound?: CompetitionRound;
  competitionEventId?: string;
  scoringAvailable?: boolean;
  directLiveDecision?: boolean;
  liveReviewOnly?: boolean;
  decision?: { score: number; status: 'approved' | 'rejected' };
  requiredHumanReviews?: number;
  project: { demoVideoUrl?: string; architectureUrl?: string; documentationUrl?: string; _id: string; versionId?: string; projectTitle: string; teamName?: string; track: string; description: string; githubUrl: string; prototypeUrl: string; pptUrl: string; pptFileName?: string; commit?: string; claims?: string[] };
  trackVerificationRequired: boolean;
  trackAvailable: boolean;
  rounds: {
    id?: string; title: string; weight: number;
    rubric: { criteria: Criterion[] };
    ownReview?: Assessment;
  }[];
  manages: boolean;
  reviewed: boolean;
  published: boolean;
  analysisStatus: string;
  ownReview?: Assessment;
  reviews: Assessment[];
  reviewCount: number;
  requiredCount: number;
  assignedReviewsComplete: boolean;
  warnings: string[];
  evidence: Evidence[];
  advice: { index: number; action: 'inspect_source' | 'request_demo' | 'clarify_claim'; model: string }[];
  corrections: { evidenceId: string; reviewer: string; reason: string; status: string; at: string }[];
  appeal?: { reason?: string; response?: string };
};

export function JudgeAssignments() {
  const [list, setList] = useState<{ _id: string; projectTitle: string; eventId: { title: string } }[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.getJudgeAssignments().then((result) => { if (active) setList(result.submissions); })
      .catch((problem: Error) => { if (active) setError(problem.message); });
    return () => { active = false; };
  }, []);
  return <div className="civic-container civic-workspace">
    <h1>Assigned assessments</h1>
    {error && <p role="alert">{error}</p>}
    {list && (list.length ? <ul className="civic-evaluation-list">{list.map((item) => <li key={item._id}>
      <div><strong>{item.projectTitle}</strong><p>{item.eventId?.title}</p></div>
      <Link to={`/judging/${item._id}`} className="civic-button">Open assessment</Link>
    </li>)}</ul> : <p className="civic-status">Nothing has been assigned to you yet.</p>)}
  </div>;
}

export function JudgeWorkspace() {
  const { id = '' } = useParams();
  return <ProjectReview key={id} id={id} />;
}

function ProjectReview({ id }: { id: string }) {
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const [workspace, setWorkspace] = useState<Workspace>();
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [scores, setScores] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');
  const [decision, setDecision] = useState<'approved' | 'rejected'>('approved');
  const [feedback, setFeedback] = useState('');
  const [trackVerified, setTrackVerified] = useState(false);
  const [resolution, setResolution] = useState('');
  const [judge, setJudge] = useState('');
  const [artifactTab, setArtifactTab] = useState<'materials' | 'pitch' | 'evidence'>('materials');
  const [evidenceSearch, setEvidenceSearch] = useState('');
  const [preview, setPreview] = useState('');
  const [previewStatus, setPreviewStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [appealResponse, setAppealResponse] = useState('');
  const [correction, setCorrection] = useState<{ id: string; status: string; reason: string }>();

  useEffect(() => {
    let active = true;
    api.getReviewWorkspace(id).then((result) => {
      if (active) setWorkspace(result);
    }).catch((error: Error) => {
      if (active) setMessage(error.message);
    });
    return () => { active = false; };
  }, [id, refresh]);

  const previewDeck = workspace?.project.pptUrl;
  const previewName = workspace?.project.pptFileName;
  const previewAvailable = Boolean(previewDeck?.startsWith('/api/submissions/decks/') && previewName?.toLowerCase().endsWith('.pdf'));
  useEffect(() => {
    if (artifactTab !== 'pitch' || !previewAvailable || !previewDeck) return;
    const controller = new AbortController();
    let objectUrl = '';
    setPreviewStatus('loading');
    setPreview('');
    api.getProjectDeck(previewDeck, controller.signal).then((blob) => {
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob.slice(0, blob.size, 'application/pdf'));
      setPreview(objectUrl);
      setPreviewStatus('idle');
    }).catch(() => { if (!controller.signal.aborted) setPreviewStatus('error'); });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [artifactTab, previewAvailable, previewDeck]);

  const save = async (action: () => Promise<unknown>, confirmation: string) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      setMessage(confirmation);
      setRefresh((value) => value + 1);
      return true;
    } catch (error) {
      setMessage((error as Error).message);
      return false;
    }
    finally { setBusy(false); }
  };

  if (!workspace) return <div className="civic-container civic-workspace" role="status">{message || 'Loading assessment…'}</div>;
  const { project, rounds, ownReview, manages, reviewed, published } = workspace;
  const readOnly = reviewed || published;
  const scoringAvailable = workspace.scoringAvailable !== false;
  const competitionRound = workspace.competitionRound;
  const liveDemo = competitionRound?.type === 'LIVE_DEMO';
  const directLive = liveDemo && workspace.directLiveDecision;
  const eventId = workspace.competitionEventId;
  const returnToRound = manages && eventId && competitionRound ? roundManagementPath(eventId, competitionRound.id) : undefined;
  const inQueue = Boolean(returnToRound && query.get('queue') === 'round');
  const currentVersion = project.versionId;
  const activeRound = rounds.find((round) => !round.ownReview);
  const multipleRounds = rounds.length > 1;
  const disagreement = rounds.some((round) => {
    const totals = workspace.reviews.filter((review) => review.roundId === round.id).map((review) => review.score);
    return totals.length > 1 && Math.max(...totals) - Math.min(...totals) >= 20;
  });
  const saveReview = (event: FormEvent) => {
    event.preventDefault();
    if (!currentVersion || !activeRound) return;
    if (directLive) {
      void save(() => api.recordLiveDemoDecision(id, {
        versionId: currentVersion, scores, status: decision, note, trackVerified,
      }), decision === 'approved' ? 'Live demo approved. Marks saved.' : 'Live demo declined. Marks saved.');
      return;
    }
    void save(async () => {
      await api.saveIndependentReview(id, { versionId: currentVersion, roundId: activeRound.id, scores, note });
      setScores({});
      setNote('');
    }, multipleRounds ? `${activeRound.title} scores saved.` : 'Independent assessment recorded.');
  };

  async function nextSubmission() {
    if (!eventId || !competitionRound || !returnToRound) return;
    setBusy(true);
    try {
      const { submissions = [] } = await api.getCompetitionManagement(eventId, competitionRound.id) as {
        submissions?: { id: string; reviewed: boolean; proposal?: unknown }[];
      };
      const current = submissions.findIndex((item) => item.id === id);
      const remaining = [...submissions.slice(current + 1), ...submissions.slice(0, Math.max(current, 0))];
      const next = remaining.find((item) => !item.reviewed && !item.proposal);
      navigate(next ? queuedReviewPath(next.id) : returnToRound, { replace: true });
    } catch {
      setMessage('The review queue could not be loaded. Try again or return to the round.');
    } finally {
      setBusy(false);
    }
  }

  async function nextLiveTeam() {
    if (!eventId || !competitionRound) return;
    setBusy(true);
    setMessage('');
    try {
      let nextId: string | undefined;
      if (manages) {
        const current = await api.getCompetitionManagement(eventId, competitionRound.id) as {
          liveJudgingAvailable?: boolean;
          qualifiedTeams?: { id: string; submissionId?: string; decision?: string }[];
          submissions?: { id: string; reviewed: boolean }[];
        };
        if (!current.liveJudgingAvailable) {
          navigate(returnToRound ?? '/judging', { replace: true });
          return;
        }
        if (current.qualifiedTeams) {
          const roster = current.qualifiedTeams;
          const index = roster.findIndex((team) => team.submissionId === id);
          const next = [...roster.slice(index + 1), ...roster.slice(0, Math.max(0, index))]
            .find((team) => !team.decision);
          nextId = next?.submissionId ?? (next && (await api.openLiveDemoReview(eventId, competitionRound.id, next.id)).submissionId);
        } else {
          const entries = current.submissions ?? [];
          const index = entries.findIndex((team) => team.id === id);
          nextId = [...entries.slice(index + 1), ...entries.slice(0, Math.max(0, index))]
            .find((team) => !team.reviewed)?.id;
        }
      } else {
        const { submissions } = await api.getJudgeAssignments(true) as {
          submissions: { _id: string; competitionRoundId?: string; eventId?: { _id: string } }[];
        };
        nextId = submissions.find((team) => team._id !== id && team.eventId?._id === eventId &&
          team.competitionRoundId === competitionRound.id)?._id;
      }
      if (nextId) navigate(`/judging/${nextId}`);
      else navigate(returnToRound ?? '/judging', { replace: true });
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function recordDecision(event: FormEvent) {
    event.preventDefault();
    const saved = await save(() => api.humanReviewSubmission(id, {
      versionId: currentVersion, status: decision, note: feedback,
      disagreementReason: resolution, score: scores.legacy, trackVerified,
    }), 'Official decision recorded. Publish results from the event workspace.');
    if (saved && inQueue && !liveDemo) await nextSubmission();
  }

  return (
    <div className="civic-container civic-workspace competition-workspace">
      <div className="civic-actions">
        <Link className="civic-text-link" to={returnToRound ?? '/judging'}>{returnToRound ? 'Back to round' : 'Assigned assessments'}</Link>
        {inQueue && !liveDemo && <button className="civic-button" type="button" disabled={busy}
          onClick={() => void nextSubmission()}>{reviewed ? 'Next submission' : 'Review another submission'}</button>}
      </div>
      <header className="competition-heading">
        <p className="civic-kicker">{competitionRound?.title ?? 'Project assessment'}</p>
        <h1>{project.projectTitle}</h1>
        {project.teamName && <p style={{fontSize: '1.25rem', fontWeight: 600, color: '#1976d2', marginTop: '0.5rem'}}>
          👥 Team: {project.teamName}
        </p>}
      </header>
      {message && <p className="civic-status" role="status">{message}</p>}
      {multipleRounds && currentVersion && <section className="civic-submission">
        <h2>Judging rounds</h2>
        <ol className="civic-evaluation-list">{rounds.map((round, index) => (
          <li key={round.id} aria-current={round === activeRound && !readOnly ? 'step' : undefined}>
            <strong>{index + 1}. {round.title}</strong>
            <span>{round.weight}% of final score</span>
            <span>{round.ownReview ? `Scored · ${round.ownReview.score}/100` : round === activeRound && !readOnly ? 'Current round' : 'Awaiting score'}</span>
          </li>
        ))}</ol>
      </section>}
      <div className="review-layout">
        <nav className="review-side" aria-label="Review materials">
          <h2>Review materials</h2>
          <button className="civic-button" type="button" aria-pressed={artifactTab === 'materials'} onClick={() => setArtifactTab('materials')}>{workspace.liveReviewOnly ? 'Project details' : 'Submission'}</button>
          {previewAvailable && <button className="civic-button" type="button" aria-pressed={artifactTab === 'pitch'} onClick={() => setArtifactTab('pitch')}>Pitch viewer</button>}
          {ownReview && <button className="civic-button" type="button" aria-pressed={artifactTab === 'evidence'} onClick={() => setArtifactTab('evidence')}>Findings</button>}
        </nav>
        <div className="review-materials">
        {artifactTab === 'materials' &&       <section className="civic-submission">
        <h2>Submitted materials</h2>
        {project.teamName && <div style={{padding: '12px 16px', background: '#e3f2fd', borderRadius: '8px', marginBottom: '16px', borderLeft: '4px solid #1976d2'}}>
          <p style={{margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#1565c0'}}>
            👥 Team: {project.teamName}
          </p>
        </div>}
        <p><strong>Track</strong> · {project.track}</p>
        <p className="whitespace-pre-wrap">{project.description}</p>
        {workspace.liveReviewOnly && <p>Project details are from the previous round.</p>}
        {project.commit && <p className="civic-kicker break-all">Commit {project.commit}</p>}
        {Boolean(project.claims?.length) && <ul className="list-disc pl-6">{project.claims?.map((claim, index) => <li key={index}>{claim}</li>)}</ul>}
        <div className="civic-actions">
          {project.githubUrl && <a className="civic-button" href={project.commit ? `${project.githubUrl}/tree/${project.commit}` : project.githubUrl} target="_blank" rel="noreferrer">Repository</a>}
          {project.prototypeUrl && <a className={`civic-button ${activeRound?.id === 'demo' ? 'civic-button-primary' : ''}`} href={project.prototypeUrl} target="_blank" rel="noreferrer">Prototype</a>}
          {project.pptUrl && (project.pptUrl.startsWith('/api/submissions/decks/')
            ? <button className={`civic-button ${activeRound?.id === 'pitch' ? 'civic-button-primary' : ''}`} type="button" disabled={busy}
              onClick={() => void api.downloadProjectDeck(project.pptUrl, project.pptFileName ?? '').catch((error: Error) => setMessage(error.message))}>Download pitch deck</button>
            : <a className={`civic-button ${activeRound?.id === 'pitch' ? 'civic-button-primary' : ''}`} href={resolveAssetUrl(project.pptUrl)} target="_blank" rel="noreferrer">Pitch deck</a>)}
          {project.demoVideoUrl && <a className="civic-button" href={project.demoVideoUrl} target="_blank" rel="noreferrer">Watch submitted demo</a>}
          {project.architectureUrl && <a className="civic-button" href={project.architectureUrl} target="_blank" rel="noreferrer">Architecture</a>}
          {project.documentationUrl && <a className="civic-button" href={project.documentationUrl} target="_blank" rel="noreferrer">Documentation</a>}
        </div>
      </section>}
        {artifactTab === 'pitch' && <section className="civic-submission">
          <h2>Pitch presentation</h2>
          {previewStatus === 'loading' && <p role="status">Loading deck…</p>}
          {previewStatus === 'error' && <p role="alert">The preview is unavailable.</p>}
          {previewDeck && <div className="civic-actions">
            {preview && <a className="civic-button" href={preview} target="_blank" rel="noreferrer">Open pitch PDF</a>}
            <button className="civic-button" type="button" onClick={() =>
              void api.downloadProjectDeck(previewDeck, previewName ?? '').catch((error: Error) => setMessage(error.message))}>Download pitch deck</button>
          </div>}
          {preview && <object className="review-preview" data={preview} type="application/pdf" aria-label="Submitted pitch PDF" />}
        </section>}
      {ownReview && artifactTab === 'evidence' && <section className="civic-submission">
        <header><h2>Evidence review</h2><p>{multipleRounds ? `Your ${rounds[rounds.length - 1].title} score is ${ownReview.score}/100.` : `Your independent score is ${ownReview.score}/100.`}</p></header>
        <div className="civic-actions">
          <span className="civic-kicker">{workspace.analysisStatus.replace(/_/g, ' ')}</span>
          {['queued', 'running'].includes(workspace.analysisStatus) && <button className="civic-button" onClick={() => setRefresh((value) => value + 1)}>Refresh analysis</button>}
          {workspace.analysisStatus === 'failed' && manages && !readOnly && <button className="civic-button" disabled={busy} onClick={() => void save(() => api.rejudgeSubmission(id), 'Evaluation queued.')}>Retry analysis</button>}
        </div>
        {workspace.warnings.map((warning) => <p key={warning}>{warning}</p>)}
        {workspace.advice.length > 0 && <div className="civic-status">
          <strong>AI review suggestions</strong>
          <ul>{workspace.advice.map(({ index, action }, position) => {
            const item = workspace.evidence[index];
            const labels = { inspect_source: 'Inspect source', request_demo: 'Request a demonstration', clarify_claim: 'Clarify with the team' };
            return item && <li key={position}><a className="civic-text-link" href={`#finding-${item._id}`}>{labels[action]} · {item.claim || item.source.kind}</a></li>;
          })}</ul>
        </div>}
        {workspace.evidence.length > 0 && <label className="civic-field"><span>Search findings</span>
          <input type="search" value={evidenceSearch} onChange={(event) => setEvidenceSearch(event.target.value)} />
        </label>}
        <ul className="civic-evaluation-list">{workspace.evidence.filter((item) =>
          [item.claim, item.finding, item.source.path].some((value) => value?.toLowerCase().includes(evidenceSearch.trim().toLowerCase()))
        ).map((item) => {
          const correctionHistory = workspace.corrections.filter((entry) => entry.evidenceId === item._id);
          const latest = correctionHistory.at(-1);
          return <li key={item._id} id={`finding-${item._id}`} className="scroll-mt-24">
            <div>
              <strong>{item.claim || item.source.kind.replace(/_/g, ' ')}</strong>
              <p>{item.finding}</p>
              {item.source.path && <p className="break-all">{item.source.path}{item.source.line ? ` · Line ${item.source.line}` : ''}{item.source.page ? ` · Page ${item.source.page}` : ''}</p>}
              {item.source.url && <a className="civic-text-link" target="_blank" rel="noreferrer" href={item.source.url}>Inspect source</a>}
              {correctionHistory.length > 0 && <details><summary>Correction history</summary>
                {correctionHistory.map((entry) => <p key={entry.at}>{entry.status.replace(/_/g, ' ')} · {entry.reason}</p>)}
              </details>}
            </div>
            <span className="civic-kicker">{(latest?.status ?? item.status).replace(/_/g, ' ')}</span>
            {manages && !readOnly && <button className="civic-button" onClick={() => setCorrection({ id: item._id, status: 'verified', reason: '' })}>Correct finding</button>}
          </li>;
        })}</ul>
        {workspace.evidence.length === 0 && <p>No automated findings are available for this submission.</p>}
        {correction && currentVersion && <form className="civic-form" onSubmit={(event) => {
          event.preventDefault();
          void save(async () => {
            await api.correctEvidence(id, { evidenceId: correction.id, status: correction.status, reason: correction.reason, versionId: currentVersion });
            setCorrection(undefined);
          }, 'Evidence correction saved.');
        }}>
          <label className="civic-field">Corrected finding status<select value={correction.status} onChange={(event) => setCorrection({ ...correction, status: event.target.value })}>
            <option value="verified">Verified</option><option value="partially_verified">Partially verified</option><option value="unverified">Unverified</option>
          </select></label>
          <label className="civic-field">Reason<textarea required maxLength={800} value={correction.reason} onChange={(event) => setCorrection({ ...correction, reason: event.target.value })} /></label>
          <button className="civic-button" disabled={busy}>Save correction</button>
        </form>}
      </section>}
        </div>
        <aside className="review-scoring" aria-label="Human review">
        {!scoringAvailable && !readOnly && <p className="civic-status">{liveDemo ? 'Scoring opens during the Live Demo evaluation window.' : 'Scoring is available after submissions close and during the evaluation window.'}</p>}
      {manages && !readOnly && currentVersion && <form className="civic-submission" onSubmit={(event) => {
        event.preventDefault();
        void save(async () => { await api.assignJudge(id, judge); setJudge(''); }, 'Judge assigned.');
      }}>
        <h2>Assign an independent judge</h2>
        <div className="civic-actions">
          <label className="civic-field">NexusGate account email<input type="email" required value={judge} onChange={(event) => setJudge(event.target.value)} /></label>
          <button className="civic-button" disabled={busy}>Assign judge</button>
        </div>
      </form>}
      {currentVersion && activeRound && !readOnly && scoringAvailable && <form className="civic-submission" onSubmit={saveReview}>
        <h2>{multipleRounds || competitionRound ? `Score ${activeRound.title}` : 'Independent assessment'}</h2>
        <p>{liveDemo ? 'Enter marks from the team’s presentation on your video call.' : 'Score each criterion from 0 to 100. Blank scores count as 0. Evidence becomes available after you save.'}</p>
        <div className="civic-form">{activeRound.rubric.criteria.map((criterion) => <label className="civic-field" key={criterion.key}>
          <span>{criterion.title} · {criterion.weight}%</span>
          {criterion.description && <small>{criterion.description}</small>}
          {criterion.anchor && <small>Scoring anchor · {criterion.anchor}</small>}
          <input type="number" min={0} max={100} required={Boolean(directLive)} placeholder={directLive ? '0–100' : '0'} value={scores[criterion.key] ?? ''}
            onChange={(event) => {
              const value = event.target.valueAsNumber;
              const next = { ...scores };
              if (Number.isNaN(value)) delete next[criterion.key];
              else next[criterion.key] = value;
              setScores(next);
            }} />
        </label>)}</div>
        {directLive && <>
          <label className="civic-field">Decision<select value={decision} onChange={(event) => setDecision(event.target.value === 'rejected' ? 'rejected' : 'approved')}>
            <option value="approved">Approve</option>
            <option value="rejected">Decline</option>
          </select></label>
          {decision === 'approved' && !workspace.trackAvailable && <p className="civic-status">The selected track is unavailable for this competition.</p>}
          {decision === 'approved' && workspace.trackAvailable && workspace.trackVerificationRequired && <label className="check-line">
            <input type="checkbox" required checked={trackVerified} onChange={(event) => setTrackVerified(event.target.checked)} />
            The presentation fits the {project.track} track.
          </label>}
        </>}
        <label className="civic-field">{directLive && decision === 'rejected' ? 'Reason for declining' : 'Assessment notes (optional)'}
          <textarea required={Boolean(directLive && decision === 'rejected')} maxLength={2500} rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
        </label>
        <button className="civic-button civic-button-primary" disabled={busy || (directLive && decision === 'approved' && !workspace.trackAvailable)}>
          {directLive ? decision === 'approved' ? 'Approve and save marks' : 'Decline and save marks' : multipleRounds ? 'Save round scores' : 'Save independent assessment'}
        </button>
      </form>}
      {manages && !readOnly && scoringAvailable && (!currentVersion || ownReview) && <form className="civic-submission" onSubmit={recordDecision}>
        <h2>Final approval</h2>
        {currentVersion && <p>{workspace.reviewCount} assessments recorded · {workspace.requiredCount} assigned judges</p>}
        {workspace.reviews.map((review) => <p key={`${review.reviewer}-${review.roundId ?? 'single'}`}>
          {multipleRounds && `${rounds.find((round) => round.id === review.roundId)?.title} · `}{review.score}/100 · {review.note}
        </p>)}
        {!currentVersion && <label className="civic-field">Manual score (defaults to 0)<input type="number" min={0} max={100} placeholder="0" value={scores.legacy ?? ''}
          onChange={(event) => {
            const score = event.target.valueAsNumber;
            setScores(Number.isNaN(score) ? {} : { legacy: score });
          }} /></label>}
        {disagreement && <label className="civic-field">Resolve the score disagreement<textarea required maxLength={800} value={resolution} onChange={(event) => setResolution(event.target.value)} /></label>}
        <label className="civic-field">Decision<select value={decision} onChange={(event) => setDecision(event.target.value === 'approved' ? 'approved' : 'rejected')}>
          <option value="approved">Accept project</option><option value="rejected">Reject project</option>
        </select></label>
        {decision === 'approved' && !workspace.trackAvailable &&
          <p className="civic-status">This project was submitted under a track the hackathon does not offer.</p>}
        {decision === 'approved' && workspace.trackAvailable && workspace.trackVerificationRequired &&
          <label className="check-line">
            <input type="checkbox" required checked={trackVerified} onChange={(event) => setTrackVerified(event.target.checked)} />
            The submitted work fits the {project.track} track.
          </label>}
        <label className="civic-field">{decision === 'rejected' ? 'Reason for rejection' : 'Feedback for the team (optional)'}
          <textarea required={decision === 'rejected'} maxLength={2500} rows={4} value={feedback} onChange={(event) => setFeedback(event.target.value)} />
        </label>
        <button className="civic-button civic-button-primary" disabled={busy || !workspace.assignedReviewsComplete ||
          (decision === 'approved' && !workspace.trackAvailable)}>{inQueue && !liveDemo ? 'Record decision and continue' : 'Record official decision'}</button>
      </form>}
      {reviewed && <p className="civic-status">{liveDemo && workspace.decision
        ? `${workspace.decision.status === 'approved' ? 'Approved' : 'Declined'} · ${workspace.decision.score}/100`
        : 'The official decision is recorded.'} {published && <Link to={`/assessments/${id}`} className="civic-text-link">View published report</Link>}</p>}
      {liveDemo && eventId && scoringAvailable && !published && (reviewed || ownReview) && (
        <button className="civic-button civic-button-primary" type="button" disabled={busy} onClick={() => void nextLiveTeam()}>
          Next team <ArrowRight size={16} aria-hidden="true" />
        </button>
      )}
      {workspace.appeal?.reason && <form className="civic-submission" onSubmit={(event) => {
        event.preventDefault();
        void save(() => api.resolveAppeal(id, appealResponse), 'Appeal response recorded.');
      }}>
        <h2>Participant appeal</h2><p>{workspace.appeal.reason}</p>
        {workspace.appeal.response ? <p>{workspace.appeal.response}</p> : <>
          <label className="civic-field">Response<textarea required maxLength={2500} value={appealResponse} onChange={(event) => setAppealResponse(event.target.value)} /></label>
          <button className="civic-button" disabled={busy}>Resolve appeal</button>
        </>}
      </form>}
      </aside>
      </div>
    </div>
  );
}
