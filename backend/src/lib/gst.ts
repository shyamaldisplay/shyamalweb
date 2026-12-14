export interface GstLineInput {
  quantity: number;
  unitPrice: number; // paise, GST inclusive
  gstRate: number;   // percentage, e.g. 18
}

export interface GstLineResult {
  quantity: number;
  unitPrice: number;
  gstRate: number;
  rawLineTotal: number;
  discountShare: number;
  lineTotal: number;    // after discount share, inclusive
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
}

export interface GstInvoiceCalculation {
  isInterState: boolean;
  placeOfSupplyCode: string;
  subtotal: number;
  discount: number;
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  roundOff: number;
  grandTotal: number;
  items: GstLineResult[];
}

export function calculateInvoiceTotals(params: {
  items: GstLineInput[];
  discount?: number;
  customerStateCode?: string | null;
  businessStateCode: string;
}): GstInvoiceCalculation {
  const { items, discount = 0, customerStateCode, businessStateCode } = params;

  if (!Number.isInteger(discount) || discount < 0) {
    throw new Error('Discount must be a non-negative integer in paise');
  }

  const placeOfSupplyCode = customerStateCode?.trim() || businessStateCode;
  const isInterState = placeOfSupplyCode !== businessStateCode;

  const rawLineTotals = items.map((item) => {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error('Item quantity must be a positive integer');
    }
    if (!Number.isInteger(item.unitPrice) || item.unitPrice < 0) {
      throw new Error('Item unitPrice must be a non-negative integer in paise');
    }
    if (!Number.isInteger(item.gstRate) || item.gstRate < 0 || item.gstRate > 100) {
      throw new Error('Item gstRate must be an integer between 0 and 100');
    }
    return item.quantity * item.unitPrice;
  });

  const subtotal = rawLineTotals.reduce((acc, val) => acc + val, 0);

  if (discount > subtotal) {
    throw new Error('Discount cannot exceed subtotal');
  }

  let allocatedDiscount = 0;
  const discountShares = rawLineTotals.map((rawTotal, index) => {
    if (discount === 0 || subtotal === 0) return 0;
    if (index === rawLineTotals.length - 1) {
      return discount - allocatedDiscount;
    }
    const share = Math.min(
      rawTotal,
      discount - allocatedDiscount,
      Math.round((rawTotal * discount) / subtotal)
    );
    allocatedDiscount += share;
    return share;
  });

  const calculatedItems: GstLineResult[] = items.map((item, index) => {
    const rawLineTotal = rawLineTotals[index];
    const discountShare = discountShares[index];
    const lineTotal = rawLineTotal - discountShare;
    const taxableValue = Math.round((lineTotal * 100) / (100 + item.gstRate));
    const tax = lineTotal - taxableValue;

    const cgst = isInterState ? 0 : Math.floor(tax / 2);
    const sgst = isInterState ? 0 : tax - cgst;
    const igst = isInterState ? tax : 0;

    return {
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      gstRate: item.gstRate,
      rawLineTotal,
      discountShare,
      lineTotal,
      taxableValue,
      cgst,
      sgst,
      igst,
    };
  });

  const exactSum = calculatedItems.reduce((acc, item) => acc + item.lineTotal, 0);
  const grandTotal = Math.round(exactSum / 100) * 100;
  const roundOff = grandTotal - exactSum;

  const taxableTotal = calculatedItems.reduce((acc, item) => acc + item.taxableValue, 0);
  const cgstTotal = calculatedItems.reduce((acc, item) => acc + item.cgst, 0);
  const sgstTotal = calculatedItems.reduce((acc, item) => acc + item.sgst, 0);
  const igstTotal = calculatedItems.reduce((acc, item) => acc + item.igst, 0);

  return {
    isInterState,
    placeOfSupplyCode,
    subtotal,
    discount,
    taxableTotal,
    cgstTotal,
    sgstTotal,
    igstTotal,
    roundOff,
    grandTotal,
    items: calculatedItems,
  };
}

export function formatPaiseToRupees(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  return `${sign}${rupees}.${String(rem).padStart(2, '0')}`;
}

export function formatINR(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  const formattedInt = rupees.toLocaleString('en-IN');
  return `${sign}Rs. ${formattedInt}.${String(rem).padStart(2, '0')}`;
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one ? `${TENS[ten]} ${ONES[one]}` : TENS[ten];
}

function numberToIndianWords(n: number): string {
  if (n === 0) return 'Zero';

  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;

  if (crore > 0) parts.push(`${numberToIndianWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rest > 0) parts.push(twoDigitsToWords(rest));

  return parts.join(' ').trim();
}

export function amountToWords(paise: number): string {
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const remPaise = abs % 100;

  if (remPaise === 0) {
    return `Rupees ${numberToIndianWords(rupees)} Only`;
  }
  return `Rupees ${numberToIndianWords(rupees)} and ${twoDigitsToWords(remPaise)} Paise Only`;
}
