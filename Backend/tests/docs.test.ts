import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { openapiSpec } from '../src/docs/openapi';

const app = createApp();

describe('service surface', () => {
  it('serves a welcome page linking to the API docs', async () => {
    const response = await request(app).get('/');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.text).toContain('View API docs');
    expect(response.text).toContain('/api-docs');
  });

  it('serves interactive API docs', async () => {
    const response = await request(app).get('/api-docs/');

    expect(response.status).toBe(200);
    expect(response.text).toContain('swagger-ui');
  });

  it('exposes the OpenAPI document with documented zones', async () => {
    const response = await request(app).get('/api-docs/openapi.json');

    expect(response.status).toBe(200);
    expect(response.body.openapi).toBe('3.0.3');
    expect(response.body.paths['/api/v1/zones']).toBeDefined();
    expect(Object.keys(openapiSpec.paths).length).toBeGreaterThan(10);
  });

  it('exposes local and production servers in the OpenAPI document', async () => {
    const response = await request(app).get('/api-docs/openapi.json');

    expect(response.body.servers).toEqual([
      { url: 'https://client-server-technology-project.onrender.com', description: 'Production (Render)' },
      { url: `http://localhost:${env.PORT}`, description: 'Local development' }
    ]);
  });

  it('reports database health', async () => {
    const response = await request(app).get('/health');

    expect([200, 503]).toContain(response.status);
    expect(response.body.data).toHaveProperty('database');
  });

  it('adds a request id to responses', async () => {
    const response = await request(app).get('/health');

    expect(response.headers['x-request-id']).toMatch(/^[\w-]{1,64}$/);
  });

  it('trusts one proxy hop for forwarded client IPs', () => {
    expect(app.get('trust proxy')).toBe(1);
  });
});
