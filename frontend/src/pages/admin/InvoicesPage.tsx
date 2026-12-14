import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Download, Eye, FileText, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, apiDelete, apiGet, apiGetEnvelope, apiPost, extractApiError } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { formatINR } from '../../lib/money';
import { queryKeys } from '../../lib/queryKeys';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { StatusChip } from '../../components/ui/StatusChip';
import type { AdminOutletContext } from '../../layouts/AdminLayout';
import type {
  BusinessProfile,
  Customer,
  Invoice,
  InvoiceStatus,
  PaymentStatus,
} from '../../types';

export function InvoicesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { searchQuery } = useOutletContext<AdminOutletContext>();

  const [profileFilter, setProfileFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'' | InvoiceStatus>('');
  const [payFilter, setPayFilter] = useState<'' | PaymentStatus>('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<Invoice | null>(null);

  const profilesQuery = useQuery({
    queryKey: queryKeys.admin.businessProfiles(),
    queryFn: () => apiGet<BusinessProfile[]>('/admin/business-profiles'),
  });

  const customersQuery = useQuery({
    queryKey: queryKeys.admin.customers({ limit: 100 }),
    queryFn: () => apiGetEnvelope<Customer[]>('/admin/customers', { limit: 100 }),
  });

  const params = {
    businessProfileId: profileFilter !== 'all' ? profileFilter : undefined,
    status: statusFilter || undefined,
    paymentStatus: payFilter || undefined,
    customerId: customerFilter || undefined,
    q: searchQuery || undefined,
    from: fromDate || undefined,
    to: toDate || undefined,
    page,
    limit: 20,
  };

  const invoicesQuery = useQuery({
    queryKey: queryKeys.admin.invoices(params),
    queryFn: () => apiGetEnvelope<Invoice[]>('/admin/invoices', params),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.invoices() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
  };

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => apiPost<Invoice>(`/admin/invoices/${id}/duplicate`),
    onSuccess: (copy) => {
      toast.success('Draft copy created');
      invalidateAll();
      navigate(`/admin/invoices/${copy.id}/edit`);
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/admin/invoices/${id}`),
    onSuccess: () => {
      toast.success('Draft deleted');
      setDeleting(null);
      invalidateAll();
    },
    onError: (err) => {
      toast.error(extractApiError(err).message);
      setDeleting(null);
    },
  });

  const downloadPdf = async (inv: Invoice) => {
    try {
      const res = await api.get<Blob>(`/admin/invoices/${inv.id}/pdf`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(inv.invoiceNo || `draft-${inv.id}`).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to download PDF').message);
    }
  };

  const columns: ColumnDef<Invoice>[] = [
    {
      key: 'invoiceNo',
      header: 'Invoice No',
      render: (row) => (
        <div>
          <Link to={`/admin/invoices/${row.id}`} className="font-semibold text-[#2563EB] hover:underline">
            {row.invoiceNo || 'DRAFT'}
          </Link>
          {(row.businessProfile || row.sellerGstin) && (
            <p className="mt-0.5 flex items-center gap-1.5">
              {row.businessProfile?.label && (
                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-[#1D4ED8]">
                  {row.businessProfile.label}
                </span>
              )}
              {(row.sellerGstin || row.businessProfile?.gstin) && (
                <span className="font-mono text-[10px] text-[#64748B]">
                  {row.sellerGstin || row.businessProfile?.gstin}
                </span>
              )}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => (
        <div>
          <p className="font-medium text-[#0F172A]">{row.customerName}</p>
          {row.customerPhone && <p className="text-xs text-[#64748B]">{row.customerPhone}</p>}
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (row) => <span className="text-xs text-[#64748B]">{formatDate(row.invoiceDate)}</span>,
    },
    {
      key: 'grandTotal',
      header: 'Total',
      align: 'right',
      render: (row) => (
        <span className="font-medium text-[#0F172A] tabular-nums">{formatINR(row.grandTotal)}</span>
      ),
    },
    {
      key: 'balance',
      header: 'Balance Due',
      align: 'right',
      render: (row) => {
        const balance = row.status === 'CANCELLED' ? 0 : Math.max(0, row.grandTotal - row.amountPaid);
        return (
          <span className="text-xs font-semibold text-[#475569] tabular-nums">
            {formatINR(balance)}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <StatusChip status={row.status} />
          {row.status === 'ISSUED' && <StatusChip status={row.paymentStatus} />}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Link
            to={`/admin/invoices/${row.id}`}
            aria-label="View invoice"
            className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => void downloadPdf(row)}
            aria-label="Download PDF"
            className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#2563EB]"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => duplicateMutation.mutate(row.id)}
            aria-label="Duplicate invoice"
            className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <Copy className="h-4 w-4" />
          </button>
          {row.status === 'DRAFT' && (
            <button
              type="button"
              onClick={() => setDeleting(row)}
              aria-label="Delete draft"
              className="rounded p-1.5 text-[#DC2626] hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  // unused import guard check: apiGet used if needed, remove if unused
  void apiGet;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by billing profile"
            value={profileFilter}
            onChange={(e) => {
              setProfileFilter(e.target.value);
              setPage(1);
            }}
            className="h-[38px] max-w-[200px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium"
          >
            <option value="all">All Billing Profiles</option>
            {(profilesQuery.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} ({p.gstin})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by invoice status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as '' | InvoiceStatus);
              setPage(1);
            }}
            className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium"
          >
            <option value="">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="ISSUED">Issued</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            aria-label="Filter by payment status"
            value={payFilter}
            onChange={(e) => {
              setPayFilter(e.target.value as '' | PaymentStatus);
              setPage(1);
            }}
            className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium"
          >
            <option value="">All Payment States</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PARTIAL">Partial</option>
            <option value="PAID">Paid</option>
          </select>

          <select
            aria-label="Filter by customer"
            value={customerFilter}
            onChange={(e) => {
              setCustomerFilter(e.target.value);
              setPage(1);
            }}
            className="h-[38px] max-w-[180px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium"
          >
            <option value="">All Customers</option>
            {(customersQuery.data?.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 text-xs"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 text-xs"
          />
        </div>

        <Link
          to="/admin/invoices/new"
          className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" />
          New Invoice
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={invoicesQuery.data?.data ?? []}
        rowKey={(r) => r.id}
        isLoading={invoicesQuery.isLoading}
        emptyTitle="No invoices yet"
        emptyDescription="Create a draft invoice and issue it for an official GST tax invoice number."
        emptyAction={
          <Link
            to="/admin/invoices/new"
            className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white"
          >
            <FileText className="h-4 w-4" />
            Create first invoice
          </Link>
        }
        meta={invoicesQuery.data?.meta}
        onPageChange={setPage}
        onRowClick={(inv) => navigate(`/admin/invoices/${inv.id}`)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Draft Invoice"
        description={`Delete draft invoice for "${deleting?.customerName}"?`}
        confirmLabel="Delete Draft"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
