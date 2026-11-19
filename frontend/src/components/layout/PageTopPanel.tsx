import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface PageTopPanelProps {
  kicker: string;
  title: string;
  description: string;
  actions?: ReactNode;
  children?: ReactNode;
  compact?: boolean;
}

export function PageTopPanel({ kicker, title, description, actions, children, compact = false }: PageTopPanelProps) {
  return (
    <section className="page-top-panel relative -mx-5 -mt-[104px] overflow-hidden rounded-b-[28px] bg-[#e8f2ea] shadow-[0_24px_50px_-42px_rgba(15,23,42,.4)] sm:-mx-7 lg:-mx-9 lg:-mt-[112px]">
      <img src="/banner.png" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-center" />
      <div className="absolute inset-0 bg-gradient-to-r from-white/35 via-white/10 to-transparent" />
      <div className={cn(
        'relative flex flex-col px-5 pt-[104px] sm:px-7 lg:px-9 lg:pt-[112px]',
        compact ? 'min-h-[220px] pb-3 sm:min-h-[210px] lg:min-h-[200px]' : 'min-h-[330px] pb-4 sm:min-h-[320px] lg:min-h-[300px]'
      )}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-emerald-700">{kicker}</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-[#0b3d26] sm:text-3xl">{title}</h1>
            <p className="mt-1 text-sm font-semibold text-[#14532d]/75">{description}</p>
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
        {children && <div className={cn('mt-auto', compact ? 'pt-3' : 'pt-5')}>{children}</div>}
      </div>
    </section>
  );
}
