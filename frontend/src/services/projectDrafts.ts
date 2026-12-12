import type { CompetitionRound } from '../types/competition.js';
export interface ProjectFields {
  teamName: string;
  track: string;
  projectTitle: string;
  description: string;
  techStack: string;
  githubUrl: string;
  commit: string;
  claims: string;
  prototypeUrl: string;
  pptUrl: string;
  pptFileName: string;
  demoVideoUrl: string;
  architectureUrl: string;
  documentationUrl: string;
}

export interface ProjectDraft {
  eventId: string;
  title: string;
  tracks: string[];
  fields: ProjectFields;
  deck: File | null;
  round?: CompetitionRound;
  requestId?: string;
  baseVersionId?: string | null;
  step?: number;
  declaration?: boolean;
}

let database: Promise<IDBDatabase> | undefined;
const signedOut = new Set<string>();

function openDatabase(): Promise<IDBDatabase> {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('nexusgate-drafts', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('projects');
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        database = undefined;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch((error: unknown) => {
    database = undefined;
    throw error;
  });
  return database;
}

export function projectDraftKey(userId: string, eventPath: string, roundId?: string) {
  return JSON.stringify([userId, eventPath.replace(/\/$/, ''), ...(roundId ? [roundId] : [])]);
}

export async function loadProjectDraft(key: string): Promise<ProjectDraft | undefined> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction('projects').objectStore('projects').get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function enableProjectDrafts(userId: string) {
  signedOut.delete(userId);
}

export async function clearProjectDrafts(userId: string): Promise<void> {
  signedOut.add(userId);
  const prefix = JSON.stringify([userId]).slice(0, -1) + ',';
  const keys = IDBKeyRange.bound(prefix, prefix + '\uffff');
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('projects', 'readwrite');
    transaction.objectStore('projects').delete(keys);
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function storeProjectDraft(key: string, draft: ProjectDraft | null): Promise<void> {
  const db = await openDatabase();
  const [userId] = JSON.parse(key) as [string, string];
  if (signedOut.has(userId)) return;
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('projects', 'readwrite');
    const store = transaction.objectStore('projects');
    if (draft) store.put(draft, key);
    else store.delete(key);
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}
