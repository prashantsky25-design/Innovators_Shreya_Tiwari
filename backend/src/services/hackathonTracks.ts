import { WorkflowError } from './evaluationPolicy.js';

const openInnovation = 'Open Innovation';
const trackKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

export function configuredTracks(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 50 ||
      value.some((name) => typeof name !== 'string' || !name.trim() || name.trim().length > 120)) {
    throw new WorkflowError(400, 'Enter up to 50 track names, each at most 120 characters.');
  }
  const tracks: string[] = value.map((name: string) => name.trim().replace(/\s+/g, ' '));
  if (new Set(tracks.map(trackKey)).size !== tracks.length) {
    throw new WorkflowError(400, 'Give each track a distinct name.');
  }
  return tracks;
}

export function findTrack(tracks: string[] | undefined, name: string) {
  const available = tracks?.length ? tracks : [openInnovation];
  return available.find((track) => trackKey(track) === trackKey(name));
}

export function requiresTrackVerification(tracks: string[] | undefined, name: string) {
  return Boolean(tracks?.length && trackKey(name) !== trackKey(openInnovation));
}
