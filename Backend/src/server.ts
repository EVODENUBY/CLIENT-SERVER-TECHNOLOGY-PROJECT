import mongoose from 'mongoose';
import { createApp } from './app';
import { env } from './config/env';
import { scoped } from './logger';

const logger = scoped('bootstrap');

async function start(): Promise<void> {
  await mongoose.connect(env.MONGODB_URI);
  logger.success('MongoDB connected');

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.success(`HTTP server listening on port ${env.PORT}`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.warn(`${signal} received, shutting down`);
    server.close();
    await mongoose.disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void start().catch((error: unknown) => {
  logger.error('Startup failed', { error: String(error) });
  process.exit(1);
});
