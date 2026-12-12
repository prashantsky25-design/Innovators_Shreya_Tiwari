export const DEFAULT_OLLAMA_MODEL = 'qwen2.5:1.5b';
export const OLLAMA_PROVIDER = 'ollama';
export type AiProvider = { baseUrl: string; model: string };

export function getAiProvider(): AiProvider | undefined {
  const model = process.env.OLLAMA_MODEL?.trim() || DEFAULT_OLLAMA_MODEL;
  if (!/^[a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)*(?::[a-zA-Z0-9._-]+)?$/.test(model) ||
      /(?:^|[/:._-])cloud(?:$|[/:._-])/i.test(model)) return;
  try {
    const url = new URL(process.env.OLLAMA_BASE_URL?.trim() || 'http://127.0.0.1:11434');
    if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
        url.username || url.password || url.pathname !== '/' || url.search || url.hash) return;
    if (url.hostname === 'localhost') url.hostname = '127.0.0.1';
    return { baseUrl: url.origin, model };
  } catch {
    return;
  }
}

export class AiProviderError extends Error {}

const unavailable = 'Ollama is unavailable. Start the local Ollama server and retry AI judging.';
const missingModel = (model: string) => `The Ollama model is missing. Run ollama pull ${model} and retry.`;

export async function checkAiProvider() {
  const provider = getAiProvider();
  if (!provider) return { configured: false, error: 'Set OLLAMA_BASE_URL to a local HTTP address and OLLAMA_MODEL to a local model tag.' };
  const { baseUrl, model } = provider;
  try {
    const response = await fetch(`${baseUrl}/api/tags`, { redirect: 'error', signal: AbortSignal.timeout(1500) });
    if (!response.ok) throw new AiProviderError(unavailable);
    const result = await response.json();
    const tag = model.includes(':') ? model : `${model}:latest`;
    const installed = Array.isArray(result?.models) && result.models.some((entry) => entry?.name === tag || entry?.model === tag);
    return installed ? { configured: true, model } : { configured: false, model, error: missingModel(model) };
  } catch {
    return { configured: false, model, error: unavailable };
  }
}

type RequestOptions = {
  system?: string;
  prompt: string;
  schema?: Record<string, unknown>;
  json?: boolean;
  timeoutMs: number;
  maxTokens: number;
};

export async function generateAiText(provider: AiProvider, options: RequestOptions) {
  const { system, prompt, schema, json, timeoutMs, maxTokens } = options;
  const rules = [system, json && !schema ? 'Return only a valid JSON object.' : undefined].filter(Boolean).join('\n');
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const response = await fetch(`${provider.baseUrl}/api/chat`, {
      method: 'POST', redirect: 'error', signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: provider.model,
        stream: false,
        keep_alive: '2m',
        options: { temperature: 0, num_ctx: 6144, num_thread: 4, num_predict: maxTokens },
        messages: [...(rules ? [{ role: 'system', content: rules }] : []), { role: 'user', content: prompt }],
        ...((json || schema) ? { format: schema ?? 'json' } : {}),
      }),
    });
    if (response.status === 404) throw new AiProviderError(missingModel(provider.model));
    if (!response.ok) throw new AiProviderError(`Ollama returned HTTP ${response.status}. Check the local Ollama logs and retry.`);
    const result = await response.json();
    const content = result?.message?.content;
    if (result?.done_reason === 'length' || typeof content !== 'string' || !content.trim()) {
      throw new AiProviderError('Ollama did not return a complete response. Retry AI judging or open the manual review.');
    }
    return content;
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    throw new AiProviderError(signal.aborted ? 'The local model took too long. Close memory-heavy apps and retry AI judging.' : unavailable);
  }
}
