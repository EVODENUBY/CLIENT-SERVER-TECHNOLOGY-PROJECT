import { isValidElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, createBrowserRouter: (routes: unknown) => ({ routes }) };
});

interface TestRoute {
  element?: ReactNode;
  errorElement?: ReactNode;
  children?: TestRoute[];
}

function isValidComponentType(type: unknown): boolean {
  return (
    typeof type === 'string' ||
    typeof type === 'function' ||
    (typeof type === 'object' && type !== null && '$$typeof' in type) ||
    typeof type === 'symbol'
  );
}

function collectTypes(node: ReactNode, found: unknown[]): void {
  if (isValidElement(node)) {
    found.push(node.type);
    collectTypes(node.props.children, found);
    return;
  }

  if (Array.isArray(node)) {
    node.forEach((child) => collectTypes(child, found));
  }
}

function collectRouteTypes(routes: TestRoute[], found: unknown[]): void {
  for (const route of routes) {
    if (route.element !== undefined) collectTypes(route.element, found);
    if (route.errorElement !== undefined) collectTypes(route.errorElement, found);
    if (route.children) collectRouteTypes(route.children, found);
  }
}

describe('route components', () => {
  it('uses valid React component types for every route element', async () => {
    const { router } = await import('../src/routes');
    const found: unknown[] = [];
    collectRouteTypes((router as unknown as { routes: TestRoute[] }).routes, found);
    expect(found.length).toBeGreaterThan(0);
    expect(found.every(isValidComponentType)).toBe(true);
  });

  it('provides a route-level error boundary', async () => {
    const { router } = await import('../src/routes');
    const routes = (router as unknown as { routes: TestRoute[] }).routes;
    expect(routes.some((route) => route.errorElement !== undefined)).toBe(true);
  });
});
