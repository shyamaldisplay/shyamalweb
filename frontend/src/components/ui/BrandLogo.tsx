import clsx from 'clsx';
import { cld } from '../../lib/cloudinary';

interface BrandLogoProps {
  logoUrl?: string | null;
  businessName?: string;
  compact?: boolean;
  variant?: 'public' | 'admin';
  inverse?: boolean;
  className?: string;
}

export function BrandLogo({
  logoUrl,
  businessName = 'ShyamalSign',
  compact = false,
  variant = 'public',
  inverse = false,
  className,
}: BrandLogoProps) {
  if (logoUrl && !compact) {
    return (
      <img
        src={cld(logoUrl, 240)}
        alt={businessName}
        className={clsx('h-9 w-auto max-w-[180px] object-contain', className)}
      />
    );
  }

  if (compact) {
    return (
      <span
        className={clsx(
          'inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#2563EB] text-xs font-bold tracking-tight text-white',
          className
        )}
      >
        SS
      </span>
    );
  }

  if (variant === 'admin') {
    return (
      <span
        className={clsx(
          'inline-flex items-center font-["Plus_Jakarta_Sans"] text-[19px] font-bold tracking-[-0.02em] text-[#0F172A]',
          className
        )}
      >
        Shyamal<span className="text-[#2563EB]">Sign</span>
      </span>
    );
  }

  return (
    <span
      className={clsx(
        'inline-block font-["Poppins"] text-[23px] font-extrabold leading-[1.05] tracking-[-0.03em] border-b-[3px] pb-[1px]',
        inverse
          ? 'text-[#F97316] border-[#F97316]'
          : 'text-[#EA580C] border-[#EA580C]',
        className
      )}
    >
      ShyamalSign
    </span>
  );
}
