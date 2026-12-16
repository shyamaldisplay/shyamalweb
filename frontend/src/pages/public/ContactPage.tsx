import { Helmet } from 'react-helmet-async';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { WhatsAppIcon } from '../../components/ui/WhatsAppIcon';
import { usePublicSettings } from '../../hooks/usePublicData';
import {
  DEFAULT_WHATSAPP_NUMBER,
  buildGeneralWhatsAppMessage,
  buildWhatsAppUrl,
} from '../../lib/whatsapp';
import { InquiryForm } from '../../components/public/InquiryForm';

export function ContactPage() {
  const { data: settings } = usePublicSettings();

  const address = [
    settings?.addressLine1,
    settings?.addressLine2,
    [settings?.city, settings?.state, settings?.pincode].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(', ');

  const safeMapUrl =
    settings?.mapUrl && settings.mapUrl.startsWith('https://') ? settings.mapUrl : null;

  return (
    <>
      <Helmet>
        <title>Contact | ShyamalSign</title>
        <meta
          name="description"
          content="Contact Shyamal Enterprise for advertising and display product quotes."
        />
        <meta property="og:image" content="/brand/logo.png" />
      </Helmet>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="font-['Poppins'] text-3xl font-bold text-[#0F172A]">Contact Us</h1>
          <p className="mt-1 text-sm text-slate-600">
            Send us your inquiry or visit our office during working hours.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="rounded-[12px] border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {settings?.businessName || 'Shyamal Enterprise'}
              </h2>

              {address && (
                <div className="flex items-start gap-3 text-sm text-slate-600">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]" />
                  <span>{address}</span>
                </div>
              )}

              {settings?.phone && (
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <Phone className="h-5 w-5 shrink-0 text-[#EA580C]" />
                  <a href={`tel:${settings.phone}`} className="font-medium text-[#0F172A] hover:underline">
                    {settings.phone}
                  </a>
                </div>
              )}

              <div className="flex items-center gap-3 text-sm text-slate-600">
                <WhatsAppIcon className="h-5 w-5 shrink-0 text-[#16A34A]" />
                <a
                  href={buildWhatsAppUrl(
                    settings?.whatsapp || DEFAULT_WHATSAPP_NUMBER,
                    buildGeneralWhatsAppMessage()
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#16A34A] hover:underline"
                >
                  WhatsApp: {settings?.whatsapp || DEFAULT_WHATSAPP_NUMBER}
                </a>
              </div>

              {settings?.email && (
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <Mail className="h-5 w-5 shrink-0 text-[#1D4ED8]" />
                  <a href={`mailto:${settings.email}`} className="font-medium text-[#0F172A] hover:underline">
                    {settings.email}
                  </a>
                </div>
              )}

              {settings?.workingHours && (
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <Clock className="h-5 w-5 shrink-0 text-slate-500" />
                  <span>{settings.workingHours}</span>
                </div>
              )}
            </div>

            {safeMapUrl && (
              <div className="overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-sm">
                <iframe
                  title="Business location map"
                  src={safeMapUrl}
                  className="h-64 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
          </div>

          <div className="rounded-[12px] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-[#0F172A]">Send an Inquiry</h2>
            <InquiryForm />
          </div>
        </div>
      </div>
    </>
  );
}
