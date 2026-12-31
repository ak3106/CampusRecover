import mongoose from 'mongoose';
import { config } from './env.js';

export async function connectDatabase() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongoUri);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export async function runInTransaction(work) {
  const session = await mongoose.startSession();
  try {
    try {
      let result;
      await session.withTransaction(async () => {
        result = await work(session);
      });
      return result;
    } catch (error) {
      const unsupported = /transaction numbers are only allowed|transactions are not supported|replica set|retryable writes|does not support retryable/i.test(
        error.message || '',
      );
      if (!unsupported) throw error;
      return work(null);
    }
  } finally {
    await session.endSession();
  }
}
