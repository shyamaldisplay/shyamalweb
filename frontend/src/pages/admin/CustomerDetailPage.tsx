import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, FilePlus2 } from 'lucide-react';
import { apiGet } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { formatINR } from '../../lib/money';
import { queryKeys } from '../../lib/queryKeys';
import { StatusChip } from '../../components/ui/StatusChip';
import type { CustomerDetail } from '../../types';

export function CustomerDetailPage() {
  const { id = '' } = useParams();

  const customerQuery = useQuery({
    queryKey: queryKeys.admin.customer(id),
    queryFn: () => apiGet<CustomerDetail>(`/admin/customers/${id}`),
    enabled: Boolean(id),
  });

  if (customerQuery.isLoading) {
    return <div className="h-64 animate-pulse rounded-[10px] bg-white" />;
  }

  const customer = customerQuery.data;
  if (!customer) {
    return (
      <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-8 text-center">
        <p className="text-sm font-semibold text-[#0F172A]">Customer not found</p>
        <Link to="/admin/customers" className="mt-3 inline-block text-xs text-[#2563EB] hover:underline">
          Back to Customers
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/customers"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Customers
        </Link>

        <Link
          to={`/admin/invoices/new?customerId=${customer.id}`}
          className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8]"
        >
          <FilePlus2 className="h-4 w-4" /> New Invoice for Customer
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 lg:col-span-2">
          <h2 className="text-lg font-bold text-[#0F172A]">{customer.name}</h2>
          <div className="mt-2 space-y-1 text-xs text-[#475569]">
            {customer.phone && <p>Phone: {customer.phone}</p>}
            {customer.email && <p>Email: {customer.email}</p>}
            {customer.gstin && <p className="font-mono">GSTIN: {customer.gstin}</p>}
            <p>
              {[customer.addressLine, customer.city, customer.state, customer.pincode]
                .filter(Boolean)
                .join(', ') || 'No address saved'}
            </p>
          </div>
        </div>

        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium text-[#64748B]">Total Billed (Issued)</p>
          <p className="mt-2 text-2xl font-bold text-[#0F172A] tabular-nums">
            {formatINR(customer.summary.totalBilled)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {customer.summary.issuedCount} issued / {customer.summary.invoiceCount} total invoices
          </p>
        </div>

        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium text-[#64748B]">Outstanding Balance</p>
          <p className="mt-2 text-2xl font-bold text-[#D97706] tabular-nums">
            {formatINR(customer.summary.outstanding)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Paid: {formatINR(customer.summary.totalPaid)}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white">
        <div className="border-b border-[#E2E8F0] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[#0F172A]">Invoices</h3>
        </div>
        {customer.invoices.length === 0 ? (
          <p className="p-8 text-center text-xs text-[#64748B]">No invoices for this customer yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase text-[#64748B]">
                  <th className="px-5 py-3">Invoice No</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Grand Total</th>
                  <th className="px-5 py-3 text-right">Paid</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {customer.invoices.map((inv) => (
                  <tr key={inv.id} className="h-12 hover:bg-[#F8FAFC]">
                    <td className="px-5 py-2 font-medium text-[#2563EB]">
                      <Link to={`/admin/invoices/${inv.id}`} className="hover:underline">
                        {inv.invoiceNo || 'DRAFT'}
                      </Link>
                    </td>
                    <td className="px-5 py-2 text-xs text-[#64748B]">{formatDate(inv.invoiceDate)}</td>
                    <td className="px-5 py-2 text-right font-medium tabular-nums">
                      {formatINR(inv.grandTotal)}
                    </td>
                    <td className="px-5 py-2 text-right text-xs text-[#64748B] tabular-nums">
                      {formatINR(inv.amountPaid)}
                    </td>
                    <td className="px-5 py-2 text-right">
                      <StatusChip status={inv.status === 'ISSUED' ? inv.paymentStatus : inv.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
