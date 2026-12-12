import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { ProjectVersionHistory } from './ProjectVersionHistory.js';
import { AnalysisConsent } from './AnalysisConsent.js';
import { useLocale } from '../context/LocaleContext.js';
import { api } from '../services/api.js';
import {
  loadProjectDraft, projectDraftKey, storeProjectDraft, type ProjectDraft, type ProjectFields,
} from '../services/projectDrafts.js';
import type { Artifact, CompetitionRound } from '../types/competition.js';
import type { EventItem, HackathonSubmissionItem, JudgeVerdict } from '../types/index.js';

type SubmissionEvent = Pick<EventItem, '_id' | 'title'> & { tracks?: string[] };
const defaultTracks = ['Open Innovation'];
const resultLabels: Record<JudgeVerdict, [string, string]> = {
  ACCEPTED: ['Accepted', 'स्वीकृत'],
  WRONG_ANSWER: ['Not accepted', 'अस्वीकृत'],
  COMPILATION_ERROR: ['Repository issue', 'रिपॉझिटरीमध्ये समस्या'],
  PRESENTATION_ERROR: ['Pitch deck issue', 'सादरीकरणात समस्या'],
  TIME_LIMIT_EXCEEDED: ['Deadline exceeded', 'अंतिम मुदत संपली'],
  DISQUALIFIED: ['Rejected', 'नामंजूर'],
  PENDING: ['Under review', 'परीक्षण सुरू आहे'],
  RUNNING: ['Under review', 'परीक्षण सुरू आहे'],
};

function listText(value: unknown, separator: string) {
  if (typeof value === 'string') return value;
  return Array.isArray(value) ? value.filter((entry) => typeof entry === 'string').join(separator) : '';
}

function initialFields(teamName: string, track: string, submission?: HackathonSubmissionItem | null): ProjectFields {
  return {
    teamName: submission?.teamName ?? teamName,
    track: submission?.track || track,
    projectTitle: submission?.projectTitle ?? '',
    description: submission?.description ?? '',
    techStack: listText(submission?.techStack, ', '),
    githubUrl: submission?.githubUrl ?? '',
    commit: submission?.commit ?? '',
    claims: listText(submission?.claims, '\n'),
    prototypeUrl: submission?.prototypeUrl ?? '',
    pptUrl: submission?.pptUrl ?? '',
    pptFileName: submission?.pptFileName ?? '',
    demoVideoUrl: submission?.demoVideoUrl ?? '',
    architectureUrl: submission?.architectureUrl ?? '',
    documentationUrl: submission?.documentationUrl ?? '',
  };
}

export function HackathonSubmissionPanel({ event, onRequestRegister, offlineDraft, round }: {
  event: SubmissionEvent;
  onRequestRegister?: () => void;
  offlineDraft?: ProjectDraft;
  round?: CompetitionRound;
}) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const { locale, t } = useLocale();
  const deckHintId = useId();
  const tracks = event.tracks?.length ? event.tracks : defaultTracks;
  const defaultTrack = tracks.length === 1 ? tracks[0] : '';
  const key = user ? projectDraftKey(user.id, pathname, round?.id) : '';
  const includes = (artifact: Artifact) => !round || round.requiredArtifacts.includes(artifact) || round.optionalArtifacts.includes(artifact);
  const required = (artifact: Artifact) => round
    ? round.requiredArtifacts.includes(artifact) : ['repository', 'prototype', 'pitch'].includes(artifact);
  const defaultTeamName = user?.name ? `${user.name.split(' ')[0]}'s Team` : '';
  const [fields, setFields] = useState(() => ({ ...initialFields(defaultTeamName, defaultTrack), ...offlineDraft?.fields }));
  const [step, setStep] = useState(offlineDraft?.step ?? 0);
  const [declaration, setDeclaration] = useState(Boolean(offlineDraft?.declaration));
  const [deck, setDeck] = useState<File | null>(offlineDraft?.deck ?? null);
  const [isRegistered, setIsRegistered] = useState(Boolean(offlineDraft));
  const [loading, setLoading] = useState(Boolean(key && !offlineDraft));
  const [available, setAvailable] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [canSubmit, setCanSubmit] = useState(true);
  const [published, setPublished] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submission, setSubmission] = useState<HackathonSubmissionItem | null>(null);
  const [draftStatus, setDraftStatus] = useState<'none' | 'saving' | 'saved' | 'error'>(offlineDraft ? 'saved' : 'none');
  const [notice, setNotice] = useState<'none' | 'saved' | 'invalid-deck' | 'submit-failed' | 'stale'>('none');
  const persistenceRevision = useRef(0);
  const editRevision = useRef(0);
  const requestId = useRef(offlineDraft?.requestId);
  const baseVersionId = useRef<string | null | undefined>(offlineDraft?.baseVersionId);
  const submitLock = useRef(false);
  const draftDeleted = useRef(false);

  useEffect(() => {
    if (!key) return;
    const reconnect = () => setAttempt((previous) => previous + 1);
    const disconnect = () => setAvailable(false);
    window.addEventListener('online', reconnect);
    window.addEventListener('offline', disconnect);

    return () => {
      window.removeEventListener('online', reconnect);
      window.removeEventListener('offline', disconnect);
    };
  }, [key]);

  useEffect(() => {
    if (!key || offlineDraft) return;
    let active = true;
    const revision = editRevision.current;

    const load = async () => {
      const [local, remote] = await Promise.allSettled([
        loadProjectDraft(key),
        api.getMySubmissionForEvent(event._id, round?.id),
      ]);
      if (!active) return;

      const draft = local.status === 'fulfilled' ? local.value : undefined;
      const result = remote.status === 'fulfilled' && remote.value.success ? remote.value : null;
      const currentSubmission = result?.submission ?? null;
      setAvailable(Boolean(result));
      if (result) setCanSubmit(result.canSubmit !== false);
      setIsRegistered(result ? Boolean(result.isRegistered) : Boolean(draft));
      setSubmission(currentSubmission);
      setPublished(Boolean(result?.resultsPublished || currentSubmission?.resultsPublished));
      if (editRevision.current === revision) {
        requestId.current = draft?.requestId;
        baseVersionId.current = draft?.baseVersionId ?? currentSubmission?.versionId ?? null;
        if (draft?.baseVersionId === null) baseVersionId.current = null;
        setFields({ ...initialFields(defaultTeamName, defaultTrack, currentSubmission), ...draft?.fields });
        setDeck(draft?.deck ?? null);
        setStep(draft?.step ?? 0);
        setDeclaration(Boolean(draft?.declaration));
        setDraftStatus(local.status === 'rejected' ? 'error' : draft ? 'saved' : 'none');
      }
      setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, [key, event._id, defaultTeamName, defaultTrack, attempt, offlineDraft, round?.id]);

  const persist = async (draft: ProjectDraft | null) => {
    const revision = ++persistenceRevision.current;
    setDraftStatus('saving');
    try {
      await storeProjectDraft(key, draft);
      if (persistenceRevision.current === revision) {
        setDraftStatus(draft ? 'saved' : 'none');
      }
    } catch {
      if (persistenceRevision.current === revision) setDraftStatus('error');
    }
  };

  const snapshot = (values: ProjectFields, file: File | null, nextStep = step, declared = declaration) => ({
    eventId: event._id, title: event.title, tracks, fields: values, deck: file, round,
    requestId: requestId.current, baseVersionId: baseVersionId.current, step: nextStep, declaration: declared,
  });

  const update = (next: ProjectFields, file: File | null = deck) => {
    editRevision.current++;
    requestId.current = undefined;
    setDeclaration(false);
    draftDeleted.current = false;
    setFields(next);
    setDeck(file);
    setNotice('none');
    void persist(snapshot(next, file, step, false));
  };

  const goToStep = (index: number) => {
    setStep(index);
    if (draftStatus !== 'none') {
      editRevision.current++;
      void persist(snapshot(fields, deck, index));
    }
  };

  const selectFile = (file?: File) => {
    if (!file) return;
    if (!/\.(pptx?|pdf)$/i.test(file.name) || file.size > 20 * 1024 * 1024) {
      setNotice('invalid-deck');
      return;
    }
    update({ ...fields, pptUrl: '', pptFileName: '' }, file);
  };

  const discard = () => {
    editRevision.current++;
    draftDeleted.current = true;
    requestId.current = undefined;
    baseVersionId.current = submission?.versionId ?? null;
    setFields(initialFields(defaultTeamName, defaultTrack, submission));
    setDeck(null);
    setDeclaration(false);
    setStep(0);
    setNotice('none');
    void persist(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!tracks.includes(fields.track)) {
      goToStep(0);
      return;
    }
    if (step < 3) {
      goToStep(step + 1);
      return;
    }
    if (!declaration || !available || !canSubmit || submitLock.current || (required('pitch') && !deck && !fields.pptUrl.trim())) return;
    submitLock.current = true;
    setSubmitting(true);
    setNotice('none');
    editRevision.current++;
    try {
      let uploaded = fields;
      requestId.current ??= crypto.randomUUID();
      if (deck) {
        const body = new FormData();
        body.append('ppt', deck);
        const result = await api.uploadSubmissionPpt(body);
        if (!result.success) throw new Error('Upload failed');
        uploaded = { ...fields, pptUrl: result.pptUrl, pptFileName: result.pptFileName };
        setFields(uploaded);
        setDeck(null);
      }
      await persist(snapshot(uploaded, null));
      const result = await api.submitHackathonProject({
        eventId: event._id, roundId: round?.id, ...uploaded, declaration, requestId: requestId.current, baseVersionId: baseVersionId.current,
      });
      if (!result.success || !result.submission) throw new Error('Submission failed');
      setSubmission(result.submission);
      if (round && !round.allowResubmission) setCanSubmit(false);
      setDeclaration(false);
      requestId.current = undefined;
      baseVersionId.current = result.submission.versionId ?? null;
      draftDeleted.current = true;
      await persist(null);
      setNotice('saved');
    } catch (error) {
      setNotice((error as { status?: number }).status === 409 ? 'stale' : 'submit-failed');
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const steps = [
    t('Project details', 'प्रकल्पाची माहिती'),
    t('Proposed solution', 'सुचवलेला उपाय'),
    t('Supporting materials', 'पुरावे आणि सामग्री'),
    t('Review and submit', 'तपासा आणि सादर करा'),
  ];
  const label = {
    projectTitle: t('Project title', 'प्रकल्पाचे शीर्षक'),
    teamName: t('Team name', 'संघाचे नाव'),
    track: t('Track', 'विषयगट'),
    description: t('Project description', 'प्रकल्पाचे वर्णन'),
    techStack: t('Technologies used', 'वापरलेले तंत्रज्ञान'),
    githubUrl: t('GitHub repository URL', 'GitHub रिपॉझिटरीची लिंक'),
    commit: t('Full Git commit SHA (optional)', 'पूर्ण Git कमिट SHA (ऐच्छिक)'),
    prototypeUrl: t('Prototype URL', 'प्रात्यक्षिकाची लिंक'),
    pptUrl: t('Pitch deck link', 'सादरीकरणाची लिंक'),
    demoVideoUrl: t('Demo video URL', 'प्रात्यक्षिक व्हिडिओची लिंक'),
    architectureUrl: t('Architecture document URL', 'आर्किटेक्चर दस्तऐवजाची लिंक'),
    documentationUrl: t('Supporting documentation URL', 'पूरक दस्तऐवजाची लिंक'),
  };
  const input = (name: keyof typeof label, required = false, type = 'text') => (
    <label className="civic-field">
      <span>{label[name]}{required && ' *'}</span>
      <input type={type} required={required} value={fields[name]} onChange={(e) => update({ ...fields, [name]: e.target.value })} />
    </label>
  );

  return (
    <section className="civic-submission" lang={locale} aria-labelledby="submission-title">
      <header>
        <h2 id="submission-title" tabIndex={-1}>{round?.title || t('Submit your innovation', 'तुमचा नवकल्पना प्रकल्प सादर करा')}</h2>
        <p>{round?.instructions || t('Describe your project and share the materials organizers need for their review.', 'तुमच्या प्रकल्पाचे वर्णन करा आणि परीक्षणासाठी लागणारी सामग्री आयोजकांसोबत शेअर करा.')}</p>
      </header>
      {!user ? (
        <div className="civic-actions">
          <Link to={`/login?redirect=${encodeURIComponent(pathname + (round ? '?round=' + encodeURIComponent(round.id) : ''))}`} className="civic-button civic-button-primary">{t('Sign in to submit', 'प्रकल्प सादर करण्यासाठी प्रवेश करा')}</Link>
        </div>
      ) : loading ? (
        <p role="status">{t('Checking registration and local draft…', 'नोंदणी आणि स्थानिक मसुदा तपासत आहोत…')}</p>
      ) : !isRegistered ? (
        <div className="space-y-3">
          <p>{available
            ? t('Register for this hackathon to submit a project.', 'प्रकल्प सादर करण्यासाठी या हॅकाथॉनसाठी नोंदणी करा.')
            : t('Registration could not be checked. Reconnect and try again.', 'नोंदणी तपासता आली नाही. इंटरनेटशी जोडून पुन्हा प्रयत्न करा.')}</p>
          {available && onRequestRegister && <button type="button" className="civic-button civic-button-primary" onClick={onRequestRegister}>{t('Register', 'नोंदणी करा')}</button>}
          {!available && <button type="button" className="civic-button" onClick={() => setAttempt(attempt + 1)}>{t('Try again', 'पुन्हा प्रयत्न करा')}</button>}
        </div>
      ) : (
        <>
          {submission?.resultsPublished ? (
            <div className="civic-status">
              <p><strong>{t('Published result', 'प्रकाशित निकाल')} · {t(...(resultLabels[submission.verdict] ?? resultLabels.PENDING))} · {submission.score}/100</strong></p>
              <p>{submission.judgeSummary}</p>
              <Link className="civic-text-link" to={`/assessments/${submission._id}`}>{t('Read your assessment', 'तुमचे परीक्षण वाचा')}</Link>
            </div>
          ) : submission && <p className="civic-status">{t('Project received. Official results will appear here after organizer review.', 'प्रकल्प मिळाला. आयोजकांच्या परीक्षणानंतर अधिकृत निकाल येथे दिसतील.')}</p>}
          {available && submission?.versionId && <ProjectVersionHistory key={submission.versionId} id={submission._id} />}
          {!available && (
            <div className="civic-status">
              <p>{t('You can edit your draft here. Reconnect to submit it.', 'तुम्ही मसुदा येथे संपादित करू शकता. सादर करण्यासाठी इंटरनेटशी जोडा.')}</p>
              {offlineDraft
                ? <button type="button" className="civic-button" onClick={() => window.location.reload()}>{t('Reload event', 'कार्यक्रम पुन्हा लोड करा')}</button>
                : <button type="button" className="civic-button" onClick={() => setAttempt(attempt + 1)}>{t('Check connection', 'कनेक्शन तपासा')}</button>}
            </div>
          )}
          {round && available && !published && !canSubmit && <p className="civic-status" role="status">
            {submission ? t('Your project is recorded. Submissions are closed or replacements are disabled.', 'प्रकल्प नोंदवला आहे. सादरीकरण बंद आहे किंवा बदल करता येत नाहीत.')
              : !round.eligible ? t('Qualify in the previous round before submitting here.', 'या फेरीसाठी आधीच्या फेरीत पात्र व्हा.')
              : t('This round is outside its submission window.', 'या फेरीची सादरीकरणाची वेळ खुली नाही.')}
          </p>}
          {notice === 'saved' && <p className="civic-status" role="status">{t('Project submitted.', 'प्रकल्प सादर झाला.')}</p>}
          {!published && canSubmit && <form className="civic-form" onSubmit={submit}>
            <fieldset className="civic-form" disabled={submitting}>
              <legend className="civic-kicker mb-2">{step + 1} / {steps.length} · {steps[step]}</legend>
              {step === 0 && <div className="civic-fields">
                {input('projectTitle', true)}
                {input('teamName')}
                <label className="civic-field">
                  <span>{label.track}</span>
                  <select required value={tracks.includes(fields.track) ? fields.track : ''} onChange={(e) => update({ ...fields, track: e.target.value })}>
                    <option value="" disabled>{t('Choose a track', 'विषयगट निवडा')}</option>
                    {tracks.map((track) => <option key={track}>{track}</option>)}
                  </select>
                </label>
                {input('techStack')}
              </div>}
              {step === 1 && <>
              <label className="civic-field">
                <span>{label.description} *</span>
                <textarea rows={4} required value={fields.description} onChange={(e) => update({ ...fields, description: e.target.value })} />
              </label>
              {includes('claims') && <label className="civic-field">
                <span>{t('Feature claims (one per line)', 'वैशिष्ट्यांचे दावे (प्रत्येक ओळीत एक)')}{required('claims') && ' *'}</span>
                <textarea rows={3} required={required('claims')} value={fields.claims} onChange={(e) => update({ ...fields, claims: e.target.value })} />
              </label>}
              </>}
              {step === 2 && <>
              <div className="civic-fields">
                {includes('repository') && input('githubUrl', required('repository'), 'url')}
                {includes('commit') && input('commit', required('commit'))}
                {includes('prototype') && input('prototypeUrl', required('prototype'), 'url')}
                {round && includes('demoVideo') && input('demoVideoUrl', required('demoVideo'), 'url')}
                {round && includes('architecture') && input('architectureUrl', required('architecture'), 'url')}
                {round && includes('documentation') && input('documentationUrl', required('documentation'), 'url')}
              </div>
              {includes('pitch') && <div className="civic-fields">
                <label className="civic-field">
                  <span>{label.pptUrl}{required('pitch') && !deck && ' *'}</span>
                  <input
                    type="text"
                    required={required('pitch') && !deck}
                    value={fields.pptUrl}
                    onChange={(e) => update({ ...fields, pptUrl: e.target.value, pptFileName: '' }, null)}
                  />
                </label>
                <label className="civic-field">
                  <span>{t('Or attach a pitch deck', 'किंवा सादरीकरणाची फाइल जोडा')}</span>
                  <input type="file" accept=".ppt,.pptx,.pdf" aria-describedby={deckHintId} onChange={(e) => {
                    selectFile(e.target.files?.[0]);
                    e.target.value = '';
                  }} />
                  <small id={deckHintId}>{deck?.name || fields.pptFileName || t('PPT, PPTX or PDF, up to 20 MB', 'PPT, PPTX किंवा PDF, कमाल २० MB')}</small>
                </label>
              </div>}
              {round && round.requiredArtifacts.length === 0 && round.optionalArtifacts.length === 0 &&
                <p>{t('This round uses your project description.', 'या फेरीसाठी प्रकल्पाचे वर्णन वापरले जाते.')}</p>}
              </>}
              {step === 3 && <>
                <dl className="civic-evaluation-list">
                  <div className="civic-status"><dt>{label.projectTitle}</dt><dd>{fields.projectTitle}</dd></div>
                  <div className="civic-status"><dt>{label.track}</dt><dd>{fields.track}</dd></div>
                  {includes('pitch') && (deck || fields.pptUrl) && <div className="civic-status break-all"><dt>{label.pptUrl}</dt><dd>{deck?.name || fields.pptFileName || fields.pptUrl}</dd></div>}
                </dl>
                {available && <AnalysisConsent />}
                <label className="flex items-start gap-3">
                  <input required type="checkbox" className="mt-1" checked={declaration} onChange={(event) => {
                    const checked = event.target.checked;
                    setDeclaration(checked);
                    editRevision.current++;
                    void persist(snapshot(fields, deck, step, checked));
                  }} />
                  <span>{t('I confirm that this submission accurately describes our original contribution.', 'या प्रकल्पात आमच्या मूळ योगदानाचे अचूक वर्णन केले आहे, याची मी पुष्टी करतो.')}</span>
                </label>
              </>}
              <div className="civic-actions">
                {step > 0 && <button type="button" className="civic-button" onClick={() => goToStep(step - 1)}>{t('Back', 'मागे')}</button>}
                <button type="submit" disabled={step === 3 && (!available || !canSubmit || submitting)} className="civic-button civic-button-primary">
                  {step < 3 ? t('Continue', 'पुढे जा') : submitting ? t('Submitting…', 'सादर करत आहोत…') : submission ? t('Update project', 'प्रकल्प अद्ययावत करा') : t('Submit project', 'प्रकल्प सादर करा')}
                </button>
                {draftStatus === 'saved' && <button type="button" className="civic-button" onClick={discard}>{t('Discard local draft', 'स्थानिक मसुदा हटवा')}</button>}
              </div>
            </fieldset>
            <p className="civic-draft-status" role="status">
              {draftStatus === 'saving' && t('Saving on this device…', 'या उपकरणावर जतन करत आहोत…')}
              {draftStatus === 'saved' && t('Draft saved on this device.', 'मसुदा या उपकरणावर जतन झाला.')}
              {draftStatus === 'error' && t('Local storage is unavailable. Keep this page open to retain your edits.', 'स्थानिक संचयन उपलब्ध नाही. बदल टिकवण्यासाठी हे पान उघडे ठेवा.')}
              {draftStatus === 'none' && !draftDeleted.current && t('Edits stay on this device until you submit, discard the draft or sign out.', 'तुम्ही सादर करेपर्यंत, मसुदा हटवेपर्यंत किंवा बाहेर पडेपर्यंत बदल या उपकरणावर राहतात.')}
            </p>
            {notice === 'invalid-deck' && <p role="alert">{t('Choose a PPT, PPTX or PDF file up to 20 MB.', '२० MB पर्यंतची PPT, PPTX किंवा PDF फाइल निवडा.')}</p>}
            {notice === 'submit-failed' && <p role="alert">{t('Submission could not be sent. Check your connection and try again.', 'प्रकल्प पाठवता आला नाही. कनेक्शन तपासून पुन्हा प्रयत्न करा.')}</p>}
            {notice === 'stale' && <p role="alert">{t('The submission changed or is closed. Check the current version and deadline.', 'प्रकल्प बदलला आहे किंवा सादरीकरण बंद झाले आहे. सध्याची आवृत्ती आणि अंतिम मुदत तपासा.')}</p>}
          </form>}
        </>
      )}
    </section>
  );
}
