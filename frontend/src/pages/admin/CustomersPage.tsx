import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { apiDelete, apiGet, apiGetEnvelope, apiPatch, apiPost, extractApiError } from '../../lib/api';
import { queryKeys } from '../../lib/queryKeys';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { FormField } from '../../components/ui/FormField';
import type { AdminOutletContext } from '../../layouts/AdminLayout';
import type { Customer, IndianState } from '../../types';

const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const pincodeRegex = /^\d{6}$/;

const customerSchema = z.object({
  name: z.string().trim().min(1, 'Customer name is required').max(200),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email('Invalid email').optional().or(z.literal('')),
  gstin: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => !v || gstinRegex.test(v), {
      message: 'GSTIN must be 15 valid alphanumeric characters (e.g. 24ABCDE1234F1Z5)',
    })
    .optional(),
  addressLine: z.string().trim().max(400).optional(),
  city: z.string().trim().max(100).optional(),
  stateCode: z.string().trim().optional(),
  pincode: z
    .string()
    .trim()
    .refine((v) => !v || pincodeRegex.test(v), { message: 'Pincode must be 6 digits' })
    .optional(),
});

type CustomerFormValues = z.infer<typeof customerSchema>;

export function CustomersPage() {
  const queryClient = useQueryClient();
  const { searchQuery } = useOutletContext<AdminOutletContext>();

  const [page, setPage] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [deleting, setDeleting] = useState<Customer | null>(null);

  const statesQuery = useQuery({
    queryKey: queryKeys.admin.states,
    queryFn: () => apiGet<IndianState[]>('/admin/meta/states'),
    staleTime: Infinity,
  });

  const params = {
    q: searchQuery || undefined,
    page,
    limit: 20,
  };

  const listQuery = useQuery({
    queryKey: queryKeys.admin.customers(params),
    queryFn: () => apiGetEnvelope<Customer[]>('/admin/customers', params),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      gstin: '',
      addressLine: '',
      city: '',
      stateCode: '24',
      pincode: '',
    },
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.customers() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
  };

  const openCreate = () => {
    setEditing(null);
    reset({
      name: '',
      phone: '',
      email: '',
      gstin: '',
      addressLine: '',
      city: '',
      stateCode: '24',
      pincode: '',
    });
    setDrawerOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    reset({
      name: c.name,
      phone: c.phone ?? '',
      email: c.email ?? '',
      gstin: c.gstin ?? '',
      addressLine: c.addressLine ?? '',
      city: c.city ?? '',
      stateCode: c.stateCode ?? '',
      pincode: c.pincode ?? '',
    });
    setDrawerOpen(true);
  };

  const onSubmit = async (values: CustomerFormValues) => {
    const stateObj = (statesQuery.data ?? []).find((s) => s.code === values.stateCode);
    const payload = {
      name: values.name,
      phone: values.phone || null,
      email: values.email || null,
      gstin: values.gstin || null,
      addressLine: values.addressLine || null,
      city: values.city || null,
      stateCode: values.stateCode || null,
      state: stateObj?.name ?? null,
      pincode: values.pincode || null,
    };

    try {
      if (editing) {
        await apiPatch(`/admin/customers/${editing.id}`, payload);
        toast.success('Customer updated');
      } else {
        await apiPost('/admin/customers', payload);
        toast.success('Customer created');
      }
      setDrawerOpen(false);
      invalidateAll();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save customer').message);
    }
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/admin/customers/${id}`),
    onSuccess: () => {
      toast.success('Customer deleted');
      setDeleting(null);
      invalidateAll();
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Cannot delete customer').message);
      setDeleting(null);
    },
  });

  const columns: ColumnDef<Customer>[] = [
    {
      key: 'name',
      header: 'Customer',
      render: (row) => (
        <div>
          <Link to={`/admin/customers/${row.id}`} className="font-medium text-[#0F172A] hover:text-[#2563EB]">
            {row.name}
          </Link>
          {row.email && <p className="text-xs text-[#64748B]">{row.email}</p>}
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (row) => <span className="text-xs text-[#475569]">{row.phone || '-'}</span>,
    },
    {
      key: 'gstin',
      header: 'GSTIN',
      render: (row) => (
        <span className="font-mono text-xs text-[#0F172A]">{row.gstin || '-'}</span>
      ),
    },
    {
      key: 'location',
      header: 'City / State',
      render: (row) => (
        <span className="text-xs text-[#64748B]">
          {[row.city, row.state].filter(Boolean).join(', ') || '-'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1">
          <Link
            to={`/admin/customers/${row.id}`}
            aria-label={`View ${row.name}`}
            className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => openEdit(row)}
            aria-label={`Edit ${row.name}`}
            className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleting(row)}
            aria-label={`Delete ${row.name}`}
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
      <div className="flex items-center justify-between">
        <p className="text-xs text-[#64748B]">
          Manage billing parties with GSTIN and place-of-supply state codes.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" />
          Add Customer
        </button>
      </div>

      <DataTable
        columns={columns}
        data={listQuery.data?.data ?? []}
        rowKey={(r) => r.id}
        isLoading={listQuery.isLoading}
        emptyTitle="No customers yet"
        emptyDescription="Add your first billing customer to create GST invoices faster."
        emptyAction={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white"
          >
            <Users className="h-4 w-4" />
            Add Customer
          </button>
        }
        meta={listQuery.data?.meta}
        onPageChange={setPage}
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? 'Edit Customer' : 'New Customer'}
        widthClass="max-w-md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Customer / Business Name" htmlFor="cust-name" required error={errors.name?.message}>
            <input
              id="cust-name"
              type="text"
              className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
              {...register('name')}
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Phone" htmlFor="cust-phone" error={errors.phone?.message}>
              <input
                id="cust-phone"
                type="tel"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...register('phone')}
              />
            </FormField>
            <FormField label="Email" htmlFor="cust-email" error={errors.email?.message}>
              <input
                id="cust-email"
                type="email"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...register('email')}
              />
            </FormField>
          </div>

          <FormField
            label="GSTIN"
            htmlFor="cust-gstin"
            error={errors.gstin?.message}
            hint="15-character GSTIN (optional)"
          >
            <input
              id="cust-gstin"
              type="text"
              placeholder="24ABCDE1234F1Z5"
              className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 font-mono text-sm uppercase"
              {...register('gstin')}
            />
          </FormField>

          <FormField label="Address" htmlFor="cust-addr" error={errors.addressLine?.message}>
            <input
              id="cust-addr"
              type="text"
              className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
              {...register('addressLine')}
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label="City" htmlFor="cust-city" error={errors.city?.message}>
              <input
                id="cust-city"
                type="text"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...register('city')}
              />
            </FormField>

            <FormField label="State" htmlFor="cust-state" error={errors.stateCode?.message}>
              <select
                id="cust-state"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-2 text-xs"
                {...register('stateCode')}
              >
                <option value="">Select state...</option>
                {(statesQuery.data ?? []).map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Pincode" htmlFor="cust-pin" error={errors.pincode?.message}>
              <input
                id="cust-pin"
                type="text"
                maxLength={6}
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...register('pincode')}
              />
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="h-[38px] rounded-[8px] border border-[#CBD5E1] px-4 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-[38px] rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : editing ? 'Save Customer' : 'Create Customer'}
            </button>
          </div>
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Customer"
        description={`Delete "${deleting?.name}"? Customers with issued invoices cannot be deleted.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
