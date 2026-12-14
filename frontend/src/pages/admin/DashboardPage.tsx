import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FilePlus2, IndianRupee, MessageSquare, Package, Plus, Wallet } from 'lucide-react';
import { apiGet } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { formatINR } from '../../lib/money';
import { queryKeys } from '../../lib/queryKeys';
import { StatusChip } from '../../components/ui/StatusChip';
import type { BusinessProfile, DashboardData } from '../../types';

export function DashboardPage() {
  const [profileId, setProfileId] = useState('all');

  const profilesQuery = useQuery({
    queryKey: queryKeys.admin.businessProfiles(),
    queryFn: () => apiGet<BusinessProfile[]>('/admin/business-profiles'),
    staleTime: 30_000,
  });

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.admin.dashboardForProfile(profileId),
    queryFn: () =>
      apiGet<DashboardData>('/admin/dashboard', {
        businessProfileId: profileId !== 'all' ? profileId : undefined,
      }),
    staleTime: 15_000,
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-[8px] border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-[10px] border border-[#E2E8F0] bg-white" />
      </div>
    );
  }

  const statCards = [
    {
      label: 'This Month Sales',
      value: formatINR(data.thisMonthSales),
      sub: `FY Sales: ${formatINR(data.thisFySales)}`,
      icon: IndianRupee,
      tone: 'bg-blue-50 text-[#2563EB]',
    },
    {
      label: 'Outstanding',
      value: formatINR(data.outstandingAmount),
      sub: 'Unpaid & partial issued invoices',
      icon: Wallet,
      tone: 'bg-amber-50 text-[#D97706]',
    },
    {
      label: 'Active Products',
      value: String(data.counts.activeProducts),
      sub: `${data.counts.products} total · ${data.counts.categories} categories`,
      icon: Package,
      tone: 'bg-emerald-50 text-[#16A34A]',
    },
    {
      label: 'New Inquiries',
      value: String(data.counts.newInquiries),
      sub: `${data.counts.totalInquiries} total · ${data.counts.customers} customers`,
      icon: MessageSquare,
      tone: 'bg-indigo-50 text-[#2563EB]',
    },
  ];

  const chartData = data.monthlySales.map((m) => ({
    label: m.label,
    salesRupees: Math.round(m.sales / 100),
    salesPaise: m.sales,
  }));

  return (
    <div className="space-y-5">
      {/* Quick Actions + Profile Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs font-medium text-[#64748B]">
            Live business overview across catalog, inquiries, and GST billing
          </p>
          {(profilesQuery.data ?? []).length > 0 && (
            <select
              aria-label="Filter dashboard by billing profile"
              value={profileId}
              onChange={(e) => setProfileId(e.target.value)}
              className="h-9 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A]"
            >
              <option value="all">All Billing Profiles</option>
              {(profilesQuery.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.gstin})
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/admin/products/new"
            className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 text-sm font-medium text-[#0F172A] hover:bg-slate-50"
          >
            <Plus className="h-4 w-4 text-[#2563EB]" />
            Add Product
          </Link>
          <Link
            to="/admin/invoices/new"
            className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-3.5 text-sm font-medium text-white hover:bg-[#1D4ED8]"
          >
            <FilePlus2 className="h-4 w-4" />
            New Invoice
          </Link>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-[8px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#64748B]">{card.label}</p>
                <span className={`rounded-[8px] p-2 ${card.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0F172A] tabular-nums">{card.value}</p>
              <p className="mt-1 text-[11px] text-[#64748B]">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Chart + Recent Inquiries */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Monthly Sales</h2>
              <p className="text-xs text-[#64748B]">Last 6 months (issued invoices, incl. GST)</p>
            </div>
            <Link to="/admin/reports" className="text-xs font-semibold text-[#2563EB] hover:underline">
              View Reports
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
                />
                <Tooltip
                  formatter={(value) => [
                    `₹${Number(value ?? 0).toLocaleString('en-IN')}`,
                    'Sales',
                  ]}
                  contentStyle={{
                    borderRadius: 8,
                    borderColor: '#E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="salesRupees" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#0F172A]">Recent Inquiries</h2>
            <Link to="/admin/inquiries" className="text-xs font-semibold text-[#2563EB] hover:underline">
              View all
            </Link>
          </div>

          {data.lastInquiries.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#64748B]">No inquiries received yet.</p>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {data.lastInquiries.map((inq) => (
                <div key={inq.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#0F172A]">{inq.name}</p>
                    <p className="truncate text-xs text-[#64748B]">
                      {inq.product?.name || inq.phone}
                    </p>
                  </div>
                  <StatusChip status={inq.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Invoices Table */}
      <div className="overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <h2 className="text-base font-semibold text-[#0F172A]">Recent Invoices</h2>
          <Link to="/admin/invoices" className="text-xs font-semibold text-[#2563EB] hover:underline">
            View all
          </Link>
        </div>

        {data.lastInvoices.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-[#64748B]">No invoices created yet.</p>
            <Link
              to="/admin/invoices/new"
              className="mt-3 inline-flex h-[38px] items-center rounded-[8px] bg-[#2563EB] px-4 text-xs font-semibold text-white"
            >
              Create your first invoice
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-5 py-3">Invoice No</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {data.lastInvoices.map((inv) => (
                  <tr key={inv.id} className="h-12 hover:bg-[#F8FAFC]">
                    <td className="px-5 py-2.5 font-medium text-[#2563EB]">
                      <Link to={`/admin/invoices/${inv.id}`} className="hover:underline">
                        {inv.invoiceNo || 'DRAFT'}
                      </Link>
                      {inv.businessProfile && (
                        <span className="ml-2 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-[#475569]">
                          {inv.businessProfile.label}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-2.5 text-[#0F172A]">{inv.customerName}</td>
                    <td className="px-5 py-2.5 text-xs text-[#64748B]">
                      {formatDate(inv.invoiceDate)}
                    </td>
                    <td className="px-5 py-2.5 text-right font-medium text-[#0F172A] tabular-nums">
                      {formatINR(inv.grandTotal)}
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <StatusChip
                        status={inv.status === 'ISSUED' ? inv.paymentStatus : inv.status}
                      />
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
