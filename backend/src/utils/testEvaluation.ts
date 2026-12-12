import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import PDFDocument from 'pdfkit';
import { config } from '../config/env.js';

const api = `http://127.0.0.1:${config.port}/api`;

async function request(method: string, route: string, token?: string, payload?: unknown, expected = 200) {
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  if (payload && !(payload instanceof FormData)) headers['Content-Type'] = 'application/json';
  const result = await fetch(api + route, {
    method, headers,
    body: payload instanceof FormData ? payload : payload === undefined ? undefined : JSON.stringify(payload),
  });
  const data = result.headers.get('Content-Type')?.includes('json') ? await result.json() : await result.arrayBuffer();
  assert.equal(result.status, expected, `${method} ${route} (expected ${expected}): ${JSON.stringify(data)}`);
  return data;
}

async function pitchDeck() {
  const doc = new PDFDocument();
  const chunks: Buffer[] = [];
  const complete = new Promise<Buffer>((resolve, reject) => {
    doc.on('error', reject);
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
  });
  doc.text('Offline water monitoring uses sensor readings.');
  doc.end();
  const form = new FormData();
  form.append('ppt', new Blob([new Uint8Array(await complete)], { type: 'application/pdf' }), 'pitch.pdf');
  return form;
}

async function createHackathon(organizerToken: string, tracks?: string[]): Promise<string> {
  const fixture = await request('POST', '/events', organizerToken, {
    title: `Assessment Fixture ${randomUUID()}`, description: 'Synthetic assessment integration test.',
    eventType: 'hackathon', domain: 'Hackathons', venueName: 'Fixture Campus', address: 'Fixture Street',
    coverImage: 'https://example.test/cover.png', startDate: new Date(Date.now() + 86_400_000),
    endDate: new Date(Date.now() + 172_800_000), registrationDeadline: new Date(Date.now() + 86_400_000),
    latitude: 18.52, longitude: 73.85, capacity: 20, status: 'published',
    hackathonDetails: tracks ? { tracks } : undefined,
  }, 201);
  return fixture.event._id;
}

async function run() {
  await request('POST', '/auth/google', undefined, {}, 401);
  if (process.env.NEXUSGATE_FIXTURE_ID_TOKEN) {
    const account = await request('POST', '/auth/google', undefined, { credential: process.env.NEXUSGATE_FIXTURE_ID_TOKEN });
    assert.equal(account.user.email, 'verified-fixture@example.test');
  }
  const [student, organizer] = await Promise.all(['participant', 'organizer'].map((role) =>
    request('POST', '/auth/login', undefined, { email: `${role}@eventsphere.io`, password: 'Password123!' })));
  const demo = await request('POST', '/integrations/university/demo/import', organizer.token);
  const repeatedImport = await request('POST', '/integrations/university/demo/import', organizer.token);
  const roster = await request('GET', '/integrations/university/demo', organizer.token);
  assert.equal(demo.imported, roster.records.length);
  assert.equal(repeatedImport.imported, 0);
  assert.equal(roster.synthetic, true);
  await request('GET', '/integrations/university/demo', student.token, undefined, 403);
  const judgeEmail = `judge-${randomUUID()}@example.test`;
  const judge = await request('POST', '/auth/register', undefined, {
    name: 'Fixture Judge', email: judgeEmail, password: 'TemporaryFixture123', role: 'participant',
  }, 201);
  const eventId = await createHackathon(organizer.token);
  await request('POST', '/registrations', student.token, { eventId }, 201);
  const agreement = await request('GET', '/consents/me', student.token);
  await request('PUT', '/consents/project-analysis', student.token, { granted: true, policy: agreement.policy });
  const scoringConsent = await request('GET', '/consents/ai-scoring', student.token);
  assert.equal(scoringConsent.granted, false);
  await request('PUT', '/consents/ai-scoring', student.token, { granted: true, policy: 'wrong-policy' }, 400);
  await request('PUT', '/consents/ai-scoring', student.token, { granted: true, policy: scoringConsent.policy });
  assert.equal((await request('GET', '/consents/ai-scoring', student.token)).granted, true);
  await request('PUT', '/consents/ai-scoring', student.token, { granted: false, policy: scoringConsent.policy });
  assert.equal((await request('GET', '/consents/ai-scoring', student.token)).granted, false);
  const pitch = await request('POST', '/submissions/upload-ppt', student.token, await pitchDeck(), 201);
  const pitchRoute = pitch.pptUrl.slice(4);
  await request('GET', pitchRoute, undefined, undefined, 401);
  await request('GET', pitchRoute, judge.token, undefined, 404);
  await request('GET', pitchRoute, student.token);

  const payload = {
    eventId, projectTitle: 'Water sensor', description: 'Measure water quality at school.',
    githubUrl: 'https://github.com/fixture/monitor', prototypeUrl: 'https://example.test/prototype',
    pptUrl: pitch.pptUrl, claims: ['Offline water monitoring'], declaration: true,
    commit: process.env.NEXUSGATE_FIXTURE_COMMIT,
  };
  const firstRequest = { ...payload, requestId: randomUUID(), baseVersionId: null };
  const first = await request('POST', '/submissions', student.token, firstRequest, 201);
  const second = await request('POST', '/submissions', student.token, {
    ...payload, description: 'Measure water quality offline at school.', requestId: randomUUID(), baseVersionId: first.versionId,
  }, 201);
  assert.notEqual(first.versionId, second.versionId);
  const retry = await request('POST', '/submissions', student.token, firstRequest);
  assert.equal(retry.versionId, first.versionId);
  const id = second.submission._id;
  const versionId = second.versionId;
  const history = await request('GET', `/submissions/${id}/versions`, student.token);
  assert.equal(history.versions.length, 2);
  assert.equal(history.versions[0].description, payload.description);
  await request('POST', '/submissions', student.token, { ...payload, description: 'Stale draft', baseVersionId: first.versionId }, 409);

  const prefix = `/submissions/${id}`;
  const eventPrefix = `/submissions/event/${eventId}`;
  await request('POST', `${eventPrefix}/publish-results`, organizer.token, undefined, 400);
  await request('GET', `${prefix}/report`, student.token, undefined, 404);
  await request('GET', `${prefix}/review`, judge.token, undefined, 403);
  await request('POST', `${prefix}/assign-judge`, organizer.token, { email: judgeEmail });
  await request('GET', pitchRoute, judge.token);
  const initial = await request('GET', `${prefix}/review`, judge.token);
  assert.equal(initial.analysisStatus, 'hidden');
  assert.deepEqual(initial.evidence, []);
  assert.deepEqual(initial.reviews, []);

  const scoresFor = (score: number) => Object.fromEntries(initial.rubric.criteria.map(({ key }) => [key, score]));
  await request('POST', `${prefix}/independent-review`, judge.token, { versionId, scores: scoresFor(60), note: 'Build additional validation.' });
  await request('POST', `${prefix}/independent-review`, organizer.token, { versionId, scores: scoresFor(90), note: 'Good application of offline data storage.' });
  await request('PUT', `${eventPrefix}/rubric`, organizer.token, {
    criteria: [{ title: 'Prototype', weight: 70 }, { title: 'Pitch', weight: 30 }],
  }, 409);

  let result;
  for (let attempt = 0; attempt < 20; attempt++) {
    result = await request('GET', `${prefix}/review`, organizer.token);
    if (['failed', 'completed'].includes(result.analysisStatus)) break;
    await setTimeout(1000);
  }
  assert.equal(result.analysisStatus, 'completed', JSON.stringify(result.warnings));
  if (process.env.NEXUSGATE_FIXTURE_COMMIT) {
    const source = result.evidence.find((item) => item.source.kind === 'source_code');
    assert.equal(source.source.line, 2);
    assert.equal(source.source.url, `https://github.com/fixture/monitor/blob/${process.env.NEXUSGATE_FIXTURE_COMMIT}/src/offline-water.js#L2`);
    assert.equal(result.advice[0].action, 'inspect_source');
  }
  const evidence = result.evidence.find((item) => item.source.kind === 'pitch' && item.claim);
  assert.ok(evidence, JSON.stringify(result.evidence));
  await request('POST', `${prefix}/evidence-corrections`, organizer.token, {
    versionId, evidenceId: evidence._id, status: 'partially_verified', reason: 'Pitch describes offline operation.',
  });
  const corrected = await request('GET', `${prefix}/review`, organizer.token);
  assert.equal(corrected.corrections.length, 1);
  assert.equal(corrected.evidence.find((item) => item._id === evidence._id).status, 'candidate');

  await request('PUT', '/consents/project-analysis', student.token, { granted: false, policy: agreement.policy });
  const withdrawn = await request('GET', `${prefix}/review`, organizer.token);
  assert.equal(withdrawn.analysisStatus, 'withdrawn');
  assert.deepEqual(withdrawn.evidence, []);
  const approval = { versionId, status: 'approved', note: 'Add sensor calibration tests.' };
  await request('POST', `${prefix}/human-review`, organizer.token, approval, 400);
  await request('POST', `${prefix}/human-review`, organizer.token, {
    ...approval, disagreementReason: 'The lower score reflects limited calibration tests.',
  });
  await request('POST', `${eventPrefix}/publish-results`, organizer.token);
  await request('POST', `${eventPrefix}/publish-results`, organizer.token);
  await request('PUT', `/events/${eventId}`, organizer.token, { hackathonDetails: { resultsPublished: false } });
  const report = await request('GET', `${prefix}/report`, student.token);
  assert.equal(report.score, 75);
  assert.equal(report.versionId, versionId);
  await request('POST', '/submissions', student.token, { ...payload, description: 'Post-publication edit', baseVersionId: versionId }, 409);
  await request('POST', `${prefix}/appeal`, student.token, { reason: 'Please review the offline demo notes.' });
  await request('PUT', `${prefix}/appeal`, organizer.token, { response: 'Reviewed the demo notes and retained the score.' });
  const resolved = await request('GET', `${prefix}/report`, student.token);
  assert.equal(resolved.appeal.response, 'Reviewed the demo notes and retained the score.');
  await verifyJudgingRounds(3, organizer.token, student.token, judge.token, judgeEmail, payload);
  await verifyJudgingRounds(4, organizer.token, student.token, judge.token, judgeEmail, payload);
  await verifyCustomCompetition(organizer.token, student.token, judge.token, judgeEmail, pitch.pptUrl);
  console.log('NexusGate evaluation workflow: PASS');
}

async function verifyJudgingRounds(
  count: 3 | 4, organizerToken: string, studentToken: string, judgeToken: string, judgeEmail: string, payload: Record<string, unknown>,
) {
  const eventId = await createHackathon(organizerToken, ['Water Systems', 'Open Innovation']);
  const eventPath = `/submissions/event/${eventId}`;
  await request('PUT', `${eventPath}/rounds`, studentToken, { count: 3 }, 403);
  await request('PUT', `${eventPath}/rounds`, organizerToken, { count: 2 }, 400);
  await request('PUT', `${eventPath}/rounds`, organizerToken, { count: 3 });
  const threeRound = await request('GET', eventPath, organizerToken);
  assert.deepEqual(threeRound.rounds.map(({ title, weight }) => [title, weight]), [
    ['Pitch Deck', 20], ['Demo', 30], ['Final Project', 50],
  ]);
  if (count === 4) await request('PUT', `${eventPath}/rounds`, organizerToken, { count });
  await request('POST', '/registrations', studentToken, { eventId }, 201);
  const submitted = await request('POST', '/submissions', studentToken, {
    ...payload, eventId, track: 'Open Innovation', requestId: randomUUID(), baseVersionId: null,
  }, 201);
  const path = `/submissions/${submitted.submission._id}`;
  const { versionId } = submitted;
  await request('POST', `${path}/assign-judge`, organizerToken, { email: judgeEmail });
  const workspace = await request('GET', `${path}/review`, judgeToken);
  assert.equal(workspace.trackVerificationRequired, false);
  const rounds = workspace.rounds;
  assert.deepEqual(rounds.map(({ id, weight }) => [id, weight]), count === 4
    ? [['pitch', 15], ['demo', 25], ['technical', 20], ['final', 40]]
    : [['pitch', 20], ['demo', 30], ['final', 50]]);
  const review = (round, score: number) => ({
    versionId, roundId: round.id, note: 'Independent round observations.',
    scores: Object.fromEntries(round.rubric.criteria.map(({ key }) => [key, score])),
  });
  await request('POST', `${path}/independent-review`, judgeToken, review(rounds[1], 60), 409);
  await request('POST', `${path}/independent-review`, judgeToken, review(rounds[0], 80));
  await request('POST', `${path}/independent-review`, judgeToken, review(rounds[0], 80), 409);
  const afterPitch = await request('GET', `${path}/review`, judgeToken);
  assert.equal(afterPitch.rounds[0].ownReview.score, 80);
  assert.equal(afterPitch.ownReview, undefined);
  assert.equal(afterPitch.assignedReviewsComplete, false);
  await request('PUT', `${eventPath}/rounds`, organizerToken, { count: count === 3 ? 4 : 3 }, 409);

  const scores = count === 4 ? [80, 60, 70, 90] : [80, 60, 90];
  for (const [index, round] of rounds.entries()) {
    await request('POST', `${path}/independent-review`, organizerToken, review(round, scores[index]));
  }
  const decision = { versionId, status: 'approved', note: 'Keep validating the prototype.' };
  await request('POST', `${path}/human-review`, organizerToken, decision, 409);
  for (const [index, round] of rounds.entries()) {
    if (index > 0) await request('POST', `${path}/independent-review`, judgeToken, review(round, scores[index]));
  }
  await request('POST', `${path}/human-review`, organizerToken, decision);
  await request('POST', `${eventPath}/publish-results`, organizerToken);
  const report = await request('GET', `${path}/report`, studentToken);
  assert.equal(report.score, count === 4 ? 77 : 79);
  assert.deepEqual(report.rounds.map(({ score }) => score), scores);
  console.log(`NexusGate ${count}-round judging: PASS`);
}

async function verifyCustomCompetition(organizer: string, student: string, judge: string, judgeEmail: string, deck: string) {
  const eventId = await createHackathon(organizer, ['Water Systems', 'Energy']);
  const competition = `/events/${eventId}/competition`;
  const draft = {
    title: 'Idea pitch', id: 'idea', type: 'IDEA_SCREENING', instructions: 'Describe the proposal.',
    mode: 'online', requiredArtifacts: ['pitch'], optionalArtifacts: ['claims'], modules: ['pitch'],
    criteria: [{ title: 'Problem fit', weight: 60 }, { title: 'Impact', weight: 40 }],
    weight: 25, requiredJudges: 2, qualification: { method: 'top', value: 1 }, allowResubmission: true,
  };
  const finale = {
    ...draft, id: 'finale', title: 'Prototype and viva', type: 'GRAND_FINALE',
    requiredArtifacts: ['repository', 'commit', 'prototype'], optionalArtifacts: ['claims'],
    modules: ['repository'], requiredJudges: 1, weight: 75, qualification: { method: 'all', value: 0 },
  };
  const five = Array.from({ length: 5 }, (_, index) => ({ ...draft, id: `custom-${index}`, type: 'CUSTOM' }));
  await request('PUT', competition, student, { scoring: 'final-only', rounds: five }, 403);
  await request('PUT', competition, organizer, { scoring: 'final-only', rounds: five });
  assert.equal((await request('GET', competition)).competition.rounds.length, 5);
  await request('PUT', competition, organizer, { scoring: 'cumulative', rounds: [draft, finale] });
  const other = await request('POST', '/auth/register', undefined, {
    name: 'Additional student', email: `student-${randomUUID()}@example.test`, password: 'TemporaryFixture123', role: 'participant',
  }, 201);
  for (const token of [student, other.token]) await request('POST', '/registrations', token, { eventId }, 201);
  await request('POST', `${competition}/rounds/finale/open`, organizer, undefined, 409);
  await request('POST', `${competition}/rounds/idea/open`, organizer);
  await request('PUT', `/events/${eventId}`, organizer, { hackathonDetails: { tracks: ['Open Innovation'] } }, 409);
  await request('PUT', competition, organizer, { scoring: 'final-only', rounds: five }, 409);
  const consent = await request('GET', '/consents/me', student);
  await request('PUT', '/consents/project-analysis', student, { granted: true, policy: consent.policy });

  const payload = { eventId, roundId: 'idea', track: 'water systems', projectTitle: 'Water monitor', description: 'Monitor local water quality.',
    declaration: true, claims: ['Offline water monitoring'] };
  await request('POST', '/submissions', student, payload, 400);
  const firstPayload = { ...payload, pptUrl: deck, requestId: randomUUID() };
  await request('POST', '/submissions', student, { ...firstPayload, track: 'Open Innovation' }, 400);
  await request('POST', '/submissions', student, { ...firstPayload, track: '' }, 400);
  const first = await request('POST', '/submissions', student, firstPayload, 201);
  assert.equal(first.submission.track, 'Water Systems');
  assert.equal(first.submission.githubUrl, '');
  assert.equal((await request('POST', '/submissions', student, firstPayload)).versionId, first.versionId);
  const form = await pitchDeck();
  const secondDeck = await request('POST', '/submissions/upload-ppt', other.token, form, 201);
  const second = await request('POST', '/submissions', other.token, { ...payload, pptUrl: secondDeck.pptUrl }, 201);
  const a = `/submissions/${first.submission._id}`;
  const b = `/submissions/${second.submission._id}`;
  await request('POST', `${a}/assign-judge`, organizer, { email: judgeEmail });
  await request('POST', `${b}/assign-judge`, organizer, { email: judgeEmail });
  const review = (versionId: string, score: number) => ({
    versionId, scores: { criterion_1: score, criterion_2: score }, note: 'Human evaluation.',
  });
  const decision = (versionId: string) => ({ versionId, status: 'approved', note: 'Reviewed project feedback.', trackVerified: true });
  await request('POST', `${a}/independent-review`, organizer, review(first.versionId, 80), 409);
  await request('GET', `${a}/review`, other.token, undefined, 403);
  await request('POST', `${competition}/rounds/idea/close`, organizer);
  await request('POST', `${competition}/rounds/idea/judge`, organizer, undefined, 409);
  await request('POST', `${competition}/rounds/idea/publish`, organizer, undefined, 409);
  // Reopen: closed with no submissions and no scoring → allowed
  await request('POST', `${competition}/rounds/idea/reopen`, organizer);
  assert.equal((await request('GET', `${competition}/manage?roundId=idea`, organizer)).competition.rounds[0].status, 'open');
  await request('POST', `${competition}/rounds/idea/close`, organizer);
  await request('POST', `${a}/independent-review`, organizer, review(first.versionId, 80));
  assert.deepEqual((await request('GET', `${a}/review`, judge)).evidence, []);
  await request('POST', `${a}/human-review`, organizer, decision(first.versionId), 409);
  await request('POST', `${a}/independent-review`, judge, review(first.versionId, 80));
  await request('POST', `${b}/independent-review`, judge, { versionId: second.versionId, scores: { criterion_1: -1 } }, 400);
  await request('POST', `${b}/independent-review`, judge, { versionId: second.versionId, scores: { criterion_1: 65 } });
  const defaulted = (await request('GET', `${b}/review`, judge)).ownReview;
  assert.deepEqual(defaulted.scores, { criterion_1: 65, criterion_2: 0 });
  assert.equal(defaulted.note, 'No assessment notes provided.');
  await request('POST', `${b}/independent-review`, organizer, review(second.versionId, 65));
  await request('POST', `${a}/human-review`, organizer, { ...decision(first.versionId), trackVerified: false }, 400);
  await request('POST', `${a}/human-review`, organizer, decision(first.versionId));
  await request('POST', `${b}/human-review`, organizer, decision(second.versionId), 400);
  await request('POST', `${b}/human-review`, organizer, {
    ...decision(second.versionId), disagreementReason: 'The second criterion received zero in the assigned judge’s assessment.',
  });
  let finding;
  for (let attempt = 0; attempt < 15; attempt++) {
    finding = await request('GET', `${a}/review`, organizer);
    if (finding.analysisStatus === 'completed' || finding.analysisStatus === 'failed') break;
    await setTimeout(1000);
  }
  assert.equal(finding.analysisStatus, 'completed');
  assert.ok(finding.evidence.length && finding.evidence.every((item) => item.source.kind === 'pitch'));
  const provisional = await request('GET', `${competition}/manage?roundId=idea`, organizer);
  // Both teams are selected by default now - organizer manually removes teams
  assert.deepEqual(provisional.ranking.map(({ score, qualifies }) => [score, qualifies]), [[80, true], [52, true]]);
  await request('GET', `${a}/report`, student, undefined, 404);
  const unpublished = await request('GET', competition, student);
  assert.equal(unpublished.competition.rounds[0].score, undefined);
  await request('POST', `${competition}/rounds/idea/publish`, organizer, {
    overrides: [{ submissionId: second.submission._id, qualifies: true, reason: '' }],
  }, 400);
  await request('POST', `${competition}/rounds/idea/publish`, organizer);
  await request('POST', `${competition}/rounds/idea/publish`, organizer);
  await request('POST', `${competition}/rounds/finale/open`, organizer);
  const finalPayload = {
    ...payload, roundId: 'finale', githubUrl: 'https://github.com/fixture/monitor',
    commit: process.env.NEXUSGATE_FIXTURE_COMMIT || 'b'.repeat(40), prototypeUrl: 'https://example.test/demo',
  };
  await request('POST', '/submissions', other.token, finalPayload, 403);
  await request('POST', '/submissions', student, { ...finalPayload, track: 'Open Innovation' }, 400);
  const finalist = await request('POST', '/submissions', student, finalPayload, 201);
  assert.notEqual(finalist.submission._id, first.submission._id);
  await request('POST', `${competition}/rounds/finale/close`, organizer);
  const finalPath = `/submissions/${finalist.submission._id}`;
  await request('POST', `${finalPath}/independent-review`, organizer, review(finalist.versionId, 100));
  await request('POST', `${finalPath}/human-review`, organizer, { ...decision(finalist.versionId), trackVerified: false }, 400);
  await request('POST', `${finalPath}/human-review`, organizer, { ...decision(finalist.versionId), note: '' });
  const override = { submissionId: finalist.submission._id, qualifies: false, reason: 'Final award eligibility criteria were not met.' };
  await request('POST', `${competition}/rounds/finale/publish`, organizer, { overrides: [override] });
  await request('POST', `${competition}/rounds/finale/publish`, organizer, { overrides: [{ ...override, qualifies: true }] });
  const final = await request('GET', `${competition}/manage?roundId=finale`, organizer);
  assert.equal(final.ranking[0].qualifies, false);
  assert.equal(final.qualificationOverrides[0].reason, override.reason);
  const finalReport = await request('GET', `${finalPath}/report`, student);
  assert.equal(finalReport.feedback, 'No additional feedback provided.');
  assert.deepEqual(finalReport.finalPlacement, { score: 95, rank: 1 });
  assert.equal(finalReport.qualification, false);
  assert.equal((await request('GET', `${a}/report`, student)).qualification, true);
  console.log('NexusGate configurable competition lifecycle: PASS');
}

run().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
