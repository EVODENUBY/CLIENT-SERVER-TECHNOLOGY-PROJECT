import type { Router } from 'express';
import { describe, expect, it } from 'vitest';
import { openapiSpec } from '../src/docs/openapi';
import v1Router from '../src/routes/v1';

interface ExpressLayer {
  route?: { path: string; methods: Record<string, boolean> };
  handle?: { stack?: ExpressLayer[] };
  regexp?: RegExp;
}

interface RouterLike {
  stack?: ExpressLayer[];
}

type DocumentedOperation = Record<string, any>;

const documented = openapiSpec.paths as Record<string, Record<string, DocumentedOperation>>;
const appLevelEndpoints = ['GET /', 'GET /health', 'GET /api-docs', 'GET /api-docs/openapi.json'];

function mountPath(layer: ExpressLayer): string {
  const source = layer.regexp?.source ?? '';
  const marker = source.indexOf('\\/?');
  const raw = marker >= 0 ? source.slice(0, marker) : source;
  return raw.replace(/^\^/, '').replace(/\\\//g, '/');
}

function collectRoutes(router: RouterLike, prefix = ''): string[] {
  const routes: string[] = [];
  for (const layer of router.stack ?? []) {
    if (layer.route) {
      for (const method of Object.keys(layer.route.methods)) {
        routes.push(`${method.toUpperCase()} ${prefix}${layer.route.path}`);
      }
    } else if (layer.handle?.stack) {
      routes.push(...collectRoutes(layer.handle, `${prefix}${mountPath(layer)}`));
    }
  }
  return routes;
}

function normalizePath(path: string): string {
  const withoutParams = path.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
  const withoutSlash = withoutParams.length > 1 ? withoutParams.replace(/\/$/, '') : withoutParams;
  return withoutSlash || '/';
}

function operation(path: string, method: string): DocumentedOperation {
  const specPath = normalizePath(path);
  expect(documented[specPath], `Missing OpenAPI path for ${method.toUpperCase()} ${path}`).toBeDefined();
  const specOperation = documented[specPath][method.toLowerCase()];
  expect(specOperation, `Missing OpenAPI operation for ${method.toUpperCase()} ${path}`).toBeDefined();
  return specOperation as DocumentedOperation;
}

const actualEndpoints = [...appLevelEndpoints, ...collectRoutes(v1Router as unknown as RouterLike, '/api/v1')];

describe('OpenAPI documentation coverage', () => {
  it('documents every registered HTTP endpoint', () => {
    expect(actualEndpoints.length).toBeGreaterThanOrEqual(21);
    for (const endpoint of actualEndpoints) {
      const [method, path] = endpoint.split(' ');
      operation(path, method);
    }
  });

  it('keeps documented API paths aligned with registered routers', () => {
    const registeredPaths = new Set(actualEndpoints.filter((endpoint) => endpoint.includes('/api/v1')).map((endpoint) => normalizePath(endpoint.split(' ')[1])));
    for (const path of Object.keys(documented).filter((candidate) => candidate.startsWith('/api/v1'))) {
      expect(registeredPaths.has(path), `Stale OpenAPI path: ${path}`).toBe(true);
    }
  });

  it('uses partial request schemas for PATCH operations', () => {
    const zonePatch = operation('/api/v1/zones/{id}', 'PATCH');
    const truckPatch = operation('/api/v1/trucks/{id}', 'PATCH');
    const zoneSchema = zonePatch.requestBody.content['application/json'].schema;
    const truckSchema = truckPatch.requestBody.content['application/json'].schema;
    expect(zoneSchema.$ref).toBe('#/components/schemas/ZonePatchInput');
    expect(truckSchema.$ref).toBe('#/components/schemas/TruckPatchInput');
  });

  it('documents rate limiting, request ids and nullable identity', () => {
    expect(operation('/api/v1/auth/register', 'POST').responses['429']).toBeDefined();
    expect(operation('/api/v1/auth/google', 'POST').responses['503']).toBeDefined();
    expect(operation('/health', 'GET').responses['503'].content['application/json'].schema.$ref).toBe('#/components/schemas/Health');
    expect((openapiSpec.components.schemas.ErrorEnvelope as DocumentedOperation).properties.requestId).toBeDefined();
    expect((openapiSpec.components.schemas.MeResponse as DocumentedOperation).allOf[1].properties.data.properties.user.nullable).toBe(true);
    expect(operation('/api/v1', 'GET').responses['200'].content['application/json'].schema.$ref).toBe('#/components/schemas/ApiMetadata');
  });
});
