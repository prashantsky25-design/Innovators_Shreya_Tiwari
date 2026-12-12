import { randomUUID } from 'node:crypto';
import { Schema, model, Types } from 'mongoose';
import type { IEvent } from '../models/Event.js';

export const defaultRubric = [
  { key: 'implementation', title: 'Technical implementation', weight: 25 },
  { key: 'innovation', title: 'Innovation', weight: 20 },
  { key: 'alignment', title: 'Problem–solution alignment', weight: 15 },
  { key: 'prototype', title: 'Working prototype', weight: 15 },
  { key: 'architecture', title: 'Architecture and scalability', weight: 10 },
  { key: 'experience', title: 'User experience', weight: 5 },
  { key: 'reliability', title: 'Security and reliability', weight: 5 },
  { key: 'presentation', title: 'Presentation', weight: 5 },
];

export type Criterion = typeof defaultRubric[number];

type Rubric = { version: string; criteria: Criterion[] };

export const rubricFor = (event: IEvent): Rubric => event.evaluationRubric?.version
  ? event.evaluationRubric : { version: 'default-v1', criteria: defaultRubric };

const pitchRubric: Rubric = {
  version: 'pitch-v1',
  criteria: [
    { key: 'problem', title: 'Problem and audience', weight: 35 },
    { key: 'solution', title: 'Proposed solution and impact', weight: 40 },
    { key: 'deck', title: 'Pitch deck clarity', weight: 25 },
  ],
};

const demoRubric: Rubric = {
  version: 'demo-v1',
  criteria: [
    { key: 'functionality', title: 'Working functionality', weight: 45 },
    { key: 'workflow', title: 'Completeness of the demonstrated workflow', weight: 35 },
    { key: 'usability', title: 'Usability during the demo', weight: 20 },
  ],
};

const technicalRubric: Rubric = {
  version: 'technical-v1',
  criteria: [
    { key: 'design', title: 'Architecture and design decisions', weight: 40 },
    { key: 'quality', title: 'Implementation quality', weight: 35 },
    { key: 'reliability', title: 'Testing and reliability', weight: 25 },
  ],
};

export function assessmentRounds(event: IEvent) {
  const finalRubric = rubricFor(event);
  if (!event.evaluationRoundCount) return [
    { id: undefined, title: 'Project assessment', weight: 100, rubric: finalRubric },
  ];
  const four = event.evaluationRoundCount === 4;
  return [
    { id: 'pitch', title: 'Pitch Deck', weight: four ? 15 : 20, rubric: pitchRubric },
    { id: 'demo', title: 'Demo', weight: four ? 25 : 30, rubric: demoRubric },
    ...(four ? [{ id: 'technical', title: 'Technical Review', weight: 20, rubric: technicalRubric }] : []),
    { id: 'final', title: 'Final Project', weight: four ? 40 : 50, rubric: finalRubric },
  ];
}


export class WorkflowError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const lockSchema = new Schema({
  _id: { type: Schema.Types.ObjectId, required: true },
  owner: { type: String, required: true },
  expiresAt: { type: Date, required: true },
});
const EventEvaluationLock = model('EventEvaluationLock', lockSchema);

// Each critical section performs local database operations only. The lease
// allows recovery if a process terminates before it can release the lock.
export async function withEvaluationLock<T>(eventId: Types.ObjectId, action: () => Promise<T>): Promise<T> {
  const owner = randomUUID();
  const now = new Date();
  try {
    await EventEvaluationLock.findOneAndUpdate(
      { _id: eventId, expiresAt: { $lte: now } },
      { $set: { owner, expiresAt: new Date(now.getTime() + 120_000) } },
      { upsert: true, maxTimeMS: 5000 },
    );
  } catch (error) {
    if (error?.code === 11000) throw new WorkflowError(409, 'Another event update is in progress. Please retry.');
    throw error;
  }
  try {
    return await action();
  } finally {
    await EventEvaluationLock.deleteOne({ _id: eventId, owner }).catch(() => {});
  }
}
