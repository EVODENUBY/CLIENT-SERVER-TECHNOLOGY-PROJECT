import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { PwcsMark } from './PwcsMark';

export function RouteErrorPage() {
  const error = useRouteError();
  const status = isRouteErrorResponse(error) ? error.status : null;
  const responseMessage = isRouteErrorResponse(error) ? String(error.data?.message ?? error.statusText ?? '') : '';
  const detail = responseMessage || (error instanceof Error ? error.message : 'An unexpected application error occurred.');
  const notFound = status === 404;

  return (
    <main className="route-error-page">
      <section className="route-error-card">
        <div className="route-error-brand">
          <PwcsMark size={34} />
          <span>PWCS</span>
        </div>
        <span className="route-error-icon"><AlertTriangle size={24} /></span>
        <p className="route-error-kicker">{notFound ? 'Navigation' : 'Workspace'}</p>
        <h1>{notFound ? 'Page not found' : 'Something went wrong'}</h1>
        <p className="route-error-message">
          {notFound
            ? 'The page you requested is not available. Return home or reload the application.'
            : 'This page could not be displayed. Reload the application and try again.'}
        </p>
        {status && <p className="route-error-status">Error {status}</p>}
        <div className="route-error-actions">
          <button type="button" onClick={() => window.location.reload()} className="route-error-primary">
            <RotateCcw size={15} />
            Reload page
          </button>
          <Link to="/" className="route-error-secondary">
            <Home size={15} />
            Go home
          </Link>
        </div>
        <details className="route-error-details">
          <summary>Technical details</summary>
          <code>{detail}</code>
        </details>
      </section>
    </main>
  );
}
