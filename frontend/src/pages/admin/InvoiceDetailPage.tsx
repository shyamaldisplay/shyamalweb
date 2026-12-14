import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Copy,
  Download,
  IndianRupee,
  Pencil,
  Printer,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  api,
  apiDelete,
  apiGet,
  apiPost,
  apiPostEnvelope,
  extractApiError,
} from '../../lib/api';
import { formatDate } from '../../lib/format';
import { formatINR } from '../../lib/money';
import { queryKeys } from '../../lib/queryKeys';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { MoneyInput } from '../../components/ui/MoneyInput';
import { StatusChip } from '../../components/ui/StatusChip';
import type { Invoice, PaymentMode } from '../../types';

export function InvoiceDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [issueOpen, setIssueOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [payOpen, setPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState<number | null>(null);
  const [payMode, setPayMode] = useState<PaymentMode>('UPI');
  const [payRef, setPayRef] = useState('');
  const [payDate, setPayDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [payNote, setPayNote] = useState('');

  const invoiceQuery = useQuery({
    queryKey: queryKeys.admin.invoice(id),
    queryFn: () => apiGet<Invoice>(`/admin/invoices/${id}`),
    enabled: Boolean(id),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.invoice(id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.invoices() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
  };

  const issueMutation = useMutation({
    mutationFn: () => apiPostEnvelope<Invoice>(`/admin/invoices/${id}/issue`),
    onSuccess: (res) => {
      toast.success(`Issued invoice ${res.data.invoiceNo}`);
      if (res.warnings && res.warnings.length > 0) {
        toast.warning(res.warnings.join(' · '));
      }
      setIssueOpen(false);
      invalidateAll();
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to issue invoice').message);
      setIssueOpen(false);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (reason: string) => apiPost<Invoice>(`/admin/invoices/${id}/cancel`, { reason }),
    onSuccess: () => {
      toast.success('Invoice cancelled');
      setCancelOpen(false);
      setCancelReason('');
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiDelete(`/admin/invoices/${id}`),
    onSuccess: () => {
      toast.success('Draft deleted');
      invalidateAll();
      navigate('/admin/invoices');
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const duplicateMutation = useMutation({
    mutationFn: () => apiPost<Invoice>(`/admin/invoices/${id}/duplicate`),
    onSuccess: (copy) => {
      toast.success('Draft copy created');
      invalidateAll();
      navigate(`/admin/invoices/${copy.id}/edit`);
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const addPaymentMutation = useMutation({
    mutationFn: () =>
      apiPost(`/admin/invoices/${id}/payments`, {
        amount: payAmount,
        mode: payMode,
        reference: payRef.trim() || null,
        paidAt: payDate,
        note: payNote.trim() || null,
      }),
    onSuccess: () => {
      toast.success('Payment recorded');
      setPayOpen(false);
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err, 'Failed to record payment').message),
  });

  const deletePaymentMutation = useMutation({
    mutationFn: (paymentId: string) => apiDelete(`/admin/payments/${paymentId}`),
    onSuccess: () => {
      toast.success('Payment removed');
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const fetchPdfBlob = async (mode: 'download' | 'print') => {
    try {
      const res = await api.get<Blob>(`/admin/invoices/${id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      if (mode === 'print') {
        window.open(url, '_blank', 'noopener');
      } else {
        const a = document.createElement('a');
        a.href = url;
        const name = invoiceQuery.data?.invoiceNo || `draft-${id}`;
        a.download = `${name.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load PDF').message);
    }
  };

  if (invoiceQuery.isLoading) {
    return <div className="h-96 animate-pulse rounded-[10px] bg-white" />;
  }

  const invoice = invoiceQuery.data;
  if (!invoice) {
    return (
      <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-8 text-center">
        <p className="text-sm font-semibold">Invoice not found</p>
        <Link to="/admin/invoices" className="mt-3 inline-block text-xs text-[#2563EB] hover:underline">
          Back to Invoices
        </Link>
      </div>
    );
  }

  const balance = Math.max(0, invoice.grandTotal - invoice.amountPaid);

  const openPaymentModal = () => {
    setPayAmount(balance);
    setPayMode('UPI');
    setPayRef('');
    setPayNote('');
    setPayDate(format(new Date(), 'yyyy-MM-dd'));
    setPayOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/invoices"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A]"
          >
            <ArrowLeft className="h-4 w-4" />
            Invoices
          </Link>
          <span className="text-slate-300">/</span>
          <span className="text-base font-bold text-[#0F172A]">
            {invoice.invoiceNo || 'DRAFT'}
          </span>
          <StatusChip status={invoice.status} />
          {invoice.status === 'ISSUED' && <StatusChip status={invoice.paymentStatus} />}
          {(invoice.businessProfile?.label || invoice.sellerGstin) && (
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-[#1D4ED8]">
              {invoice.businessProfile?.label || invoice.sellerLegalName}
              {invoice.sellerGstin && <span className="font-mono">· {invoice.sellerGstin}</span>}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchPdfBlob('download')}
            className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-[#2563EB]" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={() => void fetchPdfBlob('print')}
            className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button
            type="button"
            onClick={() => duplicateMutation.mutate()}
            className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            <Copy className="h-4 w-4" />
            Duplicate
          </button>

          {invoice.status === 'DRAFT' && (
            <>
              <Link
                to={`/admin/invoices/${invoice.id}/edit`}
                className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Link>
              <button
                type="button"
                onClick={() => setIssueOpen(true)}
                className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <CheckCircle2 className="h-4 w-4" />
                Issue Invoice
              </button>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-red-200 bg-white px-3 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </>
          )}

          {invoice.status === 'ISSUED' && balance > 0 && (
            <button
              type="button"
              onClick={openPaymentModal}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#16A34A] px-4 text-xs font-semibold text-white hover:bg-[#15803D]"
            >
              <IndianRupee className="h-4 w-4" />
              Record Payment
            </button>
          )}

          {invoice.status === 'ISSUED' && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-red-200 bg-white px-3 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
            >
              <Ban className="h-4 w-4" />
              Cancel
            </button>
          )}
        </div>
      </div>

      {invoice.status === 'CANCELLED' && (
        <div className="rounded-[10px] border border-red-200 bg-red-50 p-4 text-xs text-[#B91C1C]">
          <strong>Cancelled</strong> on {formatDate(invoice.cancelledAt)} — Reason:{' '}
          {invoice.cancelReason || 'Not specified'}
        </div>
      )}

      {/* Timeline */}
      <div className="flex flex-wrap items-center gap-4 rounded-[10px] border border-[#E2E8F0] bg-white px-5 py-3 text-xs text-[#64748B]">
        <span>
          Created: <strong className="text-[#0F172A]">{formatDate(invoice.createdAt)}</strong>
        </span>
        {invoice.issuedAt && (
          <span>
            • Issued: <strong className="text-[#0F172A]">{formatDate(invoice.issuedAt)}</strong>
          </span>
        )}
        {invoice.dueDate && (
          <span>
            • Due: <strong className="text-[#0F172A]">{formatDate(invoice.dueDate)}</strong>
          </span>
        )}
      </div>

      {/* Bill To & Totals Header */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 lg:col-span-2 space-y-4">
          {(invoice.sellerLegalName || invoice.sellerGstin) && (
            <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Billed From ({invoice.businessProfile?.label || 'Seller Profile'})
              </p>
              <p className="mt-1 font-semibold text-[#0F172A]">
                {invoice.sellerLegalName || invoice.businessProfile?.legalName}
              </p>
              {invoice.sellerGstin && (
                <p className="mt-0.5 font-mono text-[#475569]">GSTIN: {invoice.sellerGstin}</p>
              )}
              {invoice.sellerAddress && (
                <p className="mt-0.5 text-[#64748B]">{invoice.sellerAddress}</p>
              )}
            </div>
          )}

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Bill To</p>
            <h2 className="mt-1 text-base font-bold text-[#0F172A]">{invoice.customerName}</h2>
            <div className="mt-1.5 space-y-0.5 text-xs text-[#475569]">
              {invoice.customerAddress && <p>{invoice.customerAddress}</p>}
              {invoice.customerPhone && <p>Phone: {invoice.customerPhone}</p>}
              {invoice.customerGstin && <p className="font-mono">GSTIN: {invoice.customerGstin}</p>}
              <p>
                Place of Supply: State {invoice.placeOfSupplyCode} (
                {invoice.isInterState ? 'Inter-state IGST' : 'Intra-state CGST + SGST'})
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-[#64748B]">Subtotal (Incl.)</span>
            <span className="tabular-nums">{formatINR(invoice.subtotal)}</span>
          </div>
          {invoice.discount > 0 && (
            <div className="flex justify-between text-[#DC2626]">
              <span>Discount</span>
              <span className="tabular-nums">- {formatINR(invoice.discount)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-[#64748B]">Taxable Value</span>
            <span className="tabular-nums">{formatINR(invoice.taxableTotal)}</span>
          </div>
          {invoice.isInterState ? (
            <div className="flex justify-between">
              <span className="text-[#64748B]">IGST</span>
              <span className="tabular-nums">{formatINR(invoice.igstTotal)}</span>
            </div>
          ) : (
            <>
              <div className="flex justify-between">
                <span className="text-[#64748B]">CGST</span>
                <span className="tabular-nums">{formatINR(invoice.cgstTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">SGST</span>
                <span className="tabular-nums">{formatINR(invoice.sgstTotal)}</span>
              </div>
            </>
          )}
          {invoice.roundOff !== 0 && (
            <div className="flex justify-between text-[#64748B]">
              <span>Round Off</span>
              <span className="tabular-nums">{formatINR(invoice.roundOff)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#E2E8F0] pt-2 text-sm font-bold text-[#0F172A]">
            <span>Grand Total</span>
            <span className="tabular-nums">{formatINR(invoice.grandTotal)}</span>
          </div>
          <div className="flex justify-between text-[#16A34A]">
            <span>Amount Paid</span>
            <span className="tabular-nums">{formatINR(invoice.amountPaid)}</span>
          </div>
          <div className="flex justify-between font-semibold text-[#D97706]">
            <span>Balance Due</span>
            <span className="tabular-nums">{formatINR(balance)}</span>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white">
        <div className="border-b border-[#E2E8F0] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[#0F172A]">Items</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-semibold uppercase text-[#64748B]">
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">HSN</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3 text-right">Rate (Incl.)</th>
                <th className="px-4 py-3 text-right">Taxable</th>
                <th className="px-4 py-3 text-right">GST</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {(invoice.items ?? []).map((item, idx) => (
                <tr key={item.id} className="h-12">
                  <td className="px-4 py-2 text-[#64748B]">{idx + 1}</td>
                  <td className="px-4 py-2 font-medium text-[#0F172A]">{item.description}</td>
                  <td className="px-4 py-2 text-[#64748B]">{item.hsnCode || '-'}</td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatINR(item.unitPrice)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {formatINR(item.taxableValue)}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {item.gstRate}% ({formatINR(item.cgst + item.sgst + item.igst)})
                  </td>
                  <td className="px-4 py-2 text-right font-semibold text-[#0F172A] tabular-nums">
                    {formatINR(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payments */}
      <div className="overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[#0F172A]">Payments</h3>
          {invoice.status === 'ISSUED' && balance > 0 && (
            <button
              type="button"
              onClick={openPaymentModal}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              + Record Payment
            </button>
          )}
        </div>
        {(invoice.payments ?? []).length === 0 ? (
          <p className="p-6 text-center text-xs text-[#64748B]">No payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-semibold uppercase text-[#64748B]">
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Mode</th>
                  <th className="px-4 py-2.5">Reference</th>
                  <th className="px-4 py-2.5">Note</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {(invoice.payments ?? []).map((p) => (
                  <tr key={p.id} className="h-11">
                    <td className="px-4 py-2">{formatDate(p.paidAt)}</td>
                    <td className="px-4 py-2 font-medium">{p.mode}</td>
                    <td className="px-4 py-2 text-[#64748B]">{p.reference || '-'}</td>
                    <td className="px-4 py-2 text-[#64748B]">{p.note || '-'}</td>
                    <td className="px-4 py-2 text-right font-semibold text-[#16A34A] tabular-nums">
                      {formatINR(p.amount)}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => deletePaymentMutation.mutate(p.id)}
                        aria-label="Delete payment"
                        className="rounded p-1 text-[#DC2626] hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={issueOpen}
        title="Issue Invoice?"
        description="Issuing assigns a sequential invoice number and locks all items, customer details, and amounts."
        confirmLabel="Issue Now"
        isLoading={issueMutation.isPending}
        onCancel={() => setIssueOpen(false)}
        onConfirm={() => issueMutation.mutate()}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete Draft?"
        description="Are you sure you want to permanently delete this draft invoice?"
        confirmLabel="Delete Draft"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
      />

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel Issued Invoice">
        <div className="space-y-4">
          <p className="text-xs text-[#64748B]">
            Cancelled invoices keep their number for audit history and are excluded from sales and GST reports.
          </p>
          <div>
            <label htmlFor="cancel-reason" className="block text-xs font-semibold text-[#0F172A]">
              Cancellation Reason *
            </label>
            <textarea
              id="cancel-reason"
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Order cancelled by customer"
              className="mt-1.5 w-full rounded-[8px] border border-[#CBD5E1] p-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelOpen(false)}
              className="h-[38px] rounded-[8px] border border-[#CBD5E1] px-4 text-sm"
            >
              Close
            </button>
            <button
              type="button"
              disabled={!cancelReason.trim() || cancelMutation.isPending}
              onClick={() => cancelMutation.mutate(cancelReason.trim())}
              className="h-[38px] rounded-[8px] bg-[#DC2626] px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {cancelMutation.isPending ? 'Cancelling...' : 'Confirm Cancel'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title="Record Payment"
        subtitle={`Remaining balance: ${formatINR(balance)}`}
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="pay-amt" className="block text-xs font-semibold text-[#0F172A]">
              Amount (Rs) *
            </label>
            <div className="mt-1">
              <MoneyInput id="pay-amt" value={payAmount} onChange={setPayAmount} />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pay-mode" className="block text-xs font-semibold text-[#0F172A]">
                Mode
              </label>
              <select
                id="pay-mode"
                value={payMode}
                onChange={(e) => setPayMode(e.target.value as PaymentMode)}
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm"
              >
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CASH">Cash</option>
                <option value="CHEQUE">Cheque</option>
                <option value="CARD">Card</option>
              </select>
            </div>
            <div>
              <label htmlFor="pay-date" className="block text-xs font-semibold text-[#0F172A]">
                Paid Date
              </label>
              <input
                id="pay-date"
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pay-ref" className="block text-xs font-semibold text-[#0F172A]">
              Reference / UTR (Optional)
            </label>
            <input
              id="pay-ref"
              type="text"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              className="mt-1 h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="pay-note" className="block text-xs font-semibold text-[#0F172A]">
              Note (Optional)
            </label>
            <input
              id="pay-note"
              type="text"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              className="mt-1 h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPayOpen(false)}
              className="h-[38px] rounded-[8px] border border-[#CBD5E1] px-4 text-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!payAmount || payAmount <= 0 || payAmount > balance || addPaymentMutation.isPending}
              onClick={() => addPaymentMutation.mutate()}
              className="h-[38px] rounded-[8px] bg-[#16A34A] px-4 text-sm font-semibold text-white hover:bg-[#15803D] disabled:opacity-50"
            >
              {addPaymentMutation.isPending ? 'Saving...' : 'Save Payment'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
