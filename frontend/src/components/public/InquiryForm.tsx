import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { usePublicSettings } from '../../hooks/usePublicData';
import { apiPost, extractApiError } from '../../lib/api';
import {
  DEFAULT_WHATSAPP_NUMBER,
  buildFormInquiryWhatsAppMessage,
  buildWhatsAppUrl,
} from '../../lib/whatsapp';
import { FormField } from '../ui/FormField';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import type { Inquiry } from '../../types';

const indianPhoneRegex = /^(?:\+?91[\s-]?)?[6-9]\d{9}$/;

const inquirySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  phone: z
    .string()
    .trim()
    .refine((val) => indianPhoneRegex.test(val.replace(/[\s-]/g, '')), {
      message: 'Enter a valid 10-digit Indian mobile number',
    }),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .optional()
    .or(z.literal('')),
  message: z.string().trim().max(2000).optional(),
  website: z.string().optional(),
});

type InquiryFormValues = z.infer<typeof inquirySchema>;

interface InquiryFormProps {
  productId?: string;
  productLabel?: string;
  onSuccess?: () => void;
}

export function InquiryForm({ productId, productLabel, onSuccess }: InquiryFormProps) {
  const { data: settings } = usePublicSettings();
  const [submitted, setSubmitted] = useState(false);
  const [submittedWhatsAppUrl, setSubmittedWhatsAppUrl] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InquiryFormValues>({
    resolver: zodResolver(inquirySchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      message: productLabel ? `Interested in ${productLabel}` : '',
      website: '',
    },
  });

  const onSubmit = async (values: InquiryFormValues) => {
    setServerError(null);
    try {
      const cleanPhone = values.phone.replace(/[\s-]/g, '');
      await apiPost<Inquiry>('/public/inquiries', {
        name: values.name,
        phone: cleanPhone,
        email: values.email || undefined,
        message: values.message || undefined,
        productId: productId || undefined,
        website: values.website || '',
      });

      const targetWhatsApp = settings?.whatsapp || DEFAULT_WHATSAPP_NUMBER;
      const waMsg = buildFormInquiryWhatsAppMessage({
        name: values.name,
        phone: cleanPhone,
        email: values.email,
        productLabel,
        message: values.message,
      });
      const waUrl = buildWhatsAppUrl(targetWhatsApp, waMsg);
      setSubmittedWhatsAppUrl(waUrl);
      setSubmitted(true);
      toast.success('Inquiry submitted! Opening WhatsApp...');
      if (typeof window !== 'undefined') {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }
      reset();
      onSuccess?.();
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to submit inquiry');
      if (parsed.status === 429) {
        setServerError('Too many inquiries submitted from your network. Please wait an hour and try again.');
      } else {
        setServerError(parsed.message);
      }
    }
  };

  if (submitted) {
    return (
      <div className="rounded-[12px] border border-green-200 bg-green-50 p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#16A34A]" />
        <h3 className="mt-3 text-base font-semibold text-[#0F172A]">Thank you for your inquiry!</h3>
        <p className="mt-1 text-sm text-[#475569]">
          Our team at Shyamal Enterprise will reach out to you shortly.
        </p>
        {submittedWhatsAppUrl && (
          <div className="mt-4">
            <a
              href={submittedWhatsAppUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[8px] bg-[#16A34A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#15803D]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              Send on WhatsApp
            </a>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setSubmittedWhatsAppUrl(null);
          }}
          className="mt-4 block w-full text-xs font-semibold text-[#1D4ED8] hover:underline"
        >
          Send another inquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError && (
        <div role="alert" className="rounded-[8px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
          {serverError}
        </div>
      )}

      {/* Honeypot field */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
        {...register('website')}
      />

      <FormField label="Your Name" htmlFor="inq-name" required error={errors.name?.message}>
        <input
          id="inq-name"
          type="text"
          placeholder="e.g. Rajesh Patel"
          className="h-10 w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
          {...register('name')}
        />
      </FormField>

      <FormField
        label="Phone / WhatsApp"
        htmlFor="inq-phone"
        required
        error={errors.phone?.message}
        hint="10-digit Indian mobile number (optional +91)"
      >
        <input
          id="inq-phone"
          type="tel"
          placeholder="+91 9876543210"
          className="h-10 w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
          {...register('phone')}
        />
      </FormField>

      <FormField label="Email (Optional)" htmlFor="inq-email" error={errors.email?.message}>
        <input
          id="inq-email"
          type="email"
          placeholder="you@company.com"
          className="h-10 w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
          {...register('email')}
        />
      </FormField>

      <FormField label="Requirement Details (Optional)" htmlFor="inq-msg" error={errors.message?.message}>
        <textarea
          id="inq-msg"
          rows={3}
          placeholder="Size, quantity, branding requirement, or delivery city..."
          className="w-full rounded-[8px] border border-[#CBD5E1] bg-white p-3 text-sm text-[#0F172A] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
          {...register('message')}
        />
      </FormField>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[8px] bg-[#16A34A] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40 disabled:opacity-60"
      >
        {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <WhatsAppIcon className="h-4 w-4" />}
        {isSubmitting ? 'Submitting...' : 'Continue to WhatsApp'}
      </button>
      <p className="text-center text-[11px] text-[#64748B]">
        Saves your inquiry and opens WhatsApp with your details pre-filled.
      </p>
    </form>
  );
}
