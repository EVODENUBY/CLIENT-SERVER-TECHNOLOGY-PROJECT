import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const tones: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
  success: 'bg-green-50 text-green-800 ring-green-200',
  warning: 'bg-amber-50 text-amber-800 ring-amber-200',
  danger: 'bg-red-50 text-red-800 ring-red-200',
  info: 'bg-teal-50 text-teal-800 ring-teal-200'
};

export function Badge({ tone = 'neutral', className, compact, children }: { tone?: Tone; className?: string; compact?: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-semibold ring-1 ring-inset',
        compact ? 'px-1.5 py-0 text-[7px]' : 'px-2.5 py-1 text-xs',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
