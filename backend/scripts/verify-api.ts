import path from 'node:path';
import zlib from 'node:zlib';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { calculateInvoiceTotals } from '../src/lib/gst';
import { getFinancialYear } from '../src/lib/invoiceNumber';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const BASE_URL = process.env.VERIFY_BASE_URL || `http://localhost:${process.env.PORT || 5000}`;
const prisma = new PrismaClient();

let passed = 0;
let failed = 0;

function report(name: string, ok: boolean, detail?: string) {
  if (ok) {
    passed += 1;
    console.log(`PASS: ${name}${detail ? ` (${detail})` : ''}`);
  } else {
    failed += 1;
    console.error(`FAIL: ${name}${detail ? ` -> ${detail}` : ''}`);
  }
}

function assert(cond: boolean, name: string, detail?: string) {
  report(name, cond, detail);
  if (!cond) {
    throw new Error(`Assertion failed: ${name}${detail ? ` (${detail})` : ''}`);
  }
}

// Valid 1x1 transparent PNG
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

function extractPdfText(buf: ArrayBuffer): string {
  const raw = Buffer.from(buf);
  const latin = raw.toString('latin1');
  const parts: string[] = [latin];
  let idx = 0;
  while (true) {
    const start = latin.indexOf('stream', idx);
    if (start === -1) break;
    let dataStart = start + 6;
    if (latin[dataStart] === '\r' && latin[dataStart + 1] === '\n') dataStart += 2;
    else if (latin[dataStart] === '\n') dataStart += 1;
    const end = latin.indexOf('endstream', dataStart);
    if (end === -1) break;
    try {
      const inflated = zlib.inflateSync(raw.subarray(dataStart, end)).toString('latin1');
      parts.push(inflated);
      const decodedHex = inflated.replace(/<([0-9a-fA-F]+)>/g, (_m, hex: string) =>
        Buffer.from(hex, 'hex').toString('latin1')
      );
      parts.push(decodedHex.replace(/>\s*-?\d+\s*</g, ''));
      // Strip kerning gaps like "] -12 [" or "> 40 <" in TJ arrays so split words re-join cleanly
      const joined = inflated.replace(/\[([^\]]+)\]\s*TJ/g, (_m, inner: string) => {
        const chunks: string[] = [];
        const re = /<([0-9a-fA-F]+)>|\(([^)]*)\)/g;
        let match: RegExpExecArray | null;
        while ((match = re.exec(inner)) !== null) {
          if (match[1]) chunks.push(Buffer.from(match[1], 'hex').toString('latin1'));
          else if (match[2]) chunks.push(match[2]);
        }
        return chunks.join('');
      });
      parts.push(joined);
    } catch {
      // ignore non-deflate streams
    }
    idx = end + 9;
  }
  return parts.join('\n');
}

async function apiFetch(
  route: string,
  options: RequestInit & { cookie?: string } = {}
): Promise<{ status: number; headers: Headers; body: any; rawText: string; buffer: ArrayBuffer }> {
  const headers = new Headers(options.headers);
  if (options.cookie) {
    headers.set('Cookie', options.cookie);
  }
  const res = await fetch(`${BASE_URL}${route}`, {
    ...options,
    headers,
  });
  const buffer = await res.arrayBuffer();
  const rawText = Buffer.from(buffer).toString('utf8');
  let body: any = null;
  try {
    body = JSON.parse(rawText);
  } catch {
    body = null;
  }
  return { status: res.status, headers: res.headers, body, rawText, buffer };
}

async function run() {
  const createdInvoiceIds: string[] = [];
  const createdProfileIds: string[] = [];
  let createdCategoryId: string | null = null;
  let createdProductId: string | null = null;
  let createdCustomerId: string | null = null;
  const fy = getFinancialYear(new Date());

  try {
    // 1. GST math unit checks
    const intra = calculateInvoiceTotals({
      items: [{ quantity: 1, unitPrice: 450000, gstRate: 18 }],
      discount: 0,
      customerStateCode: '24',
      businessStateCode: '24',
    });
    assert(
      intra.items[0].taxableValue === 381356 &&
        intra.items[0].cgst === 34322 &&
        intra.items[0].sgst === 34322 &&
        intra.items[0].igst === 0,
      'GST math: Rs 4500 @ 18% intra-state',
      `taxable=${intra.items[0].taxableValue}, cgst=${intra.items[0].cgst}, sgst=${intra.items[0].sgst}`
    );

    const inter = calculateInvoiceTotals({
      items: [{ quantity: 1, unitPrice: 450000, gstRate: 18 }],
      discount: 0,
      customerStateCode: '27',
      businessStateCode: '24',
    });
    assert(
      inter.items[0].igst === 68644 && inter.items[0].cgst === 0 && inter.items[0].sgst === 0,
      'GST math: Rs 4500 @ 18% inter-state',
      `igst=${inter.items[0].igst}`
    );

    const multi = calculateInvoiceTotals({
      items: [
        { quantity: 3, unitPrice: 12505, gstRate: 18 },
        { quantity: 2, unitPrice: 8999, gstRate: 12 },
        { quantity: 1, unitPrice: 5000, gstRate: 5 },
      ],
      discount: 1234,
      customerStateCode: '24',
      businessStateCode: '24',
    });
    const sumLines = multi.items.reduce((s, l) => s + l.lineTotal, 0);
    const allLinesBalanced = multi.items.every(
      (l) => l.taxableValue + l.cgst + l.sgst + l.igst === l.lineTotal
    );
    assert(
      sumLines === multi.grandTotal - multi.roundOff && allLinesBalanced,
      'GST math: multi-line with discount & rounding invariant',
      `sumLines=${sumLines}, grandTotal=${multi.grandTotal}, roundOff=${multi.roundOff}`
    );

    // 2. Public endpoints empty + Cache-Control: no-store + no billing secrets
    const pubEmpty = await apiFetch('/api/public/products');
    assert(
      pubEmpty.status === 200 &&
        Array.isArray(pubEmpty.body?.data) &&
        pubEmpty.body.data.length === 0 &&
        pubEmpty.headers.get('cache-control') === 'no-store',
      'Public GET /api/public/products empty on fresh DB with Cache-Control: no-store'
    );

    const pubSettingsInitial = await apiFetch('/api/public/settings');
    assert(
      pubSettingsInitial.status === 200 &&
        Array.isArray(pubSettingsInitial.body?.data?.gstins) &&
        pubSettingsInitial.body.data.gstins.length === 0 &&
        !('bankName' in (pubSettingsInitial.body?.data ?? {})) &&
        !('upiId' in (pubSettingsInitial.body?.data ?? {})),
      'Public GET /api/public/settings exposes website info only (no bank/billing secrets)'
    );

    // 3. Auth protection + login
    const unauth = await apiFetch('/api/admin/dashboard');
    assert(unauth.status === 401, 'Admin route without cookie returns 401');

    const loginRes = await apiFetch('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
      }),
    });
    const setCookie = loginRes.headers.get('set-cookie') || '';
    const tokenMatch = setCookie.match(/token=[^;]+/);
    const cookie = tokenMatch ? tokenMatch[0] : '';
    assert(loginRes.status === 200 && Boolean(cookie), 'Admin login returns 200 & sets token cookie');

    const meRes = await apiFetch('/api/admin/auth/me', { cookie });
    assert(
      meRes.status === 200 &&
        meRes.body?.data?.email === process.env.ADMIN_EMAIL &&
        !('passwordHash' in (meRes.body?.data ?? {})),
      'GET /api/admin/auth/me returns admin without passwordHash'
    );

    const adminSettingsInit = await apiFetch('/api/admin/settings', { cookie });
    assert(
      adminSettingsInit.status === 200 && adminSettingsInit.body?.data?.gstRate === 18,
      'Admin GET /api/admin/settings defaults gstRate to 18'
    );

    // 4a. Cloudinary upload + delete
    const form = new FormData();
    form.append('file', new Blob([TINY_PNG], { type: 'image/png' }), 'test-pixel.png');
    form.append('folder', 'products');
    const uploadRes = await apiFetch('/api/admin/upload', { method: 'POST', cookie, body: form });
    const uploadedPublicId = uploadRes.body?.data?.[0]?.publicId as string | undefined;
    assert(
      uploadRes.status === 201 && Boolean(uploadedPublicId),
      'POST /api/admin/upload uploads tiny PNG to Cloudinary',
      uploadedPublicId
    );
    const delUploadRes = await apiFetch('/api/admin/upload', {
      method: 'DELETE',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publicId: uploadedPublicId }),
    });
    assert(delUploadRes.status === 200 && delUploadRes.body?.data?.deleted === true, 'DELETE /api/admin/upload cleans up image');

    // 4b. Multi-GSTIN BusinessProfile validation checks (expect 400)
    const badGstin = await apiFetch('/api/admin/business-profiles', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Bad GSTIN',
        legalName: 'Shyamal Enterprise',
        gstin: 'INVALID123',
        addressLine1: 'Ring Road',
        city: 'Surat',
        stateCode: '24',
        pincode: '395002',
        invoicePrefix: 'BD',
      }),
    });
    assert(badGstin.status === 400, 'Profile validation rejects invalid GSTIN format (400)');

    const badStateMatch = await apiFetch('/api/admin/business-profiles', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'State Mismatch',
        legalName: 'Shyamal Enterprise',
        gstin: '27AABCM2222B1Z5',
        addressLine1: 'Ring Road',
        city: 'Surat',
        stateCode: '24',
        pincode: '395002',
        invoicePrefix: 'BD',
      }),
    });
    assert(badStateMatch.status === 400, 'Profile validation rejects GSTIN prefix != stateCode (400)');

    const badPanMatch = await apiFetch('/api/admin/business-profiles', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'PAN Mismatch',
        legalName: 'Shyamal Enterprise',
        gstin: '24AABCS1429B1Z1',
        pan: 'ZZZZZ9999Z',
        addressLine1: 'Ring Road',
        city: 'Surat',
        stateCode: '24',
        pincode: '395002',
        invoicePrefix: 'BD',
      }),
    });
    assert(badPanMatch.status === 400, 'Profile validation rejects PAN != GSTIN chars 3..12 (400)');

    const badPrefix = await apiFetch('/api/admin/business-profiles', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Bad Prefix',
        legalName: 'Shyamal Enterprise',
        gstin: '24AABCS1429B1Z1',
        addressLine1: 'Ring Road',
        city: 'Surat',
        stateCode: '24',
        pincode: '395002',
        invoicePrefix: 'A',
      }),
    });
    assert(badPrefix.status === 400, 'Profile validation rejects <2 char invoicePrefix (400)');

    // 4c. Create 3 Billing Profiles: T1 (GJ 24), T2 (MH 27), T3 (GJ 24 second)
    const p1Res = await apiFetch('/api/admin/business-profiles', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Surat Main (GJ)',
        legalName: 'Shyamal Enterprise - Gujarat',
        gstin: '24AABCS1429B1Z1',
        pan: 'AABCS1429B',
        addressLine1: '204 Ring Road',
        city: 'Surat',
        stateCode: '24',
        pincode: '395002',
        bankName: 'HDFC Bank',
        bankAccountNo: '50200012345678',
        bankIfsc: 'HDFC0001234',
        upiId: 'shyamal1@hdfcbank',
        invoicePrefix: 'T1',
      }),
    });
    const p1Id = p1Res.body?.data?.id as string;
    if (p1Id) createdProfileIds.push(p1Id);
    assert(
      p1Res.status === 201 && p1Res.body?.data?.isDefault === true,
      'First billing profile (T1, Gujarat 24) created and auto-set as default',
      p1Id
    );

    const p2Res = await apiFetch('/api/admin/business-profiles', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Mumbai Branch (MH)',
        legalName: 'Shyamal Enterprise - Maharashtra',
        gstin: '27AABCM2222B1Z5',
        pan: 'AABCM2222B',
        addressLine1: '18 Andheri East',
        city: 'Mumbai',
        stateCode: '27',
        pincode: '400069',
        bankName: 'ICICI Bank',
        bankAccountNo: '000405012345',
        bankIfsc: 'ICIC0000004',
        invoicePrefix: 'T2',
      }),
    });
    const p2Id = p2Res.body?.data?.id as string;
    if (p2Id) createdProfileIds.push(p2Id);
    assert(
      p2Res.status === 201 && p2Res.body?.data?.isDefault === false,
      'Second billing profile (T2, Maharashtra 27) created',
      p2Id
    );

    const p3Res = await apiFetch('/api/admin/business-profiles', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Surat Unit 2 (GJ)',
        legalName: 'Shyamal Signage Division',
        gstin: '24AABCS1429B2Z0',
        pan: 'AABCS1429B',
        addressLine1: 'Plot 42 GIDC Sachin',
        city: 'Surat',
        stateCode: '24',
        pincode: '394230',
        invoicePrefix: 'T3',
      }),
    });
    const p3Id = p3Res.body?.data?.id as string;
    if (p3Id) createdProfileIds.push(p3Id);
    assert(p3Res.status === 201, 'Third billing profile (T3, Gujarat 24 second registration) created', p3Id);

    const setDefRes = await apiFetch(`/api/admin/business-profiles/${p2Id}/set-default`, {
      method: 'PATCH',
      cookie,
    });
    assert(setDefRes.status === 200 && setDefRes.body?.data?.isDefault === true, 'Set T2 as default profile');

    // Restore T1 as default
    await apiFetch(`/api/admin/business-profiles/${p1Id}/set-default`, { method: 'PATCH', cookie });

    const pubSettingsWithGst = await apiFetch('/api/public/settings');
    assert(
      pubSettingsWithGst.status === 200 && pubSettingsWithGst.body?.data?.gstins?.length === 3,
      'Public settings exposes active profile GSTIN labels cleanly'
    );

    // 4d. Category + Product with 2 variants + Public visibility toggle
    const catRes = await apiFetch('/api/admin/categories', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test LED Boards', isActive: true }),
    });
    createdCategoryId = catRes.body?.data?.id;
    assert(catRes.status === 201 && Boolean(createdCategoryId), 'Create category');

    const prodRes = await apiFetch('/api/admin/products', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Acrylic Glow Sign',
        categoryId: createdCategoryId,
        hsnCode: '9405',
        gstRate: 5, // should be ignored by backend; global 18 used
        unit: 'pcs',
        isActive: true,
        variants: [
          { label: '2x3 ft', price: 450000, isActive: true },
          { label: 'Custom Size', price: null, priceNote: 'Price on request', isActive: true },
        ],
      }),
    });
    createdProductId = prodRes.body?.data?.id;
    const pricedVariantId = prodRes.body?.data?.variants?.[0]?.id as string | undefined;
    const prodSlug = prodRes.body?.data?.slug as string | undefined;
    assert(
      prodRes.status === 201 &&
        Boolean(createdProductId) &&
        Boolean(pricedVariantId) &&
        prodRes.body?.data?.gstRate === 18,
      'Create product with 2 variants ignores client gstRate and uses global 18%'
    );

    const pubVisible = await apiFetch('/api/public/products');
    const pubProdObj = pubVisible.body?.data?.find((p: any) => p.id === createdProductId);
    const pubDetailRes = prodSlug ? await apiFetch(`/api/public/products/${prodSlug}`) : null;
    assert(
      pubVisible.status === 200 &&
        Boolean(pubProdObj) &&
        pubProdObj.priceFrom === 450000 &&
        pubProdObj.hasPrice === true &&
        !('gstRate' in pubProdObj) &&
        pubDetailRes?.status === 200 &&
        !('gstRate' in (pubDetailRes?.body?.data ?? {})),
      'Public product list & detail omit per-product gstRate and reflect product immediately'
    );

    const toggleRes = await apiFetch(`/api/admin/products/${createdProductId}/toggle-active`, {
      method: 'PATCH',
      cookie,
    });
    assert(toggleRes.status === 200 && toggleRes.body?.data?.isActive === false, 'Toggle product inactive');

    const pubHidden = await apiFetch(`/api/public/products/${prodSlug}`);
    assert(pubHidden.status === 404, 'Inactive product disappears from public API');

    // 4e. Customer in Gujarat (24) -> Invoice from T1 (CGST+SGST) vs T2 (IGST) vs T3
    const custRes = await apiFetch('/api/admin/customers', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Buyer Pvt Ltd',
        phone: '9876543210',
        stateCode: '24',
        city: 'Surat',
      }),
    });
    createdCustomerId = custRes.body?.data?.id;
    assert(custRes.status === 201 && Boolean(createdCustomerId), 'Create Gujarat customer');

    // Draft & Issue on T1 (Gujarat 24 -> Gujarat 24 = CGST + SGST)
    const inv1Draft = await apiFetch('/api/admin/invoices', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessProfileId: p1Id,
        customerId: createdCustomerId,
        discount: 5000,
        items: [
          { variantId: pricedVariantId, quantity: 1, gstRate: 5 },
          { description: 'Installation Charge', quantity: 1, unitPrice: 55000, gstRate: 5, unit: 'job' },
        ],
      }),
    });
    const inv1Id = inv1Draft.body?.data?.id as string;
    if (inv1Id) createdInvoiceIds.push(inv1Id);
    assert(
      inv1Draft.status === 201 &&
        inv1Draft.body?.data?.grandTotal === 500000 &&
        inv1Draft.body?.data?.isInterState === false &&
        inv1Draft.body?.data?.cgstTotal > 0 &&
        inv1Draft.body?.data?.sgstTotal > 0 &&
        inv1Draft.body?.data?.igstTotal === 0 &&
        inv1Draft.body?.data?.items?.every((i: any) => i.gstRate === 18),
      'Invoice on Gujarat T1 for Gujarat customer uses CGST+SGST & ignores client gstRate'
    );

    const inv1Issue = await apiFetch(`/api/admin/invoices/${inv1Id}/issue`, {
      method: 'POST',
      cookie,
    });
    const expectedT1No = `T1/${fy}/0001`;
    assert(
      inv1Issue.status === 200 &&
        inv1Issue.body?.data?.invoiceNo === expectedT1No &&
        inv1Issue.body?.data?.invoiceNo.length <= 16,
      'T1 first issued invoice gets T1/<FY>/0001 (<=16 chars)',
      inv1Issue.body?.data?.invoiceNo
    );

    // Immutability check on issued invoice
    const patchIssued = await apiFetch(`/api/admin/invoices/${inv1Id}`, {
      method: 'PATCH',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: 'Should fail' }),
    });
    assert(patchIssued.status === 409, 'PATCH on issued invoice returns 409');

    // Payments PARTIAL -> PAID
    const pay1 = await apiFetch(`/api/admin/invoices/${inv1Id}/payments`, {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 200000, mode: 'UPI', reference: 'UPI123' }),
    });
    assert(pay1.status === 201 && pay1.body?.data?.invoice?.paymentStatus === 'PARTIAL', 'Partial payment -> PARTIAL');

    const pay2 = await apiFetch(`/api/admin/invoices/${inv1Id}/payments`, {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 300000, mode: 'BANK_TRANSFER', reference: 'NEFT456' }),
    });
    assert(pay2.status === 201 && pay2.body?.data?.invoice?.paymentStatus === 'PAID', 'Remaining payment -> PAID');

    // Invoice on T2 (Maharashtra 27 -> Gujarat 24 = IGST)
    const inv2Draft = await apiFetch('/api/admin/invoices', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessProfileId: p2Id,
        customerId: createdCustomerId,
        items: [{ description: 'LED Wall Module', quantity: 1, unitPrice: 118000, gstRate: 18 }],
      }),
    });
    const inv2Id = inv2Draft.body?.data?.id as string;
    if (inv2Id) createdInvoiceIds.push(inv2Id);
    assert(
      inv2Draft.status === 201 &&
        inv2Draft.body?.data?.isInterState === true &&
        inv2Draft.body?.data?.igstTotal === 18000 &&
        inv2Draft.body?.data?.cgstTotal === 0 &&
        inv2Draft.body?.data?.sgstTotal === 0,
      'Invoice on Maharashtra T2 for same Gujarat customer uses IGST'
    );

    const inv2Issue = await apiFetch(`/api/admin/invoices/${inv2Id}/issue`, { method: 'POST', cookie });
    const expectedT2No = `T2/${fy}/0001`;
    assert(
      inv2Issue.status === 200 &&
        inv2Issue.body?.data?.invoiceNo === expectedT2No &&
        inv2Issue.body?.data?.invoiceNo.length <= 16,
      'T2 independent numbering starts at T2/<FY>/0001 (<=16 chars)',
      inv2Issue.body?.data?.invoiceNo
    );

    // Invoice on T3 (Gujarat 24 second registration)
    const inv3Draft = await apiFetch('/api/admin/invoices', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessProfileId: p3Id,
        customerId: createdCustomerId,
        items: [{ description: 'Printing Roll', quantity: 1, unitPrice: 236000, gstRate: 18 }],
      }),
    });
    const inv3Id = inv3Draft.body?.data?.id as string;
    if (inv3Id) createdInvoiceIds.push(inv3Id);
    const inv3Issue = await apiFetch(`/api/admin/invoices/${inv3Id}/issue`, { method: 'POST', cookie });
    const expectedT3No = `T3/${fy}/0001`;
    assert(
      inv3Issue.status === 200 &&
        inv3Issue.body?.data?.invoiceNo === expectedT3No &&
        inv3Issue.body?.data?.invoiceNo.length <= 16,
      'T3 independent numbering starts at T3/<FY>/0001 (<=16 chars)',
      inv3Issue.body?.data?.invoiceNo
    );

    // 4f. PDF verification for each profile (check %PDF and GSTIN content)
    const [pdf1, pdf2, pdf3] = await Promise.all([
      apiFetch(`/api/admin/invoices/${inv1Id}/pdf`, { cookie }),
      apiFetch(`/api/admin/invoices/${inv2Id}/pdf`, { cookie }),
      apiFetch(`/api/admin/invoices/${inv3Id}/pdf`, { cookie }),
    ]);
    const pdf1Text = extractPdfText(pdf1.buffer);
    const pdf2Text = extractPdfText(pdf2.buffer);
    const pdf3Text = extractPdfText(pdf3.buffer);
    assert(
      pdf1.status === 200 &&
        Buffer.from(pdf1.buffer).subarray(0, 4).toString('ascii') === '%PDF' &&
        pdf1Text.includes('24AABCS1429B1Z1') &&
        pdf2.status === 200 &&
        Buffer.from(pdf2.buffer).subarray(0, 4).toString('ascii') === '%PDF' &&
        pdf2Text.includes('27AABCM2222B1Z5') &&
        pdf3.status === 200 &&
        Buffer.from(pdf3.buffer).subarray(0, 4).toString('ascii') === '%PDF' &&
        pdf3Text.includes('24AABCS1429B2Z0'),
      'PDFs for T1, T2, T3 start with %PDF and render their respective GSTINs'
    );

    // 4g. Seller snapshot immutability + Profile deletion 409 + Inactive profile issue block
    const editT1 = await apiFetch(`/api/admin/business-profiles/${p1Id}`, {
      method: 'PATCH',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ legalName: 'Shyamal Enterprise - Renamed' }),
    });
    assert(editT1.status === 200, 'Edited T1 legalName');

    const inv1AfterEdit = await apiFetch(`/api/admin/invoices/${inv1Id}`, { cookie });
    assert(
      inv1AfterEdit.body?.data?.sellerLegalName === 'Shyamal Enterprise - Gujarat',
      'Issued T1 invoice preserves original sellerLegalName snapshot'
    );

    const delProfileWithInv = await apiFetch(`/api/admin/business-profiles/${p1Id}`, {
      method: 'DELETE',
      cookie,
    });
    assert(delProfileWithInv.status === 409, 'DELETE profile with invoices returns 409');

    // Make T2 default, deactivate T1, ensure issuing a draft on inactive T1 fails with 409
    const draftForInactive = await apiFetch('/api/admin/invoices', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessProfileId: p1Id,
        customerId: createdCustomerId,
        items: [{ description: 'Draft Before Deactivate', quantity: 1, unitPrice: 10000, gstRate: 18 }],
      }),
    });
    const inactiveDraftId = draftForInactive.body?.data?.id as string;
    if (inactiveDraftId) createdInvoiceIds.push(inactiveDraftId);

    await apiFetch(`/api/admin/business-profiles/${p2Id}/set-default`, { method: 'PATCH', cookie });
    const deactivateT1 = await apiFetch(`/api/admin/business-profiles/${p1Id}/toggle-active`, {
      method: 'PATCH',
      cookie,
    });
    assert(deactivateT1.status === 200 && deactivateT1.body?.data?.isActive === false, 'Deactivated T1');

    const issueOnInactive = await apiFetch(`/api/admin/invoices/${inactiveDraftId}/issue`, {
      method: 'POST',
      cookie,
    });
    assert(issueOnInactive.status === 409, 'Issuing invoice with inactive profile returns 409');

    // 4h. Reports: single-profile filter vs combined + profileBreakup + CSV seller GSTIN
    const gstT1Only = await apiFetch(`/api/admin/reports/gst?businessProfileId=${p1Id}`, { cookie });
    assert(
      gstT1Only.status === 200 &&
        gstT1Only.body?.data?.summary?.invoiceCount === 1 &&
        gstT1Only.body?.data?.summary?.grandTotal === 500000,
      'GST report filtered to T1 excludes T2 & T3'
    );

    const gstCombined = await apiFetch('/api/admin/reports/gst', { cookie });
    assert(
      gstCombined.status === 200 &&
        gstCombined.body?.data?.summary?.invoiceCount === 3 &&
        gstCombined.body?.data?.summary?.grandTotal === 500000 + 118000 + 236000 &&
        Array.isArray(gstCombined.body?.data?.profileBreakup) &&
        gstCombined.body.data.profileBreakup.length === 3,
      'Combined GST report returns per-GSTIN breakup array (3 profiles)'
    );

    const csvRes = await apiFetch('/api/admin/reports/invoices.csv', { cookie });
    assert(
      csvRes.status === 200 &&
        csvRes.rawText.includes('Seller GSTIN') &&
        csvRes.rawText.includes('24AABCS1429B1Z1') &&
        csvRes.rawText.includes('27AABCM2222B1Z5'),
      'CSV export includes Seller GSTIN column and issued rows'
    );

    // 5. Concurrency: issue 5 drafts in parallel on T3 (which already has T3/<FY>/0001)
    const draftPromises = Array.from({ length: 5 }, (_, idx) =>
      apiFetch('/api/admin/invoices', {
        method: 'POST',
        cookie,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessProfileId: p3Id,
          customerName: `Concurrent Customer ${idx + 1}`,
          customerStateCode: '24',
          items: [{ description: `Test Banner ${idx + 1}`, quantity: 1, unitPrice: 100000, gstRate: 18 }],
        }),
      })
    );
    const createdDrafts = await Promise.all(draftPromises);
    const draftIds = createdDrafts.map((r) => r.body?.data?.id as string);
    createdInvoiceIds.push(...draftIds.filter(Boolean));
    assert(
      createdDrafts.every((r) => r.status === 201 && Boolean(r.body?.data?.id)),
      'Created 5 draft invoices on T3 for concurrency test'
    );

    const parallelIssues = await Promise.all(
      draftIds.map((id) =>
        apiFetch(`/api/admin/invoices/${id}/issue`, {
          method: 'POST',
          cookie,
        })
      )
    );
    const issuedNos = parallelIssues.map((r) => r.body?.data?.invoiceNo as string);
    const uniqueNos = new Set(issuedNos);
    const expectedSet = new Set([
      `T3/${fy}/0002`,
      `T3/${fy}/0003`,
      `T3/${fy}/0004`,
      `T3/${fy}/0005`,
      `T3/${fy}/0006`,
    ]);
    const allMatch =
      parallelIssues.every((r) => r.status === 200 && r.body?.data?.invoiceNo.length <= 16) &&
      uniqueNos.size === 5 &&
      [...expectedSet].every((n) => uniqueNos.has(n));

    assert(allMatch, 'Parallel issue of 5 drafts on T3 yields 5 unique sequential numbers (<=16 chars)', issuedNos.join(', '));

    // 6. Global GST rate transition (18% -> 12% -> restore 18%)
    const preChangeDraft = await apiFetch('/api/admin/invoices', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessProfileId: p2Id,
        customerId: createdCustomerId,
        items: [{ description: 'Pre-rate-change Draft', quantity: 1, unitPrice: 112000 }],
      }),
    });
    const preChangeDraftId = preChangeDraft.body?.data?.id as string;
    if (preChangeDraftId) createdInvoiceIds.push(preChangeDraftId);
    assert(
      preChangeDraft.status === 201 && preChangeDraft.body?.data?.items?.[0]?.gstRate === 18,
      'Draft created before settings change uses current global rate 18%'
    );

    const invalidGstRes = await apiFetch('/api/admin/settings', {
      method: 'PUT',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gstRate: 29 }),
    });
    assert(invalidGstRes.status === 400, 'PUT /api/admin/settings rejects gstRate > 28 with 400');

    const updateGst12 = await apiFetch('/api/admin/settings', {
      method: 'PUT',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gstRate: 12 }),
    });
    assert(
      updateGst12.status === 200 && updateGst12.body?.data?.gstRate === 12,
      'Updated global GST rate to 12%'
    );

    const newDraft12 = await apiFetch('/api/admin/invoices', {
      method: 'POST',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessProfileId: p2Id,
        customerId: createdCustomerId,
        items: [{ description: 'New 12% Draft', quantity: 1, unitPrice: 112000, gstRate: 18 }],
      }),
    });
    const newDraft12Id = newDraft12.body?.data?.id as string;
    if (newDraft12Id) createdInvoiceIds.push(newDraft12Id);
    assert(
      newDraft12.status === 201 &&
        newDraft12.body?.data?.items?.[0]?.gstRate === 12 &&
        newDraft12.body?.data?.taxableTotal === 100000 &&
        newDraft12.body?.data?.igstTotal === 12000,
      'New draft after settings change uses 12% and ignores client gstRate'
    );

    const issuePreChange = await apiFetch(`/api/admin/invoices/${preChangeDraftId}/issue`, {
      method: 'POST',
      cookie,
    });
    assert(
      issuePreChange.status === 200 &&
        issuePreChange.body?.data?.items?.[0]?.gstRate === 12 &&
        issuePreChange.body?.data?.taxableTotal === 100000 &&
        issuePreChange.body?.data?.igstTotal === 12000,
      'Issuing pre-existing draft recalculates using updated global 12% rate'
    );

    const inv1Still18 = await apiFetch(`/api/admin/invoices/${inv1Id}`, { cookie });
    assert(
      inv1Still18.status === 200 &&
        inv1Still18.body?.data?.items?.every((i: any) => i.gstRate === 18) &&
        inv1Still18.body?.data?.grandTotal === 500000,
      'Already-issued invoice inv1 stays unchanged at 18%'
    );

    const gstMixedReport = await apiFetch('/api/admin/reports/gst', { cookie });
    const breakupRates = new Set(
      (gstMixedReport.body?.data?.rateBreakup ?? []).map((r: any) => r.gstRate)
    );
    assert(
      gstMixedReport.status === 200 && breakupRates.has(12) && breakupRates.has(18),
      'GST report groups snapshotted rates accurately (both 12% and 18%)'
    );

    const restoreGst18 = await apiFetch('/api/admin/settings', {
      method: 'PUT',
      cookie,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gstRate: 18 }),
    });
    assert(
      restoreGst18.status === 200 && restoreGst18.body?.data?.gstRate === 18,
      'Restored global GST rate to 18%'
    );
  } finally {
    await prisma.businessSettings.updateMany({ where: { id: 1 }, data: { gstRate: 18 } });
    // Cleanup all test data (including issued test invoices via test-only cleanup)
    if (createdInvoiceIds.length > 0) {
      await prisma.invoice.deleteMany({ where: { id: { in: createdInvoiceIds } } });
    }
    if (createdProfileIds.length > 0) {
      await prisma.invoiceCounter.deleteMany({
        where: { businessProfileId: { in: createdProfileIds } },
      });
      await prisma.businessProfile.deleteMany({ where: { id: { in: createdProfileIds } } });
    }
    if (createdCustomerId) {
      await prisma.customer.deleteMany({ where: { id: createdCustomerId } });
    }
    if (createdProductId) {
      await prisma.product.deleteMany({ where: { id: createdProductId } });
    }
    if (createdCategoryId) {
      await prisma.category.deleteMany({ where: { id: createdCategoryId } });
    }
    await prisma.$disconnect();
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('Verification aborted:', err);
  process.exit(1);
});
