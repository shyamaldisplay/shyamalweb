export interface GstLineInput {
  quantity: number;
  unitPrice: number; // paise, GST inclusive
  gstRate?: number;  // optional line override; defaults to global gstRate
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
  gstRate?: number;
  discount?: number;
  customerStateCode?: string | null;
  businessStateCode: string;
}): GstInvoiceCalculation {
  const { items, gstRate = 18, discount = 0, customerStateCode, businessStateCode } = params;

  if (!Number.isInteger(gstRate) || gstRate < 0 || gstRate > 28) {
    throw new Error('Global gstRate must be an integer between 0 and 28');
  }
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
    const lineRate = item.gstRate ?? gstRate;
    if (!Number.isInteger(lineRate) || lineRate < 0 || lineRate > 100) {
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
    const effectiveRate = item.gstRate ?? gstRate;
    const taxableValue = Math.round((lineTotal * 100) / (100 + effectiveRate));
    const tax = lineTotal - taxableValue;

    const cgst = isInterState ? 0 : Math.floor(tax / 2);
    const sgst = isInterState ? 0 : tax - cgst;
    const igst = isInterState ? tax : 0;

    return {
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      gstRate: effectiveRate,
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
