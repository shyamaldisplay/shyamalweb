import { AlertCircle, Phone, RefreshCw } from 'lucide-react';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import { readLastKnownSettings } from '../../lib/queryPersist';
import {
  DEFAULT_WHATSAPP_NUMBER,
  buildGeneralWhatsAppMessage,
  buildWhatsAppUrl,
} from '../../lib/whatsapp';
import type { PublicSettings } from '../../types';

interface PublicErrorStateProps {
  title?: string;
  message?: string;
  onRetry: () => void;
  isRetrying?: boolean;
  settings?: PublicSettings | null;
}

export function PublicErrorState({
  title = 'Unable to load catalog right now',
  message = 'Our server took too long to respond or is temporarily unreachable. Please try again in a moment.',
  onRetry,
  isRetrying = false,
  settings,
}: PublicErrorStateProps) {
  const contact = settings ?? readLastKnownSettings();

  return (
    <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-8 text-center shadow-[0_2px_8px_rgba(15,23,42,0.04)] sm:p-10">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF7ED] text-[#EA580C]">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h2 className="mt-4 font-['Poppins'] text-lg font-bold text-[#0F172A]">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#64748B]">{message}</p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#EA580C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#C2410C] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${isRetrying ? 'animate-spin' : ''}`} />
          {isRetrying ? 'Retrying...' : 'Try again'}
        </button>

        {contact?.phone && (
          <a
            href={`tel:${contact.phone.replace(/\s+/g, '')}`}
            className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            <Phone className="h-4 w-4 text-[#1D4ED8]" />
            {contact.phone}
          </a>
        )}

        <a
          href={buildWhatsAppUrl(
            contact?.whatsapp || DEFAULT_WHATSAPP_NUMBER,
            buildGeneralWhatsAppMessage()
          )}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#16A34A] px-4 text-sm font-semibold text-white hover:bg-[#15803D]"
        >
          <WhatsAppIcon className="h-4 w-4" />
          WhatsApp
        </a>
      </div>
    </div>
  );
}
