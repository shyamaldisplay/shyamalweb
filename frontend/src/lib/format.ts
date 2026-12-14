import { format } from 'date-fns';
import { cld } from './cloudinary';
import { buildWhatsAppUrl } from './whatsapp';

export { cld, buildWhatsAppUrl };

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '-';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '-';
  return format(date, 'dd MMM yyyy');
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '-';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '-';
  return format(date, 'dd MMM yyyy, hh:mm a');
}
