import clsx from 'clsx';

type StatusValue =
  | 'PAID'
  | 'PARTIAL'
  | 'UNPAID'
  | 'DRAFT'
  | 'ISSUED'
  | 'CANCELLED'
  | 'NEW'
  | 'CONTACTED'
  | 'CLOSED'
  | 'ACTIVE'
  | 'INACTIVE'
  | 'FEATURED';

const STATUS_STYLES: Record<StatusValue, string> = {
  PAID: 'bg-[#DCFCE7] text-[#15803D]',
  ACTIVE: 'bg-[#DCFCE7] text-[#15803D]',
  PARTIAL: 'bg-[#FEF3C7] text-[#B45309]',
  CONTACTED: 'bg-[#FEF3C7] text-[#B45309]',
  FEATURED: 'bg-[#FEF3C7] text-[#B45309]',
  UNPAID: 'bg-[#FEE2E2] text-[#B91C1C]',
  CANCELLED: 'bg-[#FEE2E2] text-[#B91C1C]',
  NEW: 'bg-[#DBEAFE] text-[#1D4ED8]',
  ISSUED: 'bg-[#DBEAFE] text-[#1D4ED8]',
  DRAFT: 'bg-[#F1F5F9] text-[#475569]',
  CLOSED: 'bg-[#F1F5F9] text-[#475569]',
  INACTIVE: 'bg-[#F1F5F9] text-[#475569]',
};

interface StatusChipProps {
  status: string;
  label?: string;
  className?: string;
}

export function StatusChip({ status, label, className }: StatusChipProps) {
  const key = status.toUpperCase() as StatusValue;
  const style = STATUS_STYLES[key] ?? 'bg-[#F1F5F9] text-[#475569]';

  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide whitespace-nowrap',
        style,
        className
      )}
    >
      {label ?? status}
    </span>
  );
}
