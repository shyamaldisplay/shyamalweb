export const DEFAULT_WHATSAPP_NUMBER = '7777913160';

export interface ProductWhatsAppMessageParams {
  productName: string;
  size?: string | null;
  colour?: string | null;
  label?: string | null;
  priceText?: string | null;
  productUrl?: string | null;
}

export interface FormInquiryWhatsAppMessageParams {
  name: string;
  phone: string;
  email?: string | null;
  productLabel?: string | null;
  message?: string | null;
}

export function buildWhatsAppUrl(phone?: string | null, message?: string): string {
  const digits = (phone || DEFAULT_WHATSAPP_NUMBER).replace(/\D/g, '') || DEFAULT_WHATSAPP_NUMBER;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const base = `https://wa.me/${normalized}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function buildProductWhatsAppMessage({
  productName,
  size,
  colour,
  label,
  priceText,
  productUrl,
}: ProductWhatsAppMessageParams): string {
  const lines = [
    '*Product Inquiry — ShyamalSign*',
    '',
    'Hello Shyamal Enterprise! Please share quote & availability for:',
    `*Product:* ${productName.trim()}`,
  ];

  if (size?.trim()) lines.push(`*Size:* ${size.trim()}`);
  if (colour?.trim()) lines.push(`*Colour:* ${colour.trim()}`);
  if (!size?.trim() && !colour?.trim() && label?.trim()) {
    lines.push(`*Option:* ${label.trim()}`);
  }
  if (priceText?.trim()) lines.push(`*Price:* ${priceText.trim()}`);
  if (productUrl?.trim()) lines.push(`*Link:* ${productUrl.trim()}`);

  return lines.join('\n');
}

export function buildFormInquiryWhatsAppMessage({
  name,
  phone,
  email,
  productLabel,
  message,
}: FormInquiryWhatsAppMessageParams): string {
  const lines = [
    '*New Website Inquiry — ShyamalSign*',
    '',
    `*Customer Name:* ${name.trim()}`,
    `*Phone:* ${phone.trim()}`,
  ];

  if (email?.trim()) lines.push(`*Email:* ${email.trim()}`);
  if (productLabel?.trim()) lines.push(`*Product / Option:* ${productLabel.trim()}`);
  if (message?.trim()) lines.push(`*Requirement:* ${message.trim()}`);

  return lines.join('\n');
}

export function buildGeneralWhatsAppMessage(): string {
  return [
    '*Inquiry — ShyamalSign*',
    '',
    'Hello Shyamal Enterprise! I would like product details and pricing.',
  ].join('\n');
}
