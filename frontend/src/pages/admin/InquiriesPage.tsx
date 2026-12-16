import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Phone, Trash2, UserPlus } from 'lucide-react';
import { WhatsAppIcon } from '../../components/ui/WhatsAppIcon';
import { toast } from 'sonner';
import { apiDelete, apiGet, apiGetEnvelope, apiPatch, apiPost, extractApiError } from '../../lib/api';
import { buildWhatsAppUrl, formatDateTime } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { StatusChip } from '../../components/ui/StatusChip';
import type { AdminOutletContext } from '../../layouts/AdminLayout';
import type { Customer, Inquiry, InquiryCounts, InquiryStatus } from '../../types';

export function InquiriesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { searchQuery } = useOutletContext<AdminOutletContext>();

  const urlStatus = searchParams.get('status');
  const initialStatus: 'ALL' | InquiryStatus =
    urlStatus === 'NEW' || urlStatus === 'CONTACTED' || urlStatus === 'CLOSED'
      ? urlStatus
      : 'ALL';

  const [statusTab, setStatusTab] = useState<'ALL' | InquiryStatus>(initialStatus);

  useEffect(() => {
    if (urlStatus === 'NEW' || urlStatus === 'CONTACTED' || urlStatus === 'CLOSED') {
      setStatusTab(urlStatus);
      setPage(1);
    }
  }, [urlStatus]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Inquiry | null>(null);
  const [editStatus, setEditStatus] = useState<InquiryStatus>('NEW');
  const [editNote, setEditNote] = useState('');
  const [deleting, setDeleting] = useState<Inquiry | null>(null);

  const countsQuery = useQuery({
    queryKey: queryKeys.admin.inquiryCounts,
    queryFn: () => apiGet<InquiryCounts>('/admin/inquiries/counts'),
  });

  const params = {
    status: statusTab === 'ALL' ? undefined : statusTab,
    q: searchQuery || undefined,
    from: fromDate || undefined,
    to: toDate || undefined,
    page,
    limit: 20,
  };

  const listQuery = useQuery({
    queryKey: queryKeys.admin.inquiries(params),
    queryFn: () => apiGetEnvelope<Inquiry[]>('/admin/inquiries', params),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.inquiries() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.inquiryCounts });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
  };

  const updateMutation = useMutation({
    mutationFn: (payload: { id: string; status: InquiryStatus; adminNote: string | null }) =>
      apiPatch<Inquiry>(`/admin/inquiries/${payload.id}`, {
        status: payload.status,
        adminNote: payload.adminNote,
      }),
    onSuccess: (updated) => {
      toast.success('Inquiry updated');
      setSelected(updated);
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const toCustomerMutation = useMutation({
    mutationFn: (id: string) => apiPost<Customer>(`/admin/inquiries/${id}/to-customer`),
    onSuccess: (customer) => {
      toast.success(`Customer "${customer.name}" created`);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.customers() });
      navigate(`/admin/customers/${customer.id}`);
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/admin/inquiries/${id}`),
    onSuccess: () => {
      toast.success('Inquiry deleted');
      setDeleting(null);
      setSelected(null);
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const openDetail = (inq: Inquiry) => {
    setSelected(inq);
    setEditStatus(inq.status);
    setEditNote(inq.adminNote ?? '');
  };

  const counts = countsQuery.data;
  const tabs: Array<{ key: 'ALL' | InquiryStatus; label: string; count?: number }> = [
    { key: 'ALL', label: 'All', count: counts?.total },
    { key: 'NEW', label: 'New', count: counts?.NEW },
    { key: 'CONTACTED', label: 'Contacted', count: counts?.CONTACTED },
    { key: 'CLOSED', label: 'Closed', count: counts?.CLOSED },
  ];

  const columns: ColumnDef<Inquiry>[] = [
    {
      key: 'name',
      header: 'Customer',
      render: (row) => (
        <div>
          <p className="font-medium text-[#0F172A]">{row.name}</p>
          <p className="text-xs text-[#64748B]">{row.phone}</p>
        </div>
      ),
    },
    {
      key: 'product',
      header: 'Product / Message',
      render: (row) => (
        <div className="max-w-xs">
          {row.product && <p className="truncate text-xs font-semibold text-[#2563EB]">{row.product.name}</p>}
          <p className="truncate text-xs text-[#64748B]">{row.message || '-'}</p>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Received',
      render: (row) => <span className="text-xs text-[#64748B]">{formatDateTime(row.createdAt)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusChip status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <a
            href={`tel:${row.phone}`}
            aria-label={`Call ${row.name}`}
            className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <Phone className="h-4 w-4" />
          </a>
          <a
            href={buildWhatsAppUrl(row.phone, `Hello ${row.name}, regarding your inquiry at Shyamal Enterprise.`)}
            target="_blank"
            rel="noreferrer"
            aria-label={`WhatsApp ${row.name}`}
            className="rounded p-1.5 text-[#16A34A] hover:bg-green-50"
          >
            <WhatsAppIcon className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={() => setDeleting(row)}
            aria-label={`Delete inquiry from ${row.name}`}
            className="rounded p-1.5 text-[#DC2626] hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white p-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatusTab(tab.key);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusTab === tab.key
                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-[#0F172A]">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs"
          />
          <span className="text-xs text-[#64748B]">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={listQuery.data?.data ?? []}
        rowKey={(row) => row.id}
        isLoading={listQuery.isLoading}
        emptyTitle="No inquiries found"
        emptyDescription="Customer inquiries from the public website will appear here."
        meta={listQuery.data?.meta}
        onPageChange={setPage}
        onRowClick={openDetail}
      />

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Inquiry from ${selected.name}` : 'Inquiry'}
        subtitle={selected ? formatDateTime(selected.createdAt) : undefined}
        widthClass="max-w-md"
      >
        {selected && (
          <div className="space-y-5">
            <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm space-y-2">
              <p>
                <span className="text-xs text-[#64748B]">Phone: </span>
                <strong className="text-[#0F172A]">{selected.phone}</strong>
              </p>
              {selected.email && (
                <p>
                  <span className="text-xs text-[#64748B]">Email: </span>
                  <span className="text-[#0F172A]">{selected.email}</span>
                </p>
              )}
              {selected.product && (
                <p>
                  <span className="text-xs text-[#64748B]">Product: </span>
                  <span className="font-semibold text-[#2563EB]">{selected.product.name}</span>
                </p>
              )}
              <div>
                <p className="text-xs text-[#64748B]">Message:</p>
                <p className="mt-1 whitespace-pre-line text-sm text-[#0F172A]">
                  {selected.message || 'No message provided'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={`tel:${selected.phone}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                <Phone className="h-3.5 w-3.5" /> Call
              </a>
              <a
                href={buildWhatsAppUrl(
                  selected.phone,
                  `Hello ${selected.name}, following up on your inquiry${
                    selected.product ? ` for ${selected.product.name}` : ''
                  }.`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#16A34A] px-3 text-xs font-semibold text-white hover:bg-[#15803D]"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" /> WhatsApp
              </a>
              <button
                type="button"
                disabled={toCustomerMutation.isPending}
                onClick={() => toCustomerMutation.mutate(selected.id)}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#2563EB] bg-[#EFF6FF] px-3 text-xs font-semibold text-[#2563EB] hover:bg-blue-100 disabled:opacity-50"
              >
                <UserPlus className="h-3.5 w-3.5" /> Create Customer
              </button>
            </div>

            <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
              <div>
                <label htmlFor="inq-status-sel" className="block text-xs font-semibold text-[#0F172A]">
                  Status
                </label>
                <select
                  id="inq-status-sel"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as InquiryStatus)}
                  className="mt-1.5 h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm"
                >
                  <option value="NEW">NEW</option>
                  <option value="CONTACTED">CONTACTED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>

              <div>
                <label htmlFor="inq-admin-note" className="block text-xs font-semibold text-[#0F172A]">
                  Admin Note
                </label>
                <textarea
                  id="inq-admin-note"
                  rows={3}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Internal follow-up notes..."
                  className="mt-1.5 w-full rounded-[8px] border border-[#CBD5E1] p-3 text-sm"
                />
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setDeleting(selected)}
                  className="h-[38px] rounded-[8px] border border-red-200 px-3 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                >
                  Delete
                </button>
                <button
                  type="button"
                  disabled={updateMutation.isPending}
                  onClick={() =>
                    updateMutation.mutate({
                      id: selected.id,
                      status: editStatus,
                      adminNote: editNote.trim() || null,
                    })
                  }
                  className="h-[38px] rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  {updateMutation.isPending ? 'Saving...' : 'Save Update'}
                </button>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Inquiry"
        description={`Delete inquiry from "${deleting?.name}"?`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
