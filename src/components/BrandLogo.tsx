import React from 'react';
import founderPortrait from '../assets/images/megha_kumari_gupta_portrait.jpg';

interface BrandLogoProps {
  variant?: 'horizontal' | 'compact';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'horizontal', className = '' }) => {
  const portraitMark = (
    <span className="relative inline-flex items-center justify-center w-9 h-9 rounded-full p-[1.5px] bg-gradient-to-tr from-[#1677FF] via-[#00D4FF] to-[#8055FF] shrink-0 shadow-[0_0_16px_rgba(0,212,255,0.28)]">
      <img
        src={founderPortrait}
        alt="MKG Cyber Security Logo"
        referrerPolicy="no-referrer"
        className="w-full h-full rounded-full object-cover object-top bg-[#0B1426]"
      />
    </span>
  );

  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
        {portraitMark}
        <span className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap">
          MKG Cyber Security
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-3 shrink-0 ${className}`}>
      {portraitMark}
      <span className="font-display font-bold text-sm sm:text-base tracking-tight text-white whitespace-nowrap">
        Megha Kumari Gupta Cyber Security
      </span>
    </span>
  );
};
