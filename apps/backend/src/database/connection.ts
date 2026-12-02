import dns from 'dns';
import mongoose from 'mongoose';
import { env } from '../config/env';

export async function connectDatabase(): Promise<void> {
  try {
    // Node's c-ares resolver on Windows can default to 127.0.0.1 and fail SRV lookups with ECONNREFUSED.
    if (env.MONGODB_URI.startsWith('mongodb+srv://')) {
      const servers = dns.getServers();
      if (servers.length === 0 || servers.every((server) => server === '127.0.0.1' || server === '::1')) {
        dns.setServers(['1.1.1.1', '8.8.8.8']);
      }
    }

    mongoose.set('strictQuery', true);
    if (env.MONGODB_DEBUG) {
      mongoose.set('debug', true);
    }

    await mongoose.connect(env.MONGODB_URI, {
      autoIndex: env.NODE_ENV !== 'production',
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log('[Database] MongoDB connected successfully.');
  } catch (error) {
    console.error('[Database] MongoDB connection error:', error);
    // In dev without running mongo, warn rather than crash immediately
    if (env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }

  mongoose.connection.on('disconnected', () => {
    console.warn('[Database] MongoDB disconnected. Attempting reconnection...');
  });

  mongoose.connection.on('error', (err) => {
    console.error('[Database] MongoDB runtime error:', err);
  });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  console.log('[Database] MongoDB connection closed.');
}
