import mongoose from 'mongoose';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';
import { scoped } from './logger';
import { markOverduePickups } from './modules/pickups/pickups.service';

const logger = scoped('bootstrap');

async function start(): Promise<void> {
  await connectDatabase();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.success(`HTTP server listening on port ${env.PORT}`);
  });

  const overdueTimer = setInterval(() => {
    void markOverduePickups().catch((error: unknown) => {
      logger.warn('overdue pickup evaluation failed', { error: String(error) });
    });
  }, 60_000);
  overdueTimer.unref();

  const shutdown = async (signal: string): Promise<void> => {
    logger.warn(`${signal} received, shutting down`);
    clearInterval(overdueTimer);
    server.close();
    await disconnectDatabase();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void start().catch((error: unknown) => {
  logger.error('Startup failed', { error: String(error) });
  void mongoose.disconnect();
  process.exit(1);
});
