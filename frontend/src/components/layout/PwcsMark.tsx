import markMask from '../../assets/brand/pwcs-icon-transparent.png';

interface PwcsMarkProps {
  size?: number;
  className?: string;
}

export function PwcsMark({ size = 42, className }: PwcsMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={`pwcs-mark${className ? ` ${className}` : ''}`}
      style={{
        width: size,
        height: size,
        WebkitMaskImage: `url(${markMask})`,
        maskImage: `url(${markMask})`
      }}
    />
  );
}
