import mongoose from 'mongoose';
import { env } from '../config/env';
import { scoped } from '../logger';

const logger = scoped('database');

export async function connectDatabase(): Promise<void> {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  logger.success('connected');
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  logger.info('disconnected');
}
