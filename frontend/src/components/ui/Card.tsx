import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn('rounded-xl border border-line bg-surface shadow-sm', className)}>
      {children}
    </section>
  );
}

export function CardHeader({ title, description, action, className, compact }: { title: string; description?: string; action?: ReactNode; className?: string; compact?: boolean }) {
  return (
    <header className={cn('flex flex-wrap items-start justify-between gap-3 border-b border-line', compact ? 'px-4 py-3' : 'px-5 py-4', className)}>
      <div>
        <h2 className={cn('font-bold text-ink', compact ? 'text-sm' : 'text-base')}>{title}</h2>
        {description && <p className={cn('text-ink-muted', compact ? 'mt-0.5 text-[11px]' : 'mt-1 text-sm')}>{description}</p>}
      </div>
      {action}
    </header>
  );
}

export function CardBody({ className, children, padded = true }: { className?: string; children: ReactNode; padded?: boolean }) {
  return <div className={cn(padded ? 'p-5' : '', className)}>{children}</div>;
}
