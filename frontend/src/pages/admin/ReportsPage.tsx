import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { WhatsAppIcon } from '../../components/ui/WhatsAppIcon';
import { toast } from 'sonner';
import { api, apiGet, extractApiError } from '../../lib/api';
import { buildWhatsAppUrl, formatDate } from '../../lib/format';
import { formatINR } from '../../lib/money';
import { queryKeys } from '../../lib/queryKeys';
import { StatusChip } from '../../components/ui/StatusChip';
import type {
  BusinessProfile,
  GstReportData,
  OutstandingCustomerReportItem,
  SalesReportData,
  TopProductReportItem,
} from '../../types';

type ReportTab = 'sales' | 'gst' | 'top' | 'outstanding';

export function ReportsPage() {
  const [tab, setTab] = useState<ReportTab>('sales');
  const [profileId, setProfileId] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [groupBy, setGroupBy] = useState<'day' | 'month'>('month');
  const [gstMonth, setGstMonth] = useState(() => format(new Date(), 'yyyy-MM'));
  const [downloadingCsv, setDownloadingCsv] = useState(false);

  const profilesQuery = useQuery({
    queryKey: queryKeys.admin.businessProfiles(),
    queryFn: () => apiGet<BusinessProfile[]>('/admin/business-profiles'),
  });

  const activeProfileParam = profileId !== 'all' ? profileId : undefined;

  const salesParams = {
    businessProfileId: activeProfileParam,
    from: fromDate || undefined,
    to: toDate || undefined,
    groupBy,
  };
  const salesQuery = useQuery({
    queryKey: queryKeys.admin.salesReport(salesParams),
    queryFn: () => apiGet<SalesReportData>('/admin/reports/sales', salesParams),
    enabled: tab === 'sales',
  });

  const gstParams = {
    businessProfileId: activeProfileParam,
    month: gstMonth || undefined,
  };
  const gstQuery = useQuery({
    queryKey: queryKeys.admin.gstReport(gstParams),
    queryFn: () => apiGet<GstReportData>('/admin/reports/gst', gstParams),
    enabled: tab === 'gst',
  });

  const topParams = {
    businessProfileId: activeProfileParam,
    from: fromDate || undefined,
    to: toDate || undefined,
    limit: 15,
  };
  const topQuery = useQuery({
    queryKey: queryKeys.admin.topProductsReport(topParams),
    queryFn: () => apiGet<TopProductReportItem[]>('/admin/reports/top-products', topParams),
    enabled: tab === 'top',
  });

  const outstandingQuery = useQuery({
    queryKey: [...queryKeys.admin.outstandingReport, profileId],
    queryFn: () =>
      apiGet<OutstandingCustomerReportItem[]>('/admin/reports/outstanding', {
        businessProfileId: activeProfileParam,
      }),
    enabled: tab === 'outstanding',
  });

  const handleDownloadCsv = async () => {
    setDownloadingCsv(true);
    try {
      const res = await api.get<Blob>('/admin/reports/invoices.csv', {
        params: {
          businessProfileId: activeProfileParam,
          from: fromDate || undefined,
          to: toDate || undefined,
        },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'invoices.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV downloaded');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to export CSV').message);
    } finally {
      setDownloadingCsv(false);
    }
  };

  const tabs: Array<{ key: ReportTab; label: string }> = [
    { key: 'sales', label: 'Sales' },
    { key: 'gst', label: 'GST Filing' },
    { key: 'top', label: 'Top Products' },
    { key: 'outstanding', label: 'Outstanding' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white p-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`rounded-[6px] px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === t.key ? 'bg-[#EFF6FF] text-[#2563EB]' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {(profilesQuery.data ?? []).length > 0 && (
            <select
              aria-label="Filter reports by billing profile"
              value={profileId}
              onChange={(e) => setProfileId(e.target.value)}
              className="h-[38px] max-w-[230px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A]"
            >
              <option value="all">All Billing Profiles</option>
              {(profilesQuery.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.gstin})
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            disabled={downloadingCsv}
            onClick={() => void handleDownloadCsv()}
            className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-[#2563EB]" />
            {downloadingCsv ? 'Exporting...' : 'Export Invoices CSV'}
          </button>
        </div>
      </div>

      {/* Sales Tab */}
      {tab === 'sales' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-[#E2E8F0] bg-white p-4">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="From date"
              className="h-9 rounded-[8px] border border-[#CBD5E1] px-3 text-xs"
            />
            <span className="text-xs text-[#64748B]">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To date"
              className="h-9 rounded-[8px] border border-[#CBD5E1] px-3 text-xs"
            />
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value as 'day' | 'month')}
              aria-label="Group by"
              className="h-9 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium"
            >
              <option value="month">Group by Month</option>
              <option value="day">Group by Day</option>
            </select>
          </div>

          {salesQuery.data && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#64748B]">Issued Invoices</p>
                  <p className="mt-1 text-2xl font-bold text-[#0F172A]">
                    {salesQuery.data.totals.count}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#64748B]">Taxable Value</p>
                  <p className="mt-1 text-2xl font-bold text-[#0F172A] tabular-nums">
                    {formatINR(salesQuery.data.totals.taxableTotal)}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#64748B]">Total Sales (Incl. GST)</p>
                  <p className="mt-1 text-2xl font-bold text-[#2563EB] tabular-nums">
                    {formatINR(salesQuery.data.totals.grandTotal)}
                  </p>
                </div>
              </div>

              <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-5">
                <h3 className="mb-4 text-sm font-semibold text-[#0F172A]">Sales Trend</h3>
                {salesQuery.data.series.length === 0 ? (
                  <p className="py-12 text-center text-xs text-[#64748B]">
                    No issued invoices in this period.
                  </p>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={salesQuery.data.series.map((s) => ({
                          period: s.period,
                          salesRupees: Math.round(s.grandTotal / 100),
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="period" tick={{ fill: '#64748B', fontSize: 11 }} />
                        <YAxis
                          tick={{ fill: '#64748B', fontSize: 11 }}
                          tickFormatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
                        />
                        <Tooltip
                          formatter={(v) => [`₹${Number(v ?? 0).toLocaleString('en-IN')}`, 'Sales']}
                        />
                        <Bar dataKey="salesRupees" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* GST Tab */}
      {tab === 'gst' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-[10px] border border-[#E2E8F0] bg-white p-4">
            <label htmlFor="gst-month" className="text-xs font-semibold text-[#0F172A]">
              Filing Month:
            </label>
            <input
              id="gst-month"
              type="month"
              value={gstMonth}
              onChange={(e) => setGstMonth(e.target.value)}
              className="h-9 rounded-[8px] border border-[#CBD5E1] px-3 text-xs"
            />
          </div>

          {gstQuery.data && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#64748B]">Taxable Value</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {formatINR(gstQuery.data.summary.taxableTotal)}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#64748B]">CGST</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {formatINR(gstQuery.data.summary.cgstTotal)}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#64748B]">SGST</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {formatINR(gstQuery.data.summary.sgstTotal)}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#64748B]">IGST</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {formatINR(gstQuery.data.summary.igstTotal)}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#64748B]">Total Tax</p>
                  <p className="mt-1 text-lg font-bold text-[#2563EB] tabular-nums">
                    {formatINR(gstQuery.data.summary.totalTax)}
                  </p>
                </div>
              </div>

              {profileId === 'all' &&
                gstQuery.data.profileBreakup &&
                gstQuery.data.profileBreakup.length > 0 && (
                  <div className="overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-3.5">
                      <h3 className="text-sm font-semibold text-[#0F172A]">Per-GSTIN Breakup</h3>
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-[#B45309]">
                        File GST returns separately for each GSTIN.
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase text-[#64748B]">
                            <th className="px-5 py-3">Billing Profile</th>
                            <th className="px-5 py-3">GSTIN</th>
                            <th className="px-5 py-3 text-right">Invoices</th>
                            <th className="px-5 py-3 text-right">Taxable</th>
                            <th className="px-5 py-3 text-right">CGST</th>
                            <th className="px-5 py-3 text-right">SGST</th>
                            <th className="px-5 py-3 text-right">IGST</th>
                            <th className="px-5 py-3 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {gstQuery.data.profileBreakup.map((pb) => (
                            <tr key={`${pb.businessProfileId ?? 'none'}-${pb.gstin ?? ''}`} className="h-12">
                              <td className="px-5 py-2 font-semibold text-[#0F172A]">{pb.label}</td>
                              <td className="px-5 py-2 font-mono text-xs text-[#475569]">
                                {pb.gstin || '-'}
                              </td>
                              <td className="px-5 py-2 text-right tabular-nums">{pb.invoiceCount}</td>
                              <td className="px-5 py-2 text-right tabular-nums">
                                {formatINR(pb.taxableTotal)}
                              </td>
                              <td className="px-5 py-2 text-right tabular-nums">
                                {formatINR(pb.cgstTotal)}
                              </td>
                              <td className="px-5 py-2 text-right tabular-nums">
                                {formatINR(pb.sgstTotal)}
                              </td>
                              <td className="px-5 py-2 text-right tabular-nums">
                                {formatINR(pb.igstTotal)}
                              </td>
                              <td className="px-5 py-2 text-right font-semibold tabular-nums">
                                {formatINR(pb.grandTotal)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

              <div className="overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white">
                <div className="border-b border-[#E2E8F0] px-5 py-3.5">
                  <h3 className="text-sm font-semibold text-[#0F172A]">Rate-wise GST Breakup</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase text-[#64748B]">
                        <th className="px-5 py-3">GST Rate</th>
                        <th className="px-5 py-3 text-right">Taxable</th>
                        <th className="px-5 py-3 text-right">CGST</th>
                        <th className="px-5 py-3 text-right">SGST</th>
                        <th className="px-5 py-3 text-right">IGST</th>
                        <th className="px-5 py-3 text-right">Total Tax</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {gstQuery.data.rateBreakup.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-xs text-[#64748B]">
                            No issued invoices for {gstMonth}.
                          </td>
                        </tr>
                      ) : (
                        gstQuery.data.rateBreakup.map((r) => (
                          <tr key={r.gstRate} className="h-12">
                            <td className="px-5 py-2 font-semibold">{r.gstRate}%</td>
                            <td className="px-5 py-2 text-right tabular-nums">
                              {formatINR(r.taxableValue)}
                            </td>
                            <td className="px-5 py-2 text-right tabular-nums">{formatINR(r.cgst)}</td>
                            <td className="px-5 py-2 text-right tabular-nums">{formatINR(r.sgst)}</td>
                            <td className="px-5 py-2 text-right tabular-nums">{formatINR(r.igst)}</td>
                            <td className="px-5 py-2 text-right font-semibold tabular-nums">
                              {formatINR(r.totalTax)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {gstQuery.data.invoices.length > 0 && (
                <div className="overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white">
                  <div className="border-b border-[#E2E8F0] px-5 py-3.5">
                    <h3 className="text-sm font-semibold text-[#0F172A]">Invoices in Period</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase text-[#64748B]">
                          <th className="px-5 py-3">Invoice No</th>
                          <th className="px-5 py-3">Date</th>
                          <th className="px-5 py-3">Customer</th>
                          <th className="px-5 py-3">GSTIN</th>
                          <th className="px-5 py-3 text-right">Taxable</th>
                          <th className="px-5 py-3 text-right">Grand Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {gstQuery.data.invoices.map((inv) => (
                          <tr key={inv.id} className="h-12 hover:bg-[#F8FAFC]">
                            <td className="px-5 py-2 font-medium text-[#2563EB]">
                              <Link to={`/admin/invoices/${inv.id}`} className="hover:underline">
                                {inv.invoiceNo}
                              </Link>
                            </td>
                            <td className="px-5 py-2 text-xs text-[#64748B]">
                              {formatDate(inv.invoiceDate)}
                            </td>
                            <td className="px-5 py-2">{inv.customerName}</td>
                            <td className="px-5 py-2 font-mono text-xs">{inv.customerGstin || '-'}</td>
                            <td className="px-5 py-2 text-right tabular-nums">
                              {formatINR(inv.taxableTotal)}
                            </td>
                            <td className="px-5 py-2 text-right font-semibold tabular-nums">
                              {formatINR(inv.grandTotal)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Top Products Tab */}
      {tab === 'top' && (
        <div className="overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase text-[#64748B]">
                  <th className="px-5 py-3">Item / Product</th>
                  <th className="px-5 py-3 text-right">Qty Sold</th>
                  <th className="px-5 py-3 text-right">Total Revenue (Incl. GST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {(topQuery.data ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-8 text-center text-xs text-[#64748B]">
                      No issued product sales yet.
                    </td>
                  </tr>
                ) : (
                  (topQuery.data ?? []).map((item, i) => (
                    <tr key={`${item.productId || item.description}-${i}`} className="h-12">
                      <td className="px-5 py-2 font-medium text-[#0F172A]">{item.description}</td>
                      <td className="px-5 py-2 text-right tabular-nums">{item.quantity}</td>
                      <td className="px-5 py-2 text-right font-semibold tabular-nums">
                        {formatINR(item.revenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Outstanding Tab */}
      {tab === 'outstanding' && (
        <div className="space-y-3">
          {(outstandingQuery.data ?? []).length === 0 ? (
            <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-10 text-center text-xs text-[#64748B]">
              No outstanding customer balances.
            </div>
          ) : (
            (outstandingQuery.data ?? []).map((cust, i) => (
              <div
                key={cust.customerId || `${cust.customerName}-${i}`}
                className="rounded-[10px] border border-[#E2E8F0] bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-[#0F172A]">{cust.customerName}</h3>
                    <p className="text-xs text-[#64748B]">
                      {cust.customerPhone || 'No phone'} · {cust.invoices.length} pending invoice(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-xs text-[#64748B]">Balance Due</p>
                      <p className="text-lg font-bold text-[#D97706] tabular-nums">
                        {formatINR(cust.balance)}
                      </p>
                    </div>
                    {cust.customerPhone && (
                      <a
                        href={buildWhatsAppUrl(
                          cust.customerPhone,
                          `Hello ${cust.customerName}, gentle reminder from Shyamal Enterprise regarding your pending balance of ${formatINR(cust.balance)}.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#16A34A] px-3 text-xs font-semibold text-white hover:bg-[#15803D]"
                      >
                        <WhatsAppIcon className="h-3.5 w-3.5" />
                        Remind
                      </a>
                    )}
                  </div>
                </div>

                <div className="mt-3 divide-y divide-[#F1F5F9] border-t border-[#F1F5F9] text-xs">
                  {cust.invoices.map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between py-2">
                      <Link to={`/admin/invoices/${inv.id}`} className="font-medium text-[#2563EB] hover:underline">
                        {inv.invoiceNo || 'DRAFT'} · {formatDate(inv.invoiceDate)}
                      </Link>
                      <div className="flex items-center gap-3">
                        <StatusChip status={inv.paymentStatus} />
                        <span className="font-semibold tabular-nums">{formatINR(inv.balance)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
