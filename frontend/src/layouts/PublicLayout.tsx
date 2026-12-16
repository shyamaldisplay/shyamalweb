import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  Clock,
  Mail,
  MapPin,
  Menu,
  Phone,
  Search,
  X,
} from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { usePublicCategories, usePublicSettings } from '../hooks/usePublicData';
import { apiGet } from '../lib/api';
import { cld } from '../lib/cloudinary';
import {
  DEFAULT_WHATSAPP_NUMBER,
  buildGeneralWhatsAppMessage,
  buildWhatsAppUrl,
} from '../lib/whatsapp';
import { queryKeys } from '../lib/queryKeys';
import { Logo } from '../components/ui/Logo';
import type { Category, Product } from '../types';

const InquiryModal = lazy(() =>
  import('../components/public/InquiryModal').then((m) => ({ default: m.InquiryModal }))
);

export interface PublicOutletContext {
  openQuoteModal: (product?: { id: string; label: string }) => void;
  setWhatsAppMessage: (message: string | null) => void;
}

export function PublicLayout() {
  const navigate = useNavigate();
  const { data: settings } = usePublicSettings();
  const { data: categories = [] } = usePublicCategories();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [quoteModalState, setQuoteModalState] = useState<{
    open: boolean;
    productId?: string;
    productLabel?: string;
  }>({ open: false });
  const [waCustomMessage, setWaCustomMessage] = useState<string | null>(null);

  const searchRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchRef = useRef<HTMLDivElement | null>(null);
  const catRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(searchInput.trim()), 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        searchRef.current &&
        !searchRef.current.contains(target) &&
        (!mobileSearchRef.current || !mobileSearchRef.current.contains(target))
      ) {
        setSearchFocused(false);
      }
      if (catRef.current && !catRef.current.contains(target)) {
        setCatDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const searchQuery = useQuery({
    queryKey: queryKeys.public.search(debouncedQ),
    queryFn: () =>
      apiGet<{ products: Product[]; categories: Category[] }>('/public/search', {
        q: debouncedQ,
      }),
    enabled: debouncedQ.length >= 1,
    staleTime: 0,
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    setSearchFocused(false);
    setMobileMenuOpen(false);
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
  };

  const openQuoteModal = (product?: { id: string; label: string }) => {
    setQuoteModalState({
      open: true,
      productId: product?.id,
      productLabel: product?.label,
    });
  };

  const fullAddress = [
    settings?.addressLine1,
    settings?.addressLine2,
    [settings?.city, settings?.state, settings?.pincode].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(', ');

  const renderSearchSuggestions = () => {
    if (!searchFocused || debouncedQ.length === 0) return null;
    return (
      <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-xl md:left-auto md:w-80">
        {searchQuery.isLoading ? (
          <p className="p-3 text-xs text-[#64748B]">Searching...</p>
        ) : !searchQuery.data ||
          (searchQuery.data.products.length === 0 && searchQuery.data.categories.length === 0) ? (
          <p className="p-3 text-xs text-[#64748B]">No results for &ldquo;{debouncedQ}&rdquo;</p>
        ) : (
          <div className="max-h-80 overflow-y-auto p-2">
            {searchQuery.data.categories.length > 0 && (
              <div className="mb-2">
                <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Categories
                </p>
                {searchQuery.data.categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.slug}`}
                    onClick={() => setSearchFocused(false)}
                    className="block rounded-[8px] px-2.5 py-1.5 text-sm text-[#0F172A] hover:bg-[#F8FAFC] hover:text-[#EA580C]"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}

            {searchQuery.data.products.length > 0 && (
              <div>
                <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Products
                </p>
                {searchQuery.data.products.map((prod) => (
                  <Link
                    key={prod.id}
                    to={`/product/${prod.slug}`}
                    onClick={() => setSearchFocused(false)}
                    className="flex items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 hover:bg-[#F8FAFC]"
                  >
                    {prod.images?.[0]?.url ? (
                      <img
                        src={cld(prod.images[0].url, 80)}
                        alt={prod.name}
                        className="h-8 w-8 rounded bg-[#F1F5F9] object-cover"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded bg-[#F1F5F9]" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#0F172A]">{prod.name}</p>
                      {prod.category && (
                        <p className="truncate text-[11px] text-[#64748B]">{prod.category.name}</p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="public-theme flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] text-[#0F172A] hover:bg-[#F1F5F9] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="flex shrink-0 items-center" aria-label="ShyamalSign Home">
              <Logo height={36} logoUrl={settings?.logoUrl} className="lg:hidden" />
              <Logo height={40} logoUrl={settings?.logoUrl} className="hidden lg:block" />
            </Link>
          </div>

          {/* Centered Desktop Nav */}
          <nav className="hidden items-center gap-7 text-sm font-medium text-[#475569] lg:flex">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                isActive ? 'font-semibold text-[#EA580C]' : 'hover:text-[#0F172A]'
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/products"
              className={({ isActive }) =>
                isActive ? 'font-semibold text-[#EA580C]' : 'hover:text-[#0F172A]'
              }
            >
              Products
            </NavLink>

            <div className="relative" ref={catRef}>
              <button
                type="button"
                onClick={() => setCatDropdownOpen((v) => !v)}
                aria-expanded={catDropdownOpen}
                className="inline-flex items-center gap-1 py-2 hover:text-[#0F172A]"
              >
                Categories
                <ChevronDown className="h-4 w-4" />
              </button>
              {catDropdownOpen && (
                <div className="absolute left-0 top-full mt-1 w-64 rounded-[12px] border border-[#E2E8F0] bg-white p-2 shadow-lg">
                  {categories.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-[#64748B]">No categories yet</p>
                  ) : (
                    categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/category/${cat.slug}`}
                        onClick={() => setCatDropdownOpen(false)}
                        className="flex items-center justify-between rounded-[8px] px-3 py-2 text-sm text-[#0F172A] hover:bg-[#F8FAFC] hover:text-[#EA580C]"
                      >
                        <span className="truncate">{cat.name}</span>
                        <span className="text-xs text-[#64748B]">{cat.productCount ?? 0}</span>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            <NavLink
              to="/about"
              className={({ isActive }) =>
                isActive ? 'font-semibold text-[#EA580C]' : 'hover:text-[#0F172A]'
              }
            >
              About
            </NavLink>
            <NavLink
              to="/contact"
              className={({ isActive }) =>
                isActive ? 'font-semibold text-[#EA580C]' : 'hover:text-[#0F172A]'
              }
            >
              Contact
            </NavLink>
          </nav>

          {/* Right Search (240px) + WhatsApp Enquiry CTA */}
          <div className="flex items-center gap-3">
            <div ref={searchRef} className="relative hidden lg:block">
              <form onSubmit={handleSearchSubmit}>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="search"
                  value={searchInput}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder="Search products..."
                  aria-label="Search products"
                  className="h-10 w-[240px] rounded-[8px] border border-[#CBD5E1] bg-[#F8FAFC] pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
                />
              </form>
              {renderSearchSuggestions()}
            </div>

            <button
              type="button"
              onClick={() => openQuoteModal()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[8px] bg-[#16A34A] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
            >
              <WhatsAppIcon className="h-4 w-4" />
              WhatsApp Enquiry
            </button>
          </div>
        </div>

        {/* Mobile Full-Width Search Bar Below Header */}
        <div
          ref={mobileSearchRef}
          className="relative border-t border-[#E2E8F0] bg-white px-4 py-2.5 lg:hidden"
        >
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="search"
              value={searchInput}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search products, stands, canopies..."
              aria-label="Search products mobile"
              className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-[#F8FAFC] pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />
          </form>
          {renderSearchSuggestions()}
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-900/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="flex h-full w-72 flex-col bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <Logo height={36} logoUrl={settings?.logoUrl} />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="rounded p-1 text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-5 flex-1 space-y-1 overflow-y-auto text-sm font-medium">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-[8px] px-3 py-2 text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Home
              </Link>
              <Link
                to="/products"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-[8px] px-3 py-2 text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Products
              </Link>
              {categories.length > 0 && (
                <div className="pt-2">
                  <p className="px-3 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Categories
                  </p>
                  <div className="mt-1 space-y-0.5 pl-2">
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/category/${cat.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="block rounded-[8px] px-3 py-1.5 text-sm text-[#475569] hover:bg-[#F8FAFC]"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              <Link
                to="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-[8px] px-3 py-2 text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                About
              </Link>
              <Link
                to="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-[8px] px-3 py-2 text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Contact
              </Link>
            </nav>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openQuoteModal();
              }}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[8px] bg-[#16A34A] text-sm font-semibold text-white hover:bg-[#15803D]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              WhatsApp Enquiry
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Outlet
          context={
            {
              openQuoteModal,
              setWhatsAppMessage: setWaCustomMessage,
            } satisfies PublicOutletContext
          }
        />
      </main>

      {/* Dark #0F172A 3-Column Footer */}
      <footer className="border-t border-[#E2E8F0] bg-[#0F172A] text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <Logo variant="white" height={40} logoUrl={settings?.logoUrl} />
            {settings?.businessName && (
              <p className="mt-3 text-sm font-semibold text-white">{settings.businessName}</p>
            )}
            {settings?.tagline && (
              <p className="mt-1.5 text-sm text-slate-400">{settings.tagline}</p>
            )}
            {settings?.gstins && settings.gstins.length > 0 && (
              <div className="mt-3 space-y-1 text-xs font-medium text-slate-400">
                {settings.gstins.map((g) => (
                  <p key={g.gstin}>
                    {g.label}: <span className="font-mono text-slate-300">{g.gstin}</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className="font-['Poppins'] text-sm font-semibold uppercase tracking-wider text-white">
              Quick Links
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/products" className="hover:text-white">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white">
                  Contact &amp; Quote
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-['Poppins'] text-sm font-semibold uppercase tracking-wider text-white">
              Contact Details
            </h4>
            <div className="mt-3 space-y-2.5 text-sm">
              {fullAddress && (
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                  <span>{fullAddress}</span>
                </p>
              )}
              {settings?.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-[#EA580C]" />
                  <a href={`tel:${settings.phone}`} className="hover:text-white">
                    {settings.phone}
                  </a>
                </p>
              )}
              {settings?.email && (
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-[#EA580C]" />
                  <a href={`mailto:${settings.email}`} className="hover:text-white">
                    {settings.email}
                  </a>
                </p>
              )}
              {settings?.workingHours && (
                <p className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0 text-[#EA580C]" />
                  <span>{settings.workingHours}</span>
                </p>
              )}
            </div>

            {(settings?.instagram || settings?.facebook || settings?.youtube) && (
              <div className="mt-4 flex items-center gap-3">
                {settings.instagram && (
                  <a
                    href={settings.instagram}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Instagram"
                    className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                  >
                    Instagram
                  </a>
                )}
                {settings.facebook && (
                  <a
                    href={settings.facebook}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Facebook"
                    className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                  >
                    Facebook
                  </a>
                )}
                {settings.youtube && (
                  <a
                    href={settings.youtube}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="YouTube"
                    className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                  >
                    YouTube
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} {settings?.businessName || 'Shyamal Enterprise'}. All rights
          reserved.
        </div>
      </footer>

      {/* Floating WhatsApp Pill */}
      <a
        href={buildWhatsAppUrl(
          settings?.whatsapp || DEFAULT_WHATSAPP_NUMBER,
          waCustomMessage || buildGeneralWhatsAppMessage()
        )}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#16A34A] px-4 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#15803D]"
      >
        <WhatsAppIcon className="h-5 w-5" />
        <span>WhatsApp</span>
      </a>

      {quoteModalState.open && (
        <Suspense fallback={null}>
          <InquiryModal
            open={quoteModalState.open}
            onClose={() => setQuoteModalState({ open: false })}
            productId={quoteModalState.productId}
            productLabel={quoteModalState.productLabel}
          />
        </Suspense>
      )}
    </div>
  );
}
