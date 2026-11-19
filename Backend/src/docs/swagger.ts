import type { Express, NextFunction, Request, Response } from 'express';
import swaggerUi from 'swagger-ui-express';
import { openapiSpec } from './openapi';

interface SwaggerRequest {
  credentials?: string;
  headers?: Record<string, string>;
  [key: string]: unknown;
}

const DOCS_CSP = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'none'"
].join('; ');

const customCss = `
  :root {
    --pwcs-forest: #166534;
    --pwcs-deep: #14532d;
    --pwcs-teal: #0f766e;
    --pwcs-line: #e2e8f0;
    --pwcs-muted: #64748b;
    --pwcs-canvas: #f8fafc;
  }
  body { background: var(--pwcs-canvas); }
  .swagger-ui .topbar {
    background-color: var(--pwcs-deep);
    padding: 14px 0;
    border-bottom: 3px solid #22c55e;
  }
  .swagger-ui .topbar .download-url-wrapper { display: none; }
  .swagger-ui .info { margin: 36px 0 24px; }
  .swagger-ui .info .title { color: var(--pwcs-deep); font-weight: 700; letter-spacing: -0.02em; }
  .swagger-ui .info .description { color: var(--pwcs-muted); line-height: 1.6; }
  .swagger-ui .info .description code {
    background: #e8f5ee; color: var(--pwcs-forest); padding: 2px 6px; border-radius: 5px;
  }
  .swagger-ui .scheme-container {
    background: #fff; border: 1px solid var(--pwcs-line); border-radius: 12px;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05); padding: 16px 20px;
  }
  .swagger-ui .opblock {
    border-radius: 10px; border: 1px solid var(--pwcs-line);
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04); overflow: hidden; margin-bottom: 12px;
  }
  .swagger-ui .opblock .opblock-summary { padding: 12px 16px; }
  .swagger-ui .opblock .opblock-summary-method {
    border-radius: 6px; font-weight: 700; min-width: 72px; text-align: center;
  }
  .swagger-ui .opblock.opblock-get .opblock-summary-method { background: var(--pwcs-teal); }
  .swagger-ui .opblock.opblock-post .opblock-summary-method { background: var(--pwcs-forest); }
  .swagger-ui .opblock.opblock-patch .opblock-summary-method { background: #b45309; }
  .swagger-ui .opblock.opblock-delete .opblock-summary-method { background: #dc2626; }
  .swagger-ui .opblock .opblock-summary-path a { color: var(--pwcs-deep); font-weight: 600; }
  .swagger-ui .btn.execute {
    background-color: var(--pwcs-forest); border-color: var(--pwcs-forest); border-radius: 6px;
    color: #fff; font-weight: 600; padding: 8px 18px;
  }
  .swagger-ui .btn.execute:hover { background-color: var(--pwcs-deep); border-color: var(--pwcs-deep); }
  .swagger-ui .btn.authorize {
    background-color: transparent; border-color: var(--pwcs-forest); border-radius: 6px;
    color: var(--pwcs-forest); font-weight: 600;
  }
  .swagger-ui .responses-inner h4, .swagger-ui .responses-inner h5 { color: var(--pwcs-deep); }
  .swagger-ui .response-col_status .response-undocumented { display: none; }
  .swagger-ui .model-box { border-radius: 8px; }
  .swagger-ui .model-title { color: var(--pwcs-deep); }
  .swagger-ui .parameter__name { color: var(--pwcs-deep); font-weight: 600; }
  .swagger-ui .loading-container .loading::after { border-color: var(--pwcs-forest) transparent transparent; }
`;

const swaggerOptions = {
  deepLinking: true,
  displayRequestDuration: true,
  filter: true,
  persistAuthorization: true,
  tryItOutEnabled: true,
  defaultModelsExpandDepth: 1,
  syntaxHighlight: { activate: true, theme: 'agate' },
  requestInterceptor: (request: SwaggerRequest): SwaggerRequest => {
    request.credentials = 'include';
    request.headers = { ...(request.headers ?? {}), 'X-Requested-With': 'XMLHttpRequest' };
    return request;
  }
};

function applyDocsHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Content-Security-Policy', DOCS_CSP);
  res.setHeader('Cache-Control', 'no-cache');
  next();
}

export function mountApiDocs(app: Express): void {
  app.use('/api-docs', applyDocsHeaders);

  app.get('/api-docs/openapi.json', (_req, res) => {
    res.json(openapiSpec);
  });

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiSpec, {
    customCss,
    customSiteTitle: 'PWCS API Reference',
    swaggerOptions
  }));
}
