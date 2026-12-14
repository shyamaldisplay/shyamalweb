export type InquiryStatus = 'NEW' | 'CONTACTED' | 'CLOSED';
export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'CANCELLED';
export type PaymentStatus = 'UNPAID' | 'PARTIAL' | 'PAID';
export type PaymentMode = 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CHEQUE' | 'CARD';
export type UploadFolder = 'products' | 'categories' | 'banners' | 'logo';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiEnvelope<T> {
  data: T;
  meta?: PaginationMeta;
  warnings?: string[];
}

export interface ApiErrorBody {
  error: {
    message: string;
    details?: Record<string, string[]> | unknown;
  };
}

export interface AdminUser {
  id: string;
  email: string;
  name: string | null;
}

export interface PublicSettings {
  businessName: string;
  tagline: string | null;
  aboutText: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string;
  pincode: string | null;
  workingHours: string | null;
  mapUrl: string | null;
  instagram: string | null;
  facebook: string | null;
  youtube: string | null;
  logoUrl: string | null;
  gstins?: Array<{ label: string; gstin: string }>;
}

export interface BusinessSettings extends Omit<PublicSettings, 'gstins'> {
  id: number;
  logoPublicId: string | null;
  gstRate: number;
  updatedAt: string;
}

export interface BusinessProfile {
  id: string;
  label: string;
  legalName: string;
  tradeName: string | null;
  gstin: string;
  pan: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  stateCode: string;
  pincode: string;
  phone: string | null;
  email: string | null;
  bankName: string | null;
  bankAccountNo: string | null;
  bankIfsc: string | null;
  bankBranch: string | null;
  upiId: string | null;
  logoUrl: string | null;
  logoPublicId: string | null;
  invoicePrefix: string;
  invoiceTerms: string | null;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
  _count?: { invoices: number };
  createdAt: string;
  updatedAt: string;
}

export interface Banner {
  id: string;
  title: string | null;
  subtitle: string | null;
  imageUrl: string;
  publicId: string | null;
  linkUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  imagePublicId: string | null;
  isActive: boolean;
  sortOrder: number;
  productCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  url: string;
  publicId: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  label: string;
  size: string | null;
  colour: string | null;
  sku: string | null;
  price: number | null;
  priceNote: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  categoryId: string;
  category?: Pick<Category, 'id' | 'name' | 'slug'> & { isActive?: boolean };
  images: ProductImage[];
  specs: Record<string, string | number | boolean | null> | null;
  hsnCode: string | null;
  unit: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  variants: ProductVariant[];
  priceFrom?: number | null;
  hasPrice?: boolean;
  priceAllSame?: boolean;
  hasUnpriced?: boolean;
  sizes?: string[];
  colours?: string[];
  relatedProducts?: Product[];
  createdAt: string;
  updatedAt: string;
}

export interface Inquiry {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  status: InquiryStatus;
  adminNote: string | null;
  productId: string | null;
  product?: { id: string; name: string; slug: string } | null;
  createdAt: string;
}

export interface InquiryCounts {
  NEW: number;
  CONTACTED: number;
  CLOSED: number;
  total: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  addressLine: string | null;
  city: string | null;
  state: string | null;
  stateCode: string | null;
  pincode: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerSummary {
  invoiceCount: number;
  issuedCount: number;
  totalBilled: number;
  totalPaid: number;
  outstanding: number;
}

export interface CustomerDetail extends Customer {
  invoices: Array<{
    id: string;
    invoiceNo: string | null;
    status: InvoiceStatus;
    paymentStatus: PaymentStatus;
    invoiceDate: string;
    grandTotal: number;
    amountPaid: number;
  }>;
  summary: CustomerSummary;
}

export interface IndianState {
  code: string;
  name: string;
}

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  productId: string | null;
  variantId: string | null;
  description: string;
  hsnCode: string | null;
  unit: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  lineTotal: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  sortOrder: number;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  mode: PaymentMode;
  reference: string | null;
  paidAt: string;
  note: string | null;
}

export interface Invoice {
  id: string;
  invoiceNo: string | null;
  financialYear: string | null;
  status: InvoiceStatus;
  paymentStatus: PaymentStatus;
  invoiceDate: string;
  dueDate: string | null;
  businessProfileId: string | null;
  businessProfile?: Pick<
    BusinessProfile,
    'id' | 'label' | 'legalName' | 'tradeName' | 'gstin' | 'invoicePrefix' | 'stateCode' | 'state'
  > | null;
  sellerLegalName: string | null;
  sellerTradeName: string | null;
  sellerGstin: string | null;
  sellerAddress: string | null;
  sellerStateCode: string | null;
  sellerPan: string | null;
  sellerBankDetails: {
    bankName?: string | null;
    bankAccountNo?: string | null;
    bankIfsc?: string | null;
    bankBranch?: string | null;
  } | null;
  sellerUpiId: string | null;
  sellerLogoUrl: string | null;
  customerId: string | null;
  customer?: Customer | null;
  customerName: string;
  customerPhone: string | null;
  customerGstin: string | null;
  customerAddress: string | null;
  customerStateCode: string | null;
  placeOfSupplyCode: string;
  isInterState: boolean;
  subtotal: number;
  discount: number;
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  roundOff: number;
  grandTotal: number;
  amountPaid: number;
  notes: string | null;
  terms: string | null;
  cancelReason: string | null;
  cancelledAt: string | null;
  issuedAt: string | null;
  items?: InvoiceItem[];
  payments?: Payment[];
  _count?: { items: number; payments: number };
  createdAt: string;
  updatedAt: string;
}

export interface DashboardData {
  counts: {
    products: number;
    activeProducts: number;
    categories: number;
    newInquiries: number;
    totalInquiries: number;
    customers: number;
    businessProfiles?: number;
  };
  thisMonthSales: number;
  thisFySales: number;
  outstandingAmount: number;
  lastInquiries: Inquiry[];
  lastInvoices: Invoice[];
  monthlySales: Array<{
    month: string;
    label: string;
    sales: number;
    count: number;
  }>;
}

export interface SalesReportData {
  totals: {
    count: number;
    subtotal: number;
    discount: number;
    taxableTotal: number;
    cgstTotal: number;
    sgstTotal: number;
    igstTotal: number;
    grandTotal: number;
  };
  series: Array<{
    period: string;
    count: number;
    taxableTotal: number;
    taxTotal: number;
    grandTotal: number;
  }>;
}

export interface GstReportData {
  summary: {
    invoiceCount: number;
    taxableTotal: number;
    cgstTotal: number;
    sgstTotal: number;
    igstTotal: number;
    totalTax: number;
    grandTotal: number;
  };
  rateBreakup: Array<{
    gstRate: number;
    taxableValue: number;
    cgst: number;
    sgst: number;
    igst: number;
    totalTax: number;
  }>;
  profileBreakup?: Array<{
    businessProfileId: string | null;
    label: string;
    gstin: string | null;
    invoiceCount: number;
    taxableTotal: number;
    cgstTotal: number;
    sgstTotal: number;
    igstTotal: number;
    totalTax: number;
    grandTotal: number;
  }>;
  invoices: Invoice[];
}

export interface TopProductReportItem {
  productId: string | null;
  description: string;
  quantity: number;
  revenue: number;
}

export interface OutstandingCustomerReportItem {
  customerId: string | null;
  customerName: string;
  customerPhone: string | null;
  customerGstin: string | null;
  totalBilled: number;
  totalPaid: number;
  balance: number;
  invoices: Array<{
    id: string;
    invoiceNo: string | null;
    invoiceDate: string;
    dueDate: string | null;
    grandTotal: number;
    amountPaid: number;
    balance: number;
    paymentStatus: PaymentStatus;
  }>;
}

export interface UploadedImage {
  url: string;
  publicId: string;
  width: number;
  height: number;
}
