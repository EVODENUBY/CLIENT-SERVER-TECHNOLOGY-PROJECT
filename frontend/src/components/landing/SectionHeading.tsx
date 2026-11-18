import type { ReactNode } from 'react';
import { Reveal } from './Reveal';

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  children?: ReactNode;
}

export function SectionHeading({ eyebrow, title, description, align = 'center', children }: SectionHeadingProps) {
  const centered = align === 'center';

  return (
    <Reveal className={`max-w-2xl ${centered ? 'mx-auto text-center' : ''}`}>
      <span className="eyebrow-pill">
        <span className="eyebrow-dot" />
        {eyebrow}
      </span>
      <h2 className="section-title mt-5">{title}</h2>
      {description ? <p className={`section-description mt-4 ${centered ? 'mx-auto' : ''}`}>{description}</p> : null}
      {children}
    </Reveal>
  );
}
