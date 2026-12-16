import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WHATSAPP_NUMBER,
  buildFormInquiryWhatsAppMessage,
  buildGeneralWhatsAppMessage,
  buildProductWhatsAppMessage,
  buildWhatsAppUrl,
} from './whatsapp';

describe('whatsapp helpers', () => {
  it('normalizes 10-digit Indian numbers and encodes message text', () => {
    const url = buildWhatsAppUrl(DEFAULT_WHATSAPP_NUMBER, 'Hello ShyamalSign');
    expect(url).toBe('https://wa.me/917777913160?text=Hello%20ShyamalSign');
  });

  it('falls back to DEFAULT_WHATSAPP_NUMBER when phone is empty', () => {
    expect(buildWhatsAppUrl(null)).toBe('https://wa.me/917777913160');
  });

  it('formats product inquiry WhatsApp message with size, colour, price, and URL', () => {
    const msg = buildProductWhatsAppMessage({
      productName: 'Gazebo Tent',
      size: '10x10 ft',
      colour: 'Red',
      priceText: 'Price on request',
      productUrl: 'https://shyamalweb.vercel.app/product/gazebo-tent',
    });
    expect(msg).toContain('*Product Inquiry — ShyamalSign*');
    expect(msg).toContain('*Product:* Gazebo Tent');
    expect(msg).toContain('*Size:* 10x10 ft');
    expect(msg).toContain('*Colour:* Red');
    expect(msg).toContain('*Price:* Price on request');
    expect(msg).toContain('*Link:* https://shyamalweb.vercel.app/product/gazebo-tent');
  });

  it('formats website form inquiry message cleanly omitting blank optional fields', () => {
    const msg = buildFormInquiryWhatsAppMessage({
      name: 'Rajesh Patel',
      phone: '9876543210',
      email: '',
      productLabel: 'Printed Gazebo - Full Branding, Size: 10x10 ft',
      message: 'Need 3 units in Surat',
    });
    expect(msg).toContain('*New Website Inquiry — ShyamalSign*');
    expect(msg).toContain('*Customer Name:* Rajesh Patel');
    expect(msg).toContain('*Phone:* 9876543210');
    expect(msg).not.toContain('*Email:*');
    expect(msg).toContain('*Product / Option:* Printed Gazebo - Full Branding, Size: 10x10 ft');
    expect(msg).toContain('*Requirement:* Need 3 units in Surat');
  });

  it('builds general inquiry greeting', () => {
    expect(buildGeneralWhatsAppMessage()).toContain('*Inquiry — ShyamalSign*');
  });
});
