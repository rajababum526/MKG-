import React from 'react';

interface BrandLogoProps {
  variant?: 'horizontal' | 'compact';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'horizontal', className = '' }) => {
  const shieldMark = (
    <svg
      width="34"
      height="34"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mkgLogoStroke" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1677FF" />
          <stop offset="55%" stopColor="#00D4FF" />
          <stop offset="100%" stopColor="#8055FF" />
        </linearGradient>
        <linearGradient id="mkgLogoFill" x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0B1426" />
          <stop offset="100%" stopColor="#070B14" />
        </linearGradient>
      </defs>
      <path
        d="M32 4L54 12.5V29.5C54 43.2 44.6 54.6 32 59.5C19.4 54.6 10 43.2 10 29.5V12.5L32 4Z"
        fill="url(#mkgLogoFill)"
        stroke="url(#mkgLogoStroke)"
        strokeWidth="2.5"
      />
      <path
        d="M17.5 23V40M17.5 23L24 33.5L30.5 23V40"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M35.5 23V40M35.5 31.5L43.5 23M35.5 31.5L44.5 40"
        stroke="#00D4FF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 18H16M48 18H52M32 9V13" stroke="#1677FF" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
      <circle cx="32" cy="14" r="1.8" fill="#00D4FF" />
    </svg>
  );

  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-2 shrink-0 ${className}`}>
        {shieldMark}
        <span className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap">
          MKG Cyber Security
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      {shieldMark}
      <span className="font-display font-bold text-sm sm:text-base tracking-tight text-white whitespace-nowrap">
        Megha Kumari Gupta Cyber Security
      </span>
    </span>
  );
};
