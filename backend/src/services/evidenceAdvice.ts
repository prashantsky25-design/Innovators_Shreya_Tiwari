import type { Evidence } from '../models/EvaluationArtifacts.js';
import { generateAiText, getAiProvider } from './aiProvider.js';

export const reviewActions = ['inspect_source', 'request_demo', 'clarify_claim'] as const;

export async function getEvidenceAdvice(evidence: Evidence[], checkPermission: () => Promise<void>) {
  const provider = getAiProvider();
  if (!provider || !evidence.length) return [];
  const summary = evidence.map((item, index) => ({ index, kind: item.source.kind, status: item.status }));
  await checkPermission();
  const response = await generateAiText(provider, {
    system: 'Select up to three evidence review actions. Use inspect_source for sources, request_demo for demonstrations, and clarify_claim for unsupported claims. Example JSON: {"advice":[{"index":0,"action":"inspect_source"}]}.',
    prompt: JSON.stringify(summary), json: true, timeoutMs: 60_000, maxTokens: 384,
  });
  const parsed = response.length <= 2500 ? JSON.parse(response) : null;
  if (!Array.isArray(parsed?.advice)) throw new Error('Model advice could not be validated.');
  const entries = parsed.advice.slice(0, 3).filter((item) =>
    Number.isInteger(item?.index) && item.index >= 0 && item.index < evidence.length && reviewActions.includes(item.action));
  return entries.map(({ index, action }) => ({ index, action, model: provider.model }));
}
