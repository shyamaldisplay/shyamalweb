import { useOutletContext } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { WhatsAppIcon } from '../../components/ui/WhatsAppIcon';
import { Building2, MapPin, Phone } from 'lucide-react';
import { usePublicSettings } from '../../hooks/usePublicData';
import type { PublicOutletContext } from '../../layouts/PublicLayout';

export function AboutPage() {
  const { openQuoteModal } = useOutletContext<PublicOutletContext>();
  const { data: settings } = usePublicSettings();

  const businessName = settings?.businessName || 'Shyamal Enterprise';
  const address = [
    settings?.addressLine1,
    settings?.addressLine2,
    [settings?.city, settings?.state, settings?.pincode].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <>
      <Helmet>
        <title>About | ShyamalSign</title>
        <meta name="description" content={settings?.tagline || `About ${businessName}`} />
        <meta property="og:image" content="/brand/logo.png" />
      </Helmet>

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-[12px] border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <span className="inline-block rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-semibold text-[#EA580C]">
            About Us
          </span>
          <h1 className="mt-3 font-['Poppins'] text-3xl font-bold text-[#0F172A]">{businessName}</h1>
          {settings?.tagline && (
            <p className="mt-2 text-base font-medium text-[#1D4ED8]">{settings.tagline}</p>
          )}

          <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600">
            {settings?.aboutText ? (
              <p className="whitespace-pre-line">{settings.aboutText}</p>
            ) : (
              <p>
                {businessName} supplies advertising and display products for retail, events,
                exhibitions, and commercial promotions. Reach out to our team for product pricing,
                custom sizes, and bulk orders.
              </p>
            )}
          </div>

          <div className="mt-8 grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-3 text-sm">
            {address && (
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                <div>
                  <p className="font-semibold text-[#0F172A]">Location</p>
                  <p className="text-xs text-slate-600">{address}</p>
                </div>
              </div>
            )}
            {settings?.phone && (
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                <div>
                  <p className="font-semibold text-[#0F172A]">Phone</p>
                  <p className="text-xs text-slate-600">{settings.phone}</p>
                </div>
              </div>
            )}
            {settings?.gstins && settings.gstins.length > 0 && (
              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                <div>
                  <p className="font-semibold text-[#0F172A]">GSTIN</p>
                  {settings.gstins.map((g) => (
                    <p key={g.gstin} className="text-xs text-slate-600">
                      {g.label}: <span className="font-mono">{g.gstin}</span>
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-8">
            <button
              type="button"
              onClick={() => openQuoteModal()}
              className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#16A34A] px-5 text-sm font-semibold text-white hover:bg-[#15803D]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              WhatsApp Enquiry
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
