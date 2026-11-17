import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_NAME: z.string().min(1).default('PWCS'),
  APP_TIMEZONE: z.string().min(1).default('UTC'),
  MONGODB_URI: z.string().min(1).default('mongodb://localhost:27017/pwcs'),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['DEBUG', 'INFO', 'SUCCESS', 'WARN', 'ERROR', 'SILENT']).default('INFO'),
  JWT_SECRET: z.string().min(1).default('dev-only-secret'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  COOKIE_NAME: z.string().min(1).default('pwcs_session'),
  PICKUP_HORIZON_DAYS: z.coerce.number().int().positive().default(30),
  PICKUP_DEADLINE_HOUR: z.coerce.number().int().min(0).max(23).default(18),
  PICKUP_DEADLINE_MINUTE: z.coerce.number().int().min(0).max(59).default(0),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100)
});

export const env = schema.parse(process.env);
