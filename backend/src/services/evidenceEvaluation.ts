import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { analysisPermission, scoringPermission } from '../models/Consent.js';
import { EvaluationRun, PitchArtifact, type Evidence } from '../models/EvaluationArtifacts.js';
import { HackathonSubmission, RoundSubmission, type ProjectVersion } from '../models/HackathonSubmission.js';
import { getEvidenceAdvice } from './evidenceAdvice.js';
import { extractDeck } from './projectArtifacts.js';

const termPattern = /[\p{L}\p{N}]{3,}/gu;
const stopTerms = new Set(['the', 'and', 'for', 'with', 'from', 'our', 'this', 'that', 'using', 'app', 'allows']);
const terms = (value: string) => (value.toLowerCase().match(termPattern) ?? []).filter((term) => !stopTerms.has(term));

async function githubJson(endpoint: string, checkPermission: () => Promise<void>, maxBytes = 1_500_000) {
  await checkPermission();
  const response = await fetch('https://api.github.com' + endpoint, {
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'NexusGate-evaluation' },
  });
  if (!response.ok || !response.body) throw new Error('GitHub artifact unavailable.');
  const reader = response.body.getReader();
  let size = 0;
  const chunks: Buffer[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) throw new Error('GitHub artifact exceeded the analysis limit.');
      chunks.push(Buffer.from(value));
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } finally {
    await reader.cancel().catch(() => {});
  }
}

async function repositoryEvidence(version: ProjectVersion, checkPermission: () => Promise<void>) {
  if (!version.commit) throw new Error('Enter a full commit SHA to enable repository analysis.');
  const url = new URL(version.githubUrl);
  const [owner, repo] = url.pathname.split('/').filter(Boolean);
  const repository = [owner, repo].map(encodeURIComponent).join('/');
  const api = '/repos/' + repository;
  const web = 'https://github.com/' + repository;
  const commit = await githubJson(`${api}/git/commits/${version.commit}`, checkPermission);
  if (commit.sha !== version.commit || !/^[a-f0-9]{40}$/.test(commit.tree?.sha)) throw new Error('The submitted commit could not be verified.');
  const contents = await githubJson(`${api}/git/trees/${commit.tree.sha}?recursive=1`, checkPermission);
  if (!Array.isArray(contents.tree)) throw new Error('Repository tree unavailable.');
  const files = contents.tree.filter((entry) => entry.type === 'blob' && entry.mode === '100644' &&
    typeof entry.path === 'string' && /^[a-f0-9]{40}$/.test(entry.sha) && entry.size <= 80_000 &&
    !/(?:^|\/)(?:node_modules|vendor|dist|build|\.git)\//i.test(entry.path) &&
    /\.(?:[cm]?[jt]sx?|py|java|go|rs|rb|php|vue|svelte|md)$/i.test(entry.path));
  const claims = version.claims.map((claim) => ({ claim, keys: [...new Set(terms(claim))] }));
  const relevance = (file: { path: string }) => {
    const fileTerms = terms(file.path);
    return claims.reduce((sum, claim) => sum + claim.keys.filter((key) => fileTerms.includes(key)).length, 0);
  };
  files.sort((a, b) => relevance(b) - relevance(a) || a.path.localeCompare(b.path));
  const evidence: Evidence[] = [{
    finding: `GitHub commit resolved. The returned tree contains ${contents.tree.length} entries.`,
    status: 'observed',
    source: { kind: 'repository', url: `${web}/tree/${version.commit}` },
  }];
  const matches = new Map<string, { score: number; path: string; line: number }>();
  for (const file of files.slice(0, 8)) {
    if (!claims.length) break;
    const blob = await githubJson(`${api}/git/blobs/${file.sha}`, checkPermission, 150_000);
    if (blob.encoding !== 'base64' || typeof blob.content !== 'string') continue;
    const lines = Buffer.from(blob.content, 'base64').toString('utf8').split(/\r?\n/);
    for (const [index, line] of lines.entries()) {
      const lineTerms = new Set(terms(line));
      for (const claim of claims) {
        const score = claim.keys.filter((key) => lineTerms.has(key)).length;
        if (score >= Math.min(2, claim.keys.length) && score > (matches.get(claim.claim)?.score ?? 0)) {
          matches.set(claim.claim, { score, path: file.path, line: index + 1 });
        }
      }
    }
  }
  for (const { claim } of claims) {
    const match = matches.get(claim);
    evidence.push(match ? {
      claim, finding: 'Related terms occur in this file. Inspect the implementation before validating the claim.',
      status: 'candidate',
      source: {
        kind: 'source_code', path: match.path, line: match.line,
        url: `${web}/blob/${version.commit}/${match.path.split('/').map(encodeURIComponent).join('/')}#L${match.line}`,
      },
    } : {
      claim, finding: 'The sampled files yielded no matching source reference.',
      status: 'manual_review', source: { kind: 'claim' },
    });
  }
  return { evidence, warning: contents.truncated || files.length > 8 ? 'Repository analysis sampled up to eight source files.' : undefined };
}

async function processWork() {
  // Scheduling is recoverable from the consent revision stored with the snapshot.
  for (const model of [HackathonSubmission, RoundSubmission]) {
    const pending = await model.find({ analysisPending: true }).select('versionId eventId competitionRoundId +versions').limit(10);
    for (const submission of pending) {
      for (const version of submission.versions) {
        if (!version.consentRevision || version.modules?.length === 0) continue;
        await EvaluationRun.updateOne({ versionId: version._id }, {
          $setOnInsert: {
            submissionId: submission._id, eventId: submission.eventId, competitionRoundId: submission.competitionRoundId,
            consentRevision: version.consentRevision, status: 'queued',
          },
        }, { upsert: true }).catch((error) => { if (error?.code !== 11000) throw error; });
      }
      await model.updateOne({ _id: submission._id, versionId: submission.versionId }, { analysisPending: false });
    }
  }

  const now = new Date();
  await EvaluationRun.updateMany({ status: 'running', leaseUntil: { $lte: now }, attempts: { $gte: 3 } },
    { $set: { status: 'failed', error: 'The worker stopped repeatedly.' }, $unset: { leaseId: '', leaseUntil: '' } });
  const leaseId = randomUUID();
  const run = await EvaluationRun.findOneAndUpdate({
    attempts: { $lt: 3 },
    $or: [{ status: 'queued' }, { status: 'running', leaseUntil: { $lte: now } }],
  }, {
    $set: { status: 'running', leaseId, leaseUntil: new Date(now.getTime() + 240_000) },
    $inc: { attempts: 1 },
  }, { sort: { createdAt: 1 }, new: true });
  if (!run) return;

  const model = run.competitionRoundId ? RoundSubmission : HackathonSubmission;
  const submission = await model.findById(run.submissionId).select('userId versionId +versions');
  const version = submission?.versions.find((item) => item._id.equals(run.versionId));
  const checkPermission = async () => {
    if (!submission || !version || !await analysisPermission(submission.userId, run.consentRevision)) {
      throw new Error('Permission withdrawn');
    }
  };
  const query = { _id: run._id, leaseId };
  const release = { leaseId: '', leaseUntil: '' };
  try {
    await checkPermission();
    const warnings: string[] = [];
    const evidence: Evidence[] = [];
    const modules = version.modules ?? ['repository', 'pitch'];
    if (modules.includes('repository')) try {
      const result = await repositoryEvidence(version, checkPermission);
      evidence.push(...result.evidence);
      if (result.warning) warnings.push(result.warning);
    } catch (error) {
      warnings.push(error.message);
    }
    await checkPermission();
    if (modules.includes('pitch') && version.deckId) {
      try {
        const deck = await PitchArtifact.findById(version.deckId);
        if (!deck || deck.sha256 !== version.deckSha256) throw new Error('Pitch deck unavailable for this version.');
        const pages = (await extractDeck(deck._id, deck.storageKey, deck.sha256)).filter((page) => page.text.trim());
        if (!pages.length) throw new Error('No text was extracted from the sampled pitch pages.');
        evidence.push({
          finding: `Extracted text from ${pages.length} sampled pages or slides.`, status: 'observed',
          source: { kind: 'pitch', path: path.basename(deck.name), sha256: deck.sha256 },
        });
        for (const claim of version.claims) {
          const keys = [...new Set(terms(claim))];
          const match = keys.length > 0 && pages.find((page) => {
            const pageTerms = new Set(terms(page.text));
            return keys.filter((key) => pageTerms.has(key)).length >= Math.min(2, keys.length);
          });
          if (match) evidence.push({
            claim, finding: 'The pitch text mentions terms related to this claim.', status: 'candidate',
            source: { kind: 'pitch', path: path.basename(deck.name), page: match.page, sha256: deck.sha256 },
          });
        }
      } catch (error) {
        warnings.push(error.message === 'Legacy .ppt requires manual review.' ? error.message : 'The pitch deck could not be parsed for text.');
      }
    } else if (modules.includes('pitch')) {
      warnings.push('Pitch review requires an uploaded deck for text analysis.');
    }
    const adviceConsent = evidence.length && await scoringPermission(submission.userId);
    const advice = adviceConsent ? await getEvidenceAdvice(evidence, async () => {
      await checkPermission();
      if (await scoringPermission(submission.userId) !== adviceConsent) throw new Error('Review guidance consent is unavailable.');
    }).catch(() => {
      warnings.push('Optional model guidance was unavailable.');
      return [];
    }) : [];
    await checkPermission();
    await EvaluationRun.updateOne(query, {
      $set: { status: evidence.length ? 'completed' : 'failed', evidence, warnings, advice },
      $unset: { ...release, error: '' },
    });
  } catch {
    const consent = submission && await analysisPermission(submission.userId, run.consentRevision);
    await EvaluationRun.updateOne(query, {
      $set: { status: consent ? 'failed' : 'withdrawn', error: consent ? 'The evaluation failed.' : 'Analysis permission is unavailable.' },
      $unset: release,
    });
  }
}

export function startEvidenceWorker() {
  let busy = false;
  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try { await processWork(); }
    catch (error) { console.error('Evaluation worker operation failed:', error.message); }
    finally { busy = false; }
  }, 2500);
  timer.unref();
  return () => clearInterval(timer);
}
