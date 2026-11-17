import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { httpLogger } from './logger/httpLogger';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import routes from './routes';
import { ok } from './utils/apiResponse';

export function createApp(): express.Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(httpLogger);

  app.get('/health', (_req, res) => {
    res.json(ok({ status: 'ok', uptime: process.uptime() }));
  });

  app.use(routes);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
