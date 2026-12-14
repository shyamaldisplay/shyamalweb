import { useState } from 'react';
import clsx from 'clsx';
import { usePublicSettings } from '../../hooks/usePublicData';
import { cld } from '../../lib/cloudinary';

export interface LogoProps {
  variant?: 'default' | 'white';
  height?: number;
  compact?: boolean;
  logoUrl?: string | null;
  className?: string;
}

// Natural aspect ratio of trimmed bundled logo assets (800 x 286)
const LOGO_ASPECT = 800 / 286;

export function Logo({
  variant = 'default',
  height = 40,
  compact = false,
  logoUrl,
  className,
}: LogoProps) {
  const { data: settings } = usePublicSettings();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (compact) {
    const iconSrc = '/brand/favicon.png';
    if (failedSrc === iconSrc) {
      return (
        <span
          className={clsx(
            'inline-flex items-center justify-center rounded-[8px] bg-[#EA580C] text-xs font-bold tracking-tight text-white',
            className
          )}
          style={{ width: height, height }}
        >
          SS
        </span>
      );
    }

    return (
      <img
        src={iconSrc}
        alt="ShyamalSign"
        width={height}
        height={height}
        style={{ width: height, height }}
        onError={() => setFailedSrc(iconSrc)}
        className={clsx('shrink-0 object-contain', className)}
      />
    );
  }

  const width = Math.round(height * LOGO_ASPECT);
  const customLogo = logoUrl !== undefined ? logoUrl : settings?.logoUrl;
  const customSrc = customLogo ? cld(customLogo, Math.max(width * 2, 320)) : null;

  const bundled1x = variant === 'white' ? '/brand/logo-white.png' : '/brand/logo.png';
  const bundled2x = variant === 'white' ? '/brand/logo-white@2x.png' : '/brand/logo@2x.png';

  const activeSrc = customSrc || bundled1x;

  if (failedSrc === activeSrc) {
    return (
      <span
        className={clsx(
          'inline-block font-["Poppins"] text-[23px] font-extrabold leading-[1.05] tracking-[-0.03em] border-b-[3px] pb-[1px]',
          variant === 'white'
            ? 'text-[#F97316] border-[#F97316]'
            : 'text-[#EA580C] border-[#EA580C]',
          className
        )}
      >
        ShyamalSign
      </span>
    );
  }

  if (customSrc) {
    return (
      <img
        src={customSrc}
        alt="ShyamalSign"
        width={width}
        height={height}
        style={{ height, width: 'auto' }}
        onError={() => setFailedSrc(customSrc)}
        className={clsx('max-w-[200px] shrink-0 object-contain', className)}
      />
    );
  }

  return (
    <img
      src={bundled1x}
      srcSet={`${bundled1x} 1x, ${bundled2x} 2x`}
      alt="ShyamalSign"
      width={width}
      height={height}
      style={{ height, width }}
      onError={() => setFailedSrc(bundled1x)}
      className={clsx('shrink-0 object-contain', className)}
    />
  );
}
