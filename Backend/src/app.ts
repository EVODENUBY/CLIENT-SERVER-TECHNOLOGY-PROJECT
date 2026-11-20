import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { env } from './config/env';
import { mountApiDocs } from './docs/swagger';
import { renderWelcomePage } from './docs/welcome';
import { httpLogger } from './logger/httpLogger';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { requestId } from './middleware/requestId';
import routes from './routes';
import { ok } from './utils/apiResponse';

const WELCOME_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'";

export function createApp(): express.Express {
  const app = express();

  app.set('trust proxy', env.TRUST_PROXY);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(requestId);
  app.use(httpLogger);

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/', (_req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.setHeader('Content-Security-Policy', WELCOME_CSP);
    res.type('html').send(
      renderWelcomePage({
        database: connected ? 'connected' : 'disconnected',
        uptime: process.uptime(),
        version: '3.0'
      })
    );
  });

  app.get('/health', (_req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json(
      ok({
        status: connected ? 'ok' : 'degraded',
        uptime: process.uptime(),
        database: connected ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
      })
    );
  });

  mountApiDocs(app);

  app.use(routes);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
