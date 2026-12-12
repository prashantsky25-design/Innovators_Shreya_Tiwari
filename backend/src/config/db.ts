import mongoose from 'mongoose';
import dns from 'dns';
import tls from 'tls';
import fs from 'fs';
import path from 'path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { config } from './env.js';

let mongod: MongoMemoryServer | null = null;
export let usingLocalFallback = false;

const startLocalPersistentMongo = async (): Promise<string> => {
  const dbPath = path.resolve(process.cwd(), '.local-mongo-data');
  try {
    if (!fs.existsSync(dbPath)) {
      fs.mkdirSync(dbPath, { recursive: true });
    }
    mongod = await MongoMemoryServer.create({
      instance: {
        dbPath,
        storageEngine: 'wiredTiger',
      },
    });
    console.log(`✅ Local persistent MongoDB started at: ${mongod.getUri()} (data: ${dbPath})`);
    return mongod.getUri();
  } catch (err: any) {
    console.warn(`⚠️ Persistent dbPath fallback (${err.message}); starting ephemeral MongoMemoryServer...`);
    mongod = await MongoMemoryServer.create();
    return mongod.getUri();
  }
};

export const connectDB = async (): Promise<void> => {
  usingLocalFallback = false;
  try {
    let uri = config.mongoUri;

    if (!uri) {
      console.log('🔄 No MONGODB_URI provided. Initializing local persistent MongoDB server...');
      uri = await startLocalPersistentMongo();
      usingLocalFallback = true;
    } else {
      console.log(`🔄 Connecting to configured MongoDB instance...`);
      if (uri.startsWith('mongodb+srv://')) {
        try {
          dns.setDefaultResultOrder('ipv4first');
          if (config.nodeEnv !== 'production') {
            dns.setServers(['8.8.8.8', '1.1.1.1']);
          }
        } catch {}
      }
    }

    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 20000,
        family: 4,
      });
    } catch (firstErr: any) {
      const msg = String(firstErr?.message || '');
      const hasSslAlert =
        msg.includes('SSL') ||
        msg.includes('tls') ||
        (firstErr?.reason?.servers instanceof Map &&
          Array.from(firstErr.reason.servers.values()).some((d: any) =>
            String(d?.error?.message || '').match(/SSL|tls/i)
          ));

      if (!hasSslAlert) throw firstErr;

      console.warn('⚠️ TLS handshake failed; retrying MongoDB connection with TLSv1.2...');
      tls.DEFAULT_MAX_VERSION = 'TLSv1.2';
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 20000,
        family: 4,
      });
    }

    console.log(`🎉 MongoDB successfully connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err: any) {
    if (err?.reason?.servers instanceof Map) {
      for (const [host, desc] of err.reason.servers.entries()) {
        if (desc?.error) {
          console.error(`❌ MongoDB shard ${host} error:`, desc.error.message || desc.error);
        }
      }
    }
    if (process.env.STRICT_PROD_DB === 'true' && config.nodeEnv === 'production') throw err;
    console.warn(`⚠️ Failed connecting to primary MongoDB (${err.message}). Falling back to local MongoDB...`);
    try {
      const memoryUri = await startLocalPersistentMongo();
      await mongoose.connect(memoryUri);
      usingLocalFallback = true;
      console.log(`🎉 Connected to local fallback MongoDB: ${memoryUri}`);
    } catch (fallbackErr: any) {
      console.error('❌ Catastrophic MongoDB initialization error:', fallbackErr);
      process.exit(1);
    }
  }
};

export const disconnectDB = async (): Promise<void> => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
};
