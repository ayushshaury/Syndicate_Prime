import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return true;
  if (isConnected && mongoose.connection.readyState === 2) {
    await mongoose.connection.asPromise();
    return mongoose.connection.readyState === 1;
  }

  if (!env.mongodbUri) {
    console.warn('[db] MONGODB_URI is not set. Running without a live MongoDB connection.');
    return false;
  }

  // Bypass local DNS servers on Windows that refuse SRV queries for mongodb+srv://
  if (process.platform === 'win32' && env.mongodbUri.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      autoIndex: env.nodeEnv !== 'production',
    });
    isConnected = true;
    console.log('[db] Connected to MongoDB Atlas');
    return true;
  } catch (error) {
    isConnected = false;
    console.error('[db] MongoDB connection failed:', error.message);
    return false;
  }
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
