export const roundTypeLabels = {
  IDEA_SCREENING: 'Idea screening', PITCH_DECK: 'Pitch deck', PROTOTYPE: 'Working prototype', DEMO_VIDEO: 'Demo video',
  TECHNICAL_REVIEW: 'Technical review', LIVE_DEMO: 'Live demonstration', VIVA: 'Viva', BUSINESS_PITCH: 'Business pitch',
  GRAND_FINALE: 'Grand finale', CUSTOM: 'Custom round',
} as const;

export const artifactLabels = {
  pitch: 'Pitch deck (PPT, PPTX or PDF)', repository: 'GitHub repository', commit: 'Git commit SHA',
  prototype: 'Live prototype URL', demoVideo: 'Demo video URL', architecture: 'Architecture document URL',
  documentation: 'Supporting documentation URL', claims: 'Feature claims',
} as const;

export const moduleLabels = { pitch: 'Pitch text extraction', repository: 'Commit and source evidence' } as const;
export type Artifact = keyof typeof artifactLabels;
export type RoundType = keyof typeof roundTypeLabels;
export type Criterion = { key: string; title: string; weight: number; description?: string; anchor?: string };

export type CompetitionRound = {
  id: string; type: RoundType; title: string; instructions: string; mode: 'online' | 'in-person' | 'hybrid';
  opensAt?: string; submissionDeadline?: string; evaluationOpensAt?: string; evaluationDeadline?: string; resultsAt?: string;
  requiredArtifacts: Artifact[]; optionalArtifacts: Artifact[]; modules: (keyof typeof moduleLabels)[];
  criteria: Criterion[]; requiredJudges: number; weight: number;
  qualification: { method: 'all' | 'top' | 'percentage' | 'threshold'; value: number };
  allowResubmission: boolean; status: 'draft' | 'open' | 'closed' | 'published';
  qualifiedCount?: number;
  eligible?: boolean; canSubmit?: boolean; submissionId?: string; projectTitle?: string;
  outcome?: 'qualified' | 'not-qualified'; score?: number;
};
export type Competition = { version?: string; scoring: 'cumulative' | 'final-only'; rounds: CompetitionRound[] };
export const roundStatusLabels = { draft: 'Scheduled', open: 'Submissions open', closed: 'Under review', published: 'Results published' } as const;

const pitchRubric = [
  ['Problem understanding', 20], ['Proposed solution', 20], ['Innovation', 20],
  ['Technical feasibility', 15], ['Expected impact', 15], ['Presentation clarity', 10],
] as const;
const demoRubric = [
  ['Prototype functionality', 25], ['Feature implementation', 20], ['Technical depth', 20],
  ['Problem-solution alignment', 15], ['User experience', 10], ['Reliability', 10],
] as const;
const defaultRubrics: Partial<Record<RoundType, readonly (readonly [string, number])[]>> = {
  IDEA_SCREENING: pitchRubric, PITCH_DECK: pitchRubric, BUSINESS_PITCH: pitchRubric,
  PROTOTYPE: demoRubric, DEMO_VIDEO: demoRubric, LIVE_DEMO: demoRubric,
  TECHNICAL_REVIEW: [
    ['Engineering depth', 25], ['Architecture', 20], ['Algorithmic implementation', 20],
    ['Code quality and testing', 15], ['Security and reliability', 10], ['Technical explanation', 10],
  ],
  GRAND_FINALE: [
    ['Technical implementation', 25], ['Innovation', 20], ['Problem-solution alignment', 15], ['Working demonstration', 15],
    ['Architecture and scalability', 10], ['User experience', 5], ['Security and reliability', 5], ['Presentation and viva', 5],
  ],
};

export function newRound(type: RoundType): CompetitionRound {
  const deck = ['PITCH_DECK', 'BUSINESS_PITCH'].includes(type);
  const source = ['PROTOTYPE', 'TECHNICAL_REVIEW', 'GRAND_FINALE'].includes(type);
  const requiredArtifacts: Artifact[] = deck ? ['pitch'] : source ? ['repository', 'commit'] : type === 'DEMO_VIDEO' ? ['demoVideo'] : type === 'LIVE_DEMO' ? ['prototype'] : [];
  const optionalArtifacts: Artifact[] = deck ? ['claims'] : source ? ['claims', 'architecture', 'documentation', 'pitch', 'prototype', 'demoVideo'] :
    type === 'LIVE_DEMO' ? ['claims', 'demoVideo'] : ['claims'];
  const rubric = defaultRubrics[type] ?? [['Relevance and clarity', 60], ['Evidence and understanding', 40]];
  return {
    id: crypto.randomUUID(), type, title: roundTypeLabels[type], instructions: '', mode: 'online',
    requiredArtifacts, optionalArtifacts, modules: deck ? ['pitch'] : source ? ['repository'] : [],
    criteria: rubric.map(([title, weight], index) => ({ key: `criterion_${index + 1}`, title, weight })),
    requiredJudges: 1, weight: 0, qualification: { method: 'all', value: 0 }, allowResubmission: true, status: 'draft',
  };
}

export function competitionTemplate(includeTechnicalReview: boolean): CompetitionRound[] {
  const types: RoundType[] = ['PITCH_DECK', 'LIVE_DEMO'];
  if (includeTechnicalReview) types.push('TECHNICAL_REVIEW');
  types.push('GRAND_FINALE');
  return types.map((type) => ({
    ...newRound(type),
    qualification: { method: 'top', value: type === 'GRAND_FINALE' ? 3 : 5 },
  }));
}

export const roundManagementPath = (eventId: string, roundId: string) =>
  `/organizer/events/${eventId}/competition?round=${encodeURIComponent(roundId)}#round-management`;

export const queuedReviewPath = (submissionId: string) => `/judging/${submissionId}?queue=round`;
