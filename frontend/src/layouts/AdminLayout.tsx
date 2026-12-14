import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  FileText,
  FolderTree,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Plus,
  Search,
  Settings as SettingsIcon,
  Users,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { toast } from 'sonner';
import { useAdminAuth } from '../hooks/useAdminAuth';
import { apiGet } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import { Logo } from '../components/ui/Logo';
import type { BusinessProfile, BusinessSettings, InquiryCounts } from '../types';

export interface AdminOutletContext {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

const SIDEBAR_STORAGE_KEY = 'shyamalsign_sidebar_collapsed';

const ROUTE_TITLES: Array<{ prefix: string; title: string }> = [
  { prefix: '/admin/products', title: 'Products' },
  { prefix: '/admin/categories', title: 'Categories' },
  { prefix: '/admin/banners', title: 'Banners' },
  { prefix: '/admin/inquiries', title: 'Inquiries' },
  { prefix: '/admin/customers', title: 'Customers' },
  { prefix: '/admin/invoices', title: 'Billing & Invoices' },
  { prefix: '/admin/reports', title: 'Reports' },
  { prefix: '/admin/settings', title: 'Settings' },
  { prefix: '/admin', title: 'Dashboard' },
];

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { admin, isLoading, isAuthenticated, logout } = useAdminAuth(true);

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setSearchQuery('');
    setMobileDrawerOpen(false);
  }, [location.pathname]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const { data: inquiryCounts } = useQuery({
    queryKey: queryKeys.admin.inquiryCounts,
    queryFn: () => apiGet<InquiryCounts>('/admin/inquiries/counts'),
    enabled: isAuthenticated,
    staleTime: 30_000,
  });

  const { data: settings } = useQuery({
    queryKey: queryKeys.admin.settings,
    queryFn: () => apiGet<BusinessSettings | null>('/admin/settings'),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const { data: profiles } = useQuery({
    queryKey: queryKeys.admin.businessProfiles(),
    queryFn: () => apiGet<BusinessProfile[]>('/admin/business-profiles'),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="admin-theme flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
          <p className="text-sm text-[#64748B]">Loading admin workspace...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const pageTitle =
    ROUTE_TITLES.find((r) => location.pathname.startsWith(r.prefix))?.title ?? 'Dashboard';

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/products', label: 'Products', icon: Package },
    { to: '/admin/categories', label: 'Categories', icon: FolderTree },
    { to: '/admin/banners', label: 'Banners', icon: ImageIcon },
    {
      to: '/admin/inquiries',
      label: 'Inquiries',
      icon: MessageSquare,
      badge: inquiryCounts?.NEW ?? 0,
    },
    { to: '/admin/customers', label: 'Customers', icon: Users },
    { to: '/admin/invoices', label: 'Billing', icon: FileText },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    { to: '/admin/settings', label: 'Settings', icon: SettingsIcon },
  ];

  const handleLogout = async () => {
    setAvatarMenuOpen(false);
    await logout();
    toast.success('Signed out');
    navigate('/admin/login', { replace: true });
  };

  const initials = (admin?.name || admin?.email || 'SE').slice(0, 2).toUpperCase();
  const missingBillingProfile =
    profiles !== undefined && profiles.filter((p) => p.isActive).length === 0;

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              clsx(
                'flex h-10 items-center gap-3 rounded-[8px] px-3 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[#EFF6FF] font-semibold text-[#2563EB]'
                  : 'text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]',
                isCollapsed && 'justify-center px-0'
              )
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            {!isCollapsed && (
              <>
                <span className="flex-1 truncate">{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#DBEAFE] px-1.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="admin-theme flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Left Sidebar */}
      <aside
        className={clsx(
          'hidden shrink-0 flex-col border-r border-[#E2E8F0] bg-white transition-all duration-200 lg:flex',
          collapsed ? 'w-[68px]' : 'w-[240px]'
        )}
      >
        <div
          className={clsx(
            'flex h-16 items-center border-b border-[#E2E8F0] px-4',
            collapsed ? 'justify-center' : 'justify-between'
          )}
        >
          <Link to="/admin" className="flex items-center" aria-label="ShyamalSign Admin">
            <Logo height={32} compact={collapsed} logoUrl={settings?.logoUrl} />
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Collapse sidebar"
              className="rounded-md p-1 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {renderNavLinks(collapsed)}

        {collapsed && (
          <div className="border-t border-[#E2E8F0] p-3">
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Expand sidebar"
              className="flex h-9 w-full items-center justify-center rounded-[8px] text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Drawer (< 1024px) */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-900/50 lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <aside
            className="flex h-full w-[260px] flex-col border-r border-[#E2E8F0] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
              <Logo height={32} logoUrl={settings?.logoUrl} />
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation"
                className="rounded-md p-1 text-[#64748B] hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(false)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E2E8F0] text-[#0F172A] hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-bold text-[#0F172A] sm:text-xl">{pageTitle}</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search current view..."
                aria-label="Search current list"
                className="h-[38px] w-52 rounded-[8px] border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 md:w-64"
              />
            </div>

            <Link
              to="/admin/invoices/new"
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-3.5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Invoice</span>
            </Link>

            <Link
              to="/admin/inquiries?status=NEW"
              aria-label={`Notifications (${inquiryCounts?.NEW ?? 0} new inquiries)`}
              title={`${inquiryCounts?.NEW ?? 0} new inquiries`}
              className="relative inline-flex h-[38px] w-[38px] items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-white text-[#475569] transition-colors hover:bg-slate-50 hover:text-[#0F172A]"
            >
              <Bell className="h-[18px] w-[18px]" />
              {(inquiryCounts?.NEW ?? 0) > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                  {inquiryCounts?.NEW}
                </span>
              )}
            </Link>

            {/* Avatar Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAvatarMenuOpen((v) => !v)}
                aria-label="Admin account menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-[#EFF6FF] text-xs font-bold text-[#2563EB] hover:bg-blue-100"
              >
                {initials}
              </button>

              {avatarMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 rounded-[10px] border border-[#E2E8F0] bg-white p-1.5 shadow-lg">
                  <div className="border-b border-[#F1F5F9] px-3 py-2">
                    <p className="truncate text-xs font-semibold text-[#0F172A]">
                      {admin?.name || 'Admin'}
                    </p>
                    <p className="truncate text-[11px] text-[#64748B]">{admin?.email}</p>
                  </div>
                  <Link
                    to="/admin/settings?tab=account"
                    onClick={() => setAvatarMenuOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-[8px] px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#64748B]" />
                    Change Password
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Missing Billing Profile Banner */}
        {missingBillingProfile && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 lg:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                Add a billing profile (GSTIN, address) to create invoices
              </span>
              <Link
                to="/admin/settings?tab=profiles"
                className="font-semibold text-[#2563EB] hover:underline"
              >
                Settings → Billing Profiles
              </Link>
            </div>
          </div>
        )}

        {/* Workspace Content */}
        <main className="flex-1 p-4 lg:p-6">
          <Outlet
            context={
              {
                searchQuery,
                setSearchQuery,
              } satisfies AdminOutletContext
            }
          />
        </main>
      </div>
    </div>
  );
}
