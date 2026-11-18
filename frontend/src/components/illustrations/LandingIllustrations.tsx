import type { HowItWorksStep } from '../../data/landingPageData';

type StepArt = HowItWorksStep['illustration'];

interface StepArtworkProps {
  variant: StepArt;
  className?: string;
}

export function StepArtwork({ variant, className = '' }: StepArtworkProps) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <ellipse cx="80" cy="107" rx="62" ry="7" fill="#D9EADF" />
      {variant === 'zone' ? <ZoneArt /> : null}
      {variant === 'schedule' ? <ScheduleArt /> : null}
      {variant === 'bins' ? <BinsArt /> : null}
      {variant === 'notify' ? <NotifyArt /> : null}
    </svg>
  );
}

function ZoneArt() {
  return (
    <g>
      <path d="M24 74q16-13 34-4 15-14 34-4 16-12 44-2v30H24Z" fill="#BFE3C6" />
      <path d="M26 78h108v18H26z" fill="#E7F3E9" />
      <path d="M40 78V58l20-14 20 14v20Z" fill="#fff" stroke="#A9CDB2" strokeWidth="2" />
      <path d="m36 59 24-17 24 17-3 4-21-14-21 14Z" fill="#2F8755" />
      <path d="M52 65h16v13H52z" fill="#A8D5D0" stroke="#fff" strokeWidth="2" />
      <path d="M94 76V60l14-10 14 10v16Z" fill="#fff" stroke="#A9CDB2" strokeWidth="2" />
      <path d="m91 61 17-12 17 12-2 3-15-10-15 10Z" fill="#0F766E" />
      <path d="M104 65h9v11h-9z" fill="#A8D5D0" />
      <path d="M80 11c-11 0-19 8-19 19 0 14 19 32 19 32s19-18 19-32c0-11-8-19-19-19Z" fill="#166534" />
      <circle cx="80" cy="30" r="8" fill="#fff" />
      <path d="M23 96h114" stroke="#8BBF97" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function ScheduleArt() {
  return (
    <g>
      <rect x="34" y="20" width="92" height="76" rx="10" fill="#fff" stroke="#C7DFCB" strokeWidth="2" />
      <path d="M34 34h92" stroke="#C7DFCB" strokeWidth="2" />
      <path d="M55 14v13M105 14v13" stroke="#166534" strokeWidth="5" strokeLinecap="round" />
      <rect x="48" y="43" width="18" height="15" rx="3" fill="#DCFCE7" />
      <rect x="72" y="43" width="18" height="15" rx="3" fill="#DCFCE7" />
      <rect x="96" y="43" width="18" height="15" rx="3" fill="#166534" />
      <path d="M48 68h18M72 68h18M96 68h18M48 80h18M72 80h18" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(79 62) scale(0.62)">
        <path d="M0 14h56v36H0z" fill="#166534" />
        <path d="M56 22h26l14 19v9H56z" fill="#fff" stroke="#9CB5A5" strokeWidth="3" />
        <path d="M61 26h18l10 14H61z" fill="#A9D3DB" />
        <circle cx="15" cy="52" r="9" fill="#25382E" />
        <circle cx="62" cy="52" r="9" fill="#25382E" />
      </g>
    </g>
  );
}

function BinsArt() {
  return (
    <g>
      <path d="M30 30h36l-4 68H34Z" fill="#16834B" />
      <path d="M26 25h44v9H26z" fill="#0E6338" />
      <path d="M43 48v28m-11-14 11 14 11-14" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M62 38h36l-4 60H66Z" fill="#2E86C1" />
      <path d="M58 33h44v9H58z" fill="#1F6697" />
      <path d="M75 55v28m-11-14 11 14 11-14" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M94 44h34l-4 54H98Z" fill="#E0B138" />
      <path d="M90 39h42v9H90z" fill="#B98D26" />
      <path d="M105 61v24m-10-12 10 12 10-12" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="44" cy="103" r="5" fill="#34443D" />
      <circle cx="76" cy="103" r="5" fill="#34443D" />
      <circle cx="107" cy="103" r="5" fill="#34443D" />
      <path d="M130 22c3-12 13-17 22-13-6 10-14 14-22 13Z" fill="#7FBF7C" />
    </g>
  );
}

function NotifyArt() {
  return (
    <g>
      <rect x="47" y="24" width="66" height="72" rx="12" fill="#fff" stroke="#C7DFCB" strokeWidth="2" />
      <path d="M63 42h34M63 54h30M63 66h20" stroke="#D6E3DA" strokeWidth="4" strokeLinecap="round" />
      <circle cx="104" cy="28" r="15" fill="#166534" />
      <path d="M104 20v10l7 4" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <g transform="translate(16 34)">
        <path d="M22 4c-7 0-12 5-12 12v11l-5 8h34l-5-8V16c0-7-5-12-12-12Z" fill="#166534" />
        <path d="M17 39a5 5 0 0 0 10 0" stroke="#166534" strokeWidth="3" strokeLinecap="round" />
        <circle cx="41" cy="6" r="6" fill="#F59E0B" stroke="#fff" strokeWidth="2" />
      </g>
      <path d="M120 76h20" stroke="#96C6A4" strokeWidth="3" strokeLinecap="round" />
      <path d="M132 88h10" stroke="#96C6A4" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

interface FloatingLeavesProps {
  className?: string;
}

export function FloatingLeaves({ className = '' }: FloatingLeavesProps) {
  return (
    <div className={`floating-leaves ${className}`} aria-hidden="true">
      <svg className="leaf leaf-one" viewBox="0 0 32 32" fill="none">
        <path d="M3 29C2 15 10 4 29 3c1 17-9 27-26 26Z" fill="#8ED29A" />
        <path d="M4 28C10 18 17 11 27 5" stroke="#fff" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <svg className="leaf leaf-two" viewBox="0 0 32 32" fill="none">
        <path d="M3 29C2 15 10 4 29 3c1 17-9 27-26 26Z" fill="#5DBB72" />
        <path d="M4 28C10 18 17 11 27 5" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <svg className="leaf leaf-three" viewBox="0 0 32 32" fill="none">
        <path d="M3 29C2 15 10 4 29 3c1 17-9 27-26 26Z" fill="#B4DF9D" />
        <path d="M4 28C10 18 17 11 27 5" stroke="#fff" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}
