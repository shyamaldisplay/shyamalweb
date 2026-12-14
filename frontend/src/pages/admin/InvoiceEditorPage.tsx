import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { AlertTriangle, ArrowLeft, CheckCircle2, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useUnsavedWarning } from '../../hooks/useUnsavedWarning';
import {
  apiGet,
  apiGetEnvelope,
  apiPatch,
  apiPost,
  apiPostEnvelope,
  extractApiError,
} from '../../lib/api';
import { calculateInvoiceTotals } from '../../lib/gst';
import { formatINR } from '../../lib/money';
import { queryKeys } from '../../lib/queryKeys';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { MoneyInput } from '../../components/ui/MoneyInput';
import type {
  BusinessProfile,
  BusinessSettings,
  Customer,
  IndianState,
  Invoice,
  Product,
} from '../../types';

interface LineDraft {
  mode: 'variant' | 'custom';
  variantId: string;
  description: string;
  hsnCode: string;
  unit: string;
  quantity: number;
  unitPrice: number;
}

export function InvoiceEditorPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [businessProfileId, setBusinessProfileId] = useState('');
  const [customerMode, setCustomerMode] = useState<'existing' | 'inline'>('existing');
  const [customerId, setCustomerId] = useState(() => searchParams.get('customerId') || '');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerStateCode, setCustomerStateCode] = useState('24');
  const [saveCustomer, setSaveCustomer] = useState(false);

  const [invoiceDate, setInvoiceDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [dueDate, setDueDate] = useState('');
  const [discount, setDiscount] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('');
  const [items, setItems] = useState<LineDraft[]>([
    {
      mode: 'custom',
      variantId: '',
      description: '',
      hsnCode: '',
      unit: 'pcs',
      quantity: 1,
      unitPrice: 0,
    },
  ]);

  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [issueConfirmOpen, setIssueConfirmOpen] = useState(false);
  const [variantSearch, setVariantSearch] = useState('');

  useUnsavedWarning(isDirty);

  const profilesQuery = useQuery({
    queryKey: queryKeys.admin.businessProfiles(true),
    queryFn: () => apiGet<BusinessProfile[]>('/admin/business-profiles', { active: 'true' }),
  });

  const activeProfiles = useMemo(() => profilesQuery.data ?? [], [profilesQuery.data]);
  const defaultProfile = useMemo(
    () => activeProfiles.find((p) => p.isDefault) ?? activeProfiles[0] ?? null,
    [activeProfiles]
  );

  const selectedProfile = useMemo(
    () => activeProfiles.find((p) => p.id === businessProfileId) ?? defaultProfile,
    [activeProfiles, businessProfileId, defaultProfile]
  );

  const statesQuery = useQuery({
    queryKey: queryKeys.admin.states,
    queryFn: () => apiGet<IndianState[]>('/admin/meta/states'),
    staleTime: Infinity,
  });

  const customersQuery = useQuery({
    queryKey: queryKeys.admin.customers({ limit: 100 }),
    queryFn: () => apiGetEnvelope<Customer[]>('/admin/customers', { limit: 100 }),
  });

  const productsQuery = useQuery({
    queryKey: queryKeys.admin.products({ limit: 100 }),
    queryFn: () => apiGetEnvelope<Product[]>('/admin/products', { limit: 100 }),
  });

  const invoiceQuery = useQuery({
    queryKey: queryKeys.admin.invoice(id || ''),
    queryFn: () => apiGet<Invoice>(`/admin/invoices/${id}`),
    enabled: isEdit,
  });

  const settingsQuery = useQuery({
    queryKey: queryKeys.admin.settings,
    queryFn: () => apiGet<BusinessSettings | null>('/admin/settings'),
  });
  const globalGstRate = settingsQuery.data?.gstRate ?? 18;

  useEffect(() => {
    if (!isEdit && defaultProfile && !businessProfileId) {
      setBusinessProfileId(defaultProfile.id);
      if (defaultProfile.invoiceTerms && !terms) {
        setTerms(defaultProfile.invoiceTerms);
      }
    }
  }, [isEdit, defaultProfile, businessProfileId, terms]);

  useEffect(() => {
    const inv = invoiceQuery.data;
    if (!inv) return;
    if (inv.status !== 'DRAFT') {
      toast.error('Only DRAFT invoices can be edited');
      navigate(`/admin/invoices/${inv.id}`, { replace: true });
      return;
    }

    if (inv.businessProfileId) {
      setBusinessProfileId(inv.businessProfileId);
    }

    if (inv.customerId) {
      setCustomerMode('existing');
      setCustomerId(inv.customerId);
    } else {
      setCustomerMode('inline');
    }
    setCustomerName(inv.customerName);
    setCustomerPhone(inv.customerPhone ?? '');
    setCustomerGstin(inv.customerGstin ?? '');
    setCustomerAddress(inv.customerAddress ?? '');
    setCustomerStateCode(inv.customerStateCode ?? inv.placeOfSupplyCode ?? '24');
    setInvoiceDate(format(new Date(inv.invoiceDate), 'yyyy-MM-dd'));
    setDueDate(inv.dueDate ? format(new Date(inv.dueDate), 'yyyy-MM-dd') : '');
    setDiscount(inv.discount);
    setNotes(inv.notes ?? '');
    setTerms(inv.terms ?? '');
    setItems(
      (inv.items ?? []).map((it) => ({
        mode: it.variantId ? 'variant' : 'custom',
        variantId: it.variantId ?? '',
        description: it.description,
        hsnCode: it.hsnCode ?? '',
        unit: it.unit,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
      }))
    );
    setIsDirty(false);
  }, [invoiceQuery.data, navigate]);

  const customers = customersQuery.data?.data ?? [];
  const selectedCustomer = customers.find((c) => c.id === customerId) ?? null;

  const variantOptions = useMemo(() => {
    const list: Array<{
      id: string;
      label: string;
      productName: string;
      hsnCode: string;
      unit: string;
      price: number | null;
    }> = [];
    for (const p of productsQuery.data?.data ?? []) {
      for (const v of p.variants) {
        const parts = [p.name];
        if (v.size?.trim()) parts.push(v.size.trim());
        if (v.colour?.trim()) parts.push(v.colour.trim());
        if (!v.size?.trim() && !v.colour?.trim() && v.label) parts.push(v.label);
        const displayLabel = parts.join(', ');

        const searchStr = `${p.name} ${v.size || ''} ${v.colour || ''} ${v.label} ${v.sku || ''}`.toLowerCase();
        if (variantSearch.trim() && !searchStr.includes(variantSearch.trim().toLowerCase())) {
          continue;
        }
        list.push({
          id: v.id,
          label: displayLabel,
          productName: p.name,
          hsnCode: p.hsnCode ?? '',
          unit: p.unit,
          price: v.price,
        });
      }
    }
    return list;
  }, [productsQuery.data, variantSearch]);

  const businessStateCode = selectedProfile?.stateCode || '24';

  const effectiveCustomerStateCode =
    customerMode === 'existing'
      ? selectedCustomer?.stateCode || businessStateCode
      : customerStateCode || businessStateCode;

  const liveCalc = useMemo(() => {
    if (items.length === 0) return null;
    try {
      return calculateInvoiceTotals({
        items: items.map((it) => ({
          quantity: Math.max(1, Math.floor(it.quantity || 1)),
          unitPrice: Math.max(0, Math.floor(it.unitPrice || 0)),
        })),
        gstRate: globalGstRate,
        discount: Math.max(0, Math.floor(discount || 0)),
        customerStateCode: effectiveCustomerStateCode,
        businessStateCode,
      });
    } catch {
      return null;
    }
  }, [items, globalGstRate, discount, effectiveCustomerStateCode, businessStateCode]);

  const selectVariantForLine = (idx: number, variantId: string) => {
    const opt = variantOptions.find((v) => v.id === variantId);
    const copy = [...items];
    if (!opt) {
      copy[idx] = { ...copy[idx], variantId: '' };
    } else {
      copy[idx] = {
        ...copy[idx],
        mode: 'variant',
        variantId: opt.id,
        description: opt.label,
        hsnCode: opt.hsnCode,
        unit: opt.unit,
        unitPrice: opt.price ?? 0,
      };
      if (opt.price === null) {
        toast.info(`"${opt.label}" is Price on Request — enter unit price manually.`);
      }
    }
    setItems(copy);
    setIsDirty(true);
  };

  const buildPayload = () => {
    if (!selectedProfile?.id) {
      throw new Error('Select a billing profile first (add one under Settings > Billing Profiles)');
    }
    if (customerMode === 'existing' && !customerId) {
      throw new Error('Please select a customer or switch to inline customer entry');
    }
    if (customerMode === 'inline' && !customerName.trim()) {
      throw new Error('Customer name is required');
    }
    if (items.length === 0) {
      throw new Error('Add at least one invoice line item');
    }
    for (let i = 0; i < items.length; i += 1) {
      const it = items[i];
      if (it.mode === 'variant' && !it.variantId) {
        throw new Error(`Line #${i + 1}: select a product variant or switch to Custom Line`);
      }
      if (!it.description.trim()) {
        throw new Error(`Line #${i + 1}: description is required`);
      }
      if (it.quantity < 1) {
        throw new Error(`Line #${i + 1}: quantity must be at least 1`);
      }
    }

    return {
      businessProfileId: selectedProfile.id,
      ...(customerMode === 'existing'
        ? { customerId }
        : {
            customerName: customerName.trim(),
            customerPhone: customerPhone.trim() || null,
            customerGstin: customerGstin.trim().toUpperCase() || null,
            customerAddress: customerAddress.trim() || null,
            customerStateCode: customerStateCode || null,
            saveCustomer,
          }),
      invoiceDate,
      dueDate: dueDate || null,
      discount,
      notes: notes.trim() || null,
      terms: terms.trim() || null,
      items: items.map((it) =>
        it.mode === 'variant'
          ? {
              variantId: it.variantId,
              description: it.description.trim(),
              hsnCode: it.hsnCode.trim() || null,
              unit: it.unit.trim() || 'pcs',
              quantity: it.quantity,
              unitPrice: it.unitPrice,
            }
          : {
              description: it.description.trim(),
              hsnCode: it.hsnCode.trim() || null,
              unit: it.unit.trim() || 'pcs',
              quantity: it.quantity,
              unitPrice: it.unitPrice,
            }
      ),
    };
  };

  const saveDraft = async (andIssue = false) => {
    let payload: ReturnType<typeof buildPayload>;
    try {
      payload = buildPayload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Check form inputs');
      return;
    }

    setSaving(true);
    try {
      const saved = isEdit && id
        ? await apiPatch<Invoice>(`/admin/invoices/${id}`, payload)
        : await apiPost<Invoice>('/admin/invoices', payload);

      let targetId = saved.id;
      if (andIssue) {
        const issueRes = await apiPostEnvelope<Invoice>(`/admin/invoices/${saved.id}/issue`);
        targetId = issueRes.data.id;
        toast.success(`Issued invoice ${issueRes.data.invoiceNo}`);
        if (issueRes.warnings && issueRes.warnings.length > 0) {
          toast.warning(issueRes.warnings.join(' · '));
        }
      } else {
        toast.success(isEdit ? 'Draft updated' : 'Draft saved');
      }

      setIsDirty(false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.invoices() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.invoice(targetId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
      if (saveCustomer) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.admin.customers() });
      }
      navigate(`/admin/invoices/${targetId}`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save invoice').message);
    } finally {
      setSaving(false);
      setIssueConfirmOpen(false);
    }
  };

  if (isEdit && invoiceQuery.isLoading) {
    return <div className="h-96 animate-pulse rounded-[10px] bg-white" />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/invoices"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Invoices
        </Link>
        <h2 className="text-base font-bold text-[#0F172A]">
          {isEdit ? 'Edit Draft Invoice' : 'New Draft Invoice'}
        </h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {/* Billing From Profile Block */}
          <section className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Billing From (GSTIN Profile) <span className="text-[#DC2626]">*</span>
              </h3>
              {selectedProfile && (
                <span className="text-xs text-[#64748B]">
                  {selectedProfile.state} ({selectedProfile.stateCode}) · Prefix:{' '}
                  <strong className="font-mono text-[#0F172A]">{selectedProfile.invoicePrefix}</strong>
                </span>
              )}
            </div>

            {profilesQuery.isLoading ? (
              <div className="h-[38px] animate-pulse rounded-[8px] bg-slate-100" />
            ) : activeProfiles.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <span className="inline-flex items-center gap-2 font-medium">
                  <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                  No active billing profile found. Add one before saving or issuing invoices.
                </span>
                <Link
                  to="/admin/settings?tab=profiles"
                  className="font-semibold text-[#2563EB] hover:underline"
                >
                  Add Billing Profile →
                </Link>
              </div>
            ) : (
              <select
                aria-label="Billing from profile"
                value={selectedProfile?.id || ''}
                onChange={(e) => {
                  const nextId = e.target.value;
                  const nextProf = activeProfiles.find((p) => p.id === nextId);
                  const prevTerms = selectedProfile?.invoiceTerms ?? '';
                  setBusinessProfileId(nextId);
                  if (nextProf && (!terms || terms === prevTerms)) {
                    setTerms(nextProf.invoiceTerms ?? '');
                  }
                  setIsDirty(true);
                }}
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
              >
                {activeProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.gstin} ({p.state}){p.isDefault ? ' [Default]' : ''}
                  </option>
                ))}
              </select>
            )}
          </section>

          {/* Customer Block */}
          <section className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#0F172A]">Customer Details</h3>
              <div className="flex rounded-[8px] border border-[#E2E8F0] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setCustomerMode('existing')}
                  className={`rounded-[6px] px-3 py-1 font-medium ${
                    customerMode === 'existing' ? 'bg-[#EFF6FF] text-[#2563EB]' : 'text-[#64748B]'
                  }`}
                >
                  Existing Customer
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerMode('inline')}
                  className={`rounded-[6px] px-3 py-1 font-medium ${
                    customerMode === 'inline' ? 'bg-[#EFF6FF] text-[#2563EB]' : 'text-[#64748B]'
                  }`}
                >
                  New / Walk-in
                </button>
              </div>
            </div>

            {customerMode === 'existing' ? (
              <div className="space-y-2">
                <select
                  aria-label="Select existing customer"
                  value={customerId}
                  onChange={(e) => {
                    setCustomerId(e.target.value);
                    setIsDirty(true);
                  }}
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm"
                >
                  <option value="">Choose a customer...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.phone ? `(${c.phone})` : ''} {c.gstin ? `— ${c.gstin}` : ''}
                    </option>
                  ))}
                </select>
                {selectedCustomer && (
                  <p className="text-xs text-[#64748B]">
                    State: {selectedCustomer.state || 'Default'} ({effectiveCustomerStateCode})
                    {selectedCustomer.gstin ? ` · GSTIN: ${selectedCustomer.gstin}` : ''}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      setIsDirty(true);
                    }}
                    placeholder="Customer / Business Name *"
                    className="h-[38px] rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      setIsDirty(true);
                    }}
                    placeholder="Phone (optional)"
                    className="h-[38px] rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={customerGstin}
                    onChange={(e) => {
                      setCustomerGstin(e.target.value);
                      setIsDirty(true);
                    }}
                    placeholder="GSTIN (optional)"
                    className="h-[38px] rounded-[8px] border border-[#CBD5E1] px-3 font-mono text-sm uppercase"
                  />
                  <select
                    aria-label="Customer state"
                    value={customerStateCode}
                    onChange={(e) => {
                      setCustomerStateCode(e.target.value);
                      setIsDirty(true);
                    }}
                    className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm"
                  >
                    {(statesQuery.data ?? []).map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={customerAddress}
                  onChange={(e) => {
                    setCustomerAddress(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Billing Address (optional)"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                />
                <label className="flex items-center gap-2 text-xs text-[#0F172A]">
                  <input
                    type="checkbox"
                    checked={saveCustomer}
                    onChange={(e) => setSaveCustomer(e.target.checked)}
                  />
                  Save as a customer record
                </label>
              </div>
            )}

            <div className="grid gap-3 border-t border-[#F1F5F9] pt-4 sm:grid-cols-2">
              <div>
                <label htmlFor="inv-date" className="block text-xs font-medium text-[#64748B]">
                  Invoice Date
                </label>
                <input
                  id="inv-date"
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => {
                    setInvoiceDate(e.target.value);
                    setIsDirty(true);
                  }}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="inv-due" className="block text-xs font-medium text-[#64748B]">
                  Due Date (Optional)
                </label>
                <input
                  id="inv-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => {
                    setDueDate(e.target.value);
                    setIsDirty(true);
                  }}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Line Items */}
          <section className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#0F172A]">Line Items (GST Inclusive)</h3>
                <p className="text-xs text-[#64748B]">
                  Pick a product variant or add a custom service/charge line.
                </p>
              </div>
              <input
                type="search"
                value={variantSearch}
                onChange={(e) => setVariantSearch(e.target.value)}
                placeholder="Filter product variants..."
                className="h-8 w-52 rounded-[6px] border border-[#CBD5E1] px-2.5 text-xs"
              />
            </div>

            <div className="space-y-3">
              {items.map((item, idx) => {
                const lineCalc = liveCalc?.items[idx];
                return (
                  <div
                    key={idx}
                    className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-[#0F172A]">#{idx + 1}</span>
                        <select
                          aria-label={`Line ${idx + 1} type`}
                          value={item.mode}
                          onChange={(e) => {
                            const nextMode = e.target.value as 'variant' | 'custom';
                            const copy = [...items];
                            copy[idx] = {
                              ...copy[idx],
                              mode: nextMode,
                              variantId: nextMode === 'custom' ? '' : copy[idx].variantId,
                            };
                            setItems(copy);
                            setIsDirty(true);
                          }}
                          className="h-7 rounded-[6px] border border-[#CBD5E1] bg-white px-2 text-xs font-medium"
                        >
                          <option value="variant">Catalog Variant</option>
                          <option value="custom">Custom Line</option>
                        </select>
                      </div>

                      <button
                        type="button"
                        disabled={items.length <= 1}
                        onClick={() => {
                          setItems((prev) => prev.filter((_, i) => i !== idx));
                          setIsDirty(true);
                        }}
                        aria-label={`Remove line ${idx + 1}`}
                        className="rounded p-1 text-[#DC2626] hover:bg-red-50 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {item.mode === 'variant' && (
                      <select
                        aria-label={`Select variant for line ${idx + 1}`}
                        value={item.variantId}
                        onChange={(e) => selectVariantForLine(idx, e.target.value)}
                        className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm"
                      >
                        <option value="">Select product variant...</option>
                        {variantOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label} ({opt.price !== null ? formatINR(opt.price) : 'Price on request'})
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="grid gap-2.5 sm:grid-cols-5">
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx] = { ...copy[idx], description: e.target.value };
                          setItems(copy);
                          setIsDirty(true);
                        }}
                        placeholder="Item description *"
                        className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs sm:col-span-3"
                      />
                      <input
                        type="text"
                        value={item.hsnCode}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx] = { ...copy[idx], hsnCode: e.target.value };
                          setItems(copy);
                          setIsDirty(true);
                        }}
                        placeholder="HSN"
                        className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        value={item.unit}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx] = { ...copy[idx], unit: e.target.value };
                          setItems(copy);
                          setIsDirty(true);
                        }}
                        placeholder="Unit"
                        className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 text-xs"
                      />
                    </div>

                    <div className="grid items-center gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-[11px] text-[#64748B]">Quantity</label>
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => {
                            const copy = [...items];
                            copy[idx] = {
                              ...copy[idx],
                              quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                            };
                            setItems(copy);
                            setIsDirty(true);
                          }}
                          className="mt-1 h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#64748B]">
                          Unit Price (Incl. GST)
                        </label>
                        <div className="mt-1">
                          <MoneyInput
                            allowEmpty={false}
                            value={item.unitPrice}
                            onChange={(paise) => {
                              const copy = [...items];
                              copy[idx] = { ...copy[idx], unitPrice: paise ?? 0 };
                              setItems(copy);
                              setIsDirty(true);
                            }}
                          />
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-[11px] text-[#64748B]">Line Total (after disc.)</p>
                        <p className="mt-1 text-sm font-bold text-[#0F172A] tabular-nums">
                          {lineCalc ? formatINR(lineCalc.lineTotal) : formatINR(item.quantity * item.unitPrice)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setItems((prev) => [
                    ...prev,
                    {
                      mode: 'variant',
                      variantId: '',
                      description: '',
                      hsnCode: '',
                      unit: 'pcs',
                      quantity: 1,
                      unitPrice: 0,
                    },
                  ]);
                  setIsDirty(true);
                }}
                className="inline-flex h-9 items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add Product Line
              </button>
              <button
                type="button"
                onClick={() => {
                  setItems((prev) => [
                    ...prev,
                    {
                      mode: 'custom',
                      variantId: '',
                      description: '',
                      hsnCode: '',
                      unit: 'job',
                      quantity: 1,
                      unitPrice: 0,
                    },
                  ]);
                  setIsDirty(true);
                }}
                className="inline-flex h-9 items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add Custom Line
              </button>
            </div>
          </section>

          {/* Notes & Terms */}
          <section className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="inv-notes" className="block text-xs font-semibold text-[#0F172A]">
                Notes (Optional)
              </label>
              <textarea
                id="inv-notes"
                rows={3}
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  setIsDirty(true);
                }}
                className="mt-1.5 w-full rounded-[8px] border border-[#CBD5E1] p-2.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor="inv-terms" className="block text-xs font-semibold text-[#0F172A]">
                Terms & Conditions
              </label>
              <textarea
                id="inv-terms"
                rows={3}
                value={terms}
                onChange={(e) => {
                  setTerms(e.target.value);
                  setIsDirty(true);
                }}
                className="mt-1.5 w-full rounded-[8px] border border-[#CBD5E1] p-2.5 text-xs"
              />
            </div>
          </section>
        </div>

        {/* Live Totals Sidebar */}
        <div className="space-y-4 lg:col-span-4">
          <div className="sticky top-20 rounded-[10px] border border-[#E2E8F0] bg-white p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">Live Invoice Summary</h3>

            <div>
              <label htmlFor="inv-disc" className="block text-xs font-medium text-[#64748B]">
                Discount (GST Inclusive, Rs)
              </label>
              <div className="mt-1">
                <MoneyInput
                  id="inv-disc"
                  allowEmpty={false}
                  value={discount}
                  onChange={(paise) => {
                    setDiscount(paise ?? 0);
                    setIsDirty(true);
                  }}
                />
              </div>
            </div>

            {liveCalc ? (
              <div className="space-y-2 border-t border-[#E2E8F0] pt-3 text-xs">
                <div className="flex justify-between text-[#64748B]">
                  <span>Place of Supply</span>
                  <span className="font-semibold text-[#0F172A]">
                    State {liveCalc.placeOfSupplyCode} ({liveCalc.isInterState ? 'IGST' : 'CGST+SGST'})
                  </span>
                </div>
                <div className="flex justify-between text-[#64748B]">
                  <span>Tax Regime</span>
                  <span className="font-semibold text-[#0F172A]">GST {globalGstRate}% included</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Subtotal (Incl. GST)</span>
                  <span className="tabular-nums">{formatINR(liveCalc.subtotal)}</span>
                </div>
                {liveCalc.discount > 0 && (
                  <div className="flex justify-between text-[#DC2626]">
                    <span>Discount</span>
                    <span className="tabular-nums">- {formatINR(liveCalc.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Taxable Value</span>
                  <span className="tabular-nums">{formatINR(liveCalc.taxableTotal)}</span>
                </div>
                {liveCalc.isInterState ? (
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">IGST</span>
                    <span className="tabular-nums">{formatINR(liveCalc.igstTotal)}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">CGST</span>
                      <span className="tabular-nums">{formatINR(liveCalc.cgstTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">SGST</span>
                      <span className="tabular-nums">{formatINR(liveCalc.sgstTotal)}</span>
                    </div>
                  </>
                )}
                {liveCalc.roundOff !== 0 && (
                  <div className="flex justify-between text-[#64748B]">
                    <span>Round Off</span>
                    <span className="tabular-nums">
                      {liveCalc.roundOff > 0 ? '+' : ''}
                      {formatINR(liveCalc.roundOff)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#E2E8F0] pt-2.5 text-base font-bold text-[#0F172A]">
                  <span>Grand Total</span>
                  <span className="tabular-nums">{formatINR(liveCalc.grandTotal)}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#DC2626]">
                Check discount / line amounts (discount cannot exceed subtotal).
              </p>
            )}

            <div className="space-y-2 pt-2">
              <button
                type="button"
                disabled={saving || activeProfiles.length === 0}
                onClick={() => void saveDraft(false)}
                className="inline-flex h-[38px] w-full items-center justify-center gap-2 rounded-[8px] border border-[#CBD5E1] bg-white text-sm font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save as Draft
              </button>

              <button
                type="button"
                disabled={saving || activeProfiles.length === 0}
                onClick={() => setIssueConfirmOpen(true)}
                className="inline-flex h-[38px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                Save & Issue Invoice
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={issueConfirmOpen}
        title="Issue GST Tax Invoice?"
        description="Once issued, a sequential financial-year invoice number is assigned and the items, customer, and amounts cannot be edited. You can only record payments or cancel it."
        confirmLabel="Issue Invoice"
        isLoading={saving}
        onCancel={() => setIssueConfirmOpen(false)}
        onConfirm={() => void saveDraft(true)}
      />
    </div>
  );
}
