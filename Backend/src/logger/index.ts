import { env } from '../config/env';
import { Logger } from './Logger';

export const logger = new Logger(env.APP_NAME, env.LOG_LEVEL);

export function scoped(scope: string): Logger {
  return logger.child(scope);
}
