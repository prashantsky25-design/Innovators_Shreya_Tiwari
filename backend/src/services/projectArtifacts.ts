import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import mongoose, { Types } from 'mongoose';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { config } from '../config/env.js';

export const deckDirectory = path.resolve(config.uploadDir, '../project-decks');
export const digest = (input: string | Buffer) => createHash('sha256').update(input).digest('hex');

export const signatures: Record<string, Buffer> = {
  '.pdf': Buffer.from('%PDF-'),
  '.pptx': Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  '.ppt': Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
};

const decks = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'projectDecks' });
export const openDeck = (id: Types.ObjectId) => decks().openDownloadStream(id);
export const removeDeck = (id: Types.ObjectId) => decks().delete(id);
export const writeDeck = (id: Types.ObjectId, name: string, data: Buffer) =>
  pipeline(Readable.from([data]), decks().openUploadStreamWithId(id, name));

export async function extractDeck(id: Types.ObjectId, storageKey: string, sha256: string) {
  const chunks: Buffer[] = [];
  for await (const chunk of openDeck(id)) chunks.push(chunk);
  const data = Buffer.concat(chunks);
  if (digest(data) !== sha256) throw new Error('Pitch deck integrity check failed.');
  const extension = path.extname(storageKey);

  const entry = path.join(__dirname, 'pitchTextWorker.js');
  const compiled = existsSync(entry);
  const script = compiled ? entry : path.join(__dirname, 'pitchTextWorker.ts');
  const bytes = Uint8Array.from(data);
  return new Promise<{ page: number; text: string }[]>((resolve, reject) => {
    const worker = new Worker(script, {
      workerData: { data: bytes, extension },
      transferList: [bytes.buffer],
      // Development workers also load the TypeScript runtime and its transpiler.
      resourceLimits: { maxOldGenerationSizeMb: compiled ? 128 : 256 },
    });
    const timeout = setTimeout(() => {
      reject(new Error('Pitch deck text extraction timed out.'));
      void worker.terminate();
    }, 20_000);
    worker.once('message', (result: { pages?: { page: number; text: string }[]; error?: string }) => {
      if (result.pages) resolve(result.pages);
      else reject(new Error(result.error || 'Pitch deck text extraction failed.'));
      void worker.terminate();
    });
    worker.once('error', reject);
    worker.once('exit', () => {
      clearTimeout(timeout);
      reject(new Error('Pitch deck text extraction stopped.'));
    });
  });
}
