import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  Layers,
  Package,
  Truck,
} from 'lucide-react';
import { WhatsAppIcon } from '../../components/ui/WhatsAppIcon';
import {
  PUBLIC_GC_TIME_MS,
  PUBLIC_STALE_TIME_MS,
  publicRetry,
  publicRetryDelay,
  usePublicBanners,
  usePublicCategories,
  usePublicSettings,
} from '../../hooks/usePublicData';
import { apiGetEnvelope } from '../../lib/api';
import { getBannerCtaLabel } from '../../lib/banners';
import { cld } from '../../lib/cloudinary';
import { formatINR } from '../../lib/money';
import { readPersistedQuery, writePersistedQuery } from '../../lib/queryPersist';
import { queryKeys } from '../../lib/queryKeys';
import { ProductCard } from '../../components/public/ProductCard';
import { ProductCardSkeleton } from '../../components/public/ProductCardSkeleton';
import { PublicErrorState } from '../../components/public/PublicErrorState';
import type { PublicOutletContext } from '../../layouts/PublicLayout';
import type { PaginationMeta, Product } from '../../types';

export function HomePage() {
  const { openQuoteModal } = useOutletContext<PublicOutletContext>();
  const { data: settings } = usePublicSettings();
  const { data: banners = [] } = usePublicBanners();
  const { data: categories = [], isLoading: loadingCats } = usePublicCategories();

  const persistedFeatured = readPersistedQuery<{ data: Product[]; meta?: PaginationMeta }>(
    'featured_products'
  );

  const featuredQuery = useQuery({
    queryKey: queryKeys.public.products({ featured: 'true', limit: 8 }),
    queryFn: async () => {
      const result = await apiGetEnvelope<Product[]>('/public/products', {
        featured: 'true',
        limit: 8,
      });
      writePersistedQuery('featured_products', result);
      return result;
    },
    initialData: persistedFeatured?.data,
    initialDataUpdatedAt: persistedFeatured?.updatedAt,
    staleTime: PUBLIC_STALE_TIME_MS,
    gcTime: PUBLIC_GC_TIME_MS,
    refetchOnWindowFocus: true,
    retry: publicRetry,
    retryDelay: publicRetryDelay,
  });

  const featuredProducts = featuredQuery.data?.data ?? [];
  const firstFeatured = featuredProducts[0] ?? null;
  const [bannerIdx, setBannerIdx] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    if (banners.length <= 1 || sliderPaused) return;
    const timer = setInterval(() => {
      setBannerIdx((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [banners.length, sliderPaused]);

  const safeBannerIdx = banners.length > 0 ? bannerIdx % banners.length : 0;
  const activeBanner = banners[safeBannerIdx] ?? banners[0];
  const businessName = settings?.businessName || 'ShyamalSign';
  const showEmptyCatalog =
    !loadingCats &&
    !featuredQuery.isLoading &&
    categories.length === 0 &&
    featuredProducts.length === 0;

  return (
    <>
      <Helmet>
        <title>Home | ShyamalSign</title>
        <meta
          name="description"
          content={settings?.tagline || `${businessName} — Advertising and Display Products`}
        />
        <meta property="og:image" content="/brand/logo.png" />
        {banners[0]?.imageUrl && (
          <link
            rel="preload"
            as="image"
            href={cld(banners[0].imageUrl, 1600)}
            imageSrcSet={`${cld(banners[0].imageUrl, 800)} 800w, ${cld(banners[0].imageUrl, 1600)} 1600w`}
            imageSizes="(max-width: 767px) 800px, 1600px"
          />
        )}
      </Helmet>

      {/* Hero: Full-Width Banner Carousel when active banners exist, otherwise Split Fallback Hero */}
      <section className="border-b border-[#E2E8F0] bg-white">
        {banners.length > 0 && activeBanner ? (
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div
              className="relative overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-[0_2px_8px_rgba(15,23,42,0.04)]"
              onMouseEnter={() => setSliderPaused(true)}
              onMouseLeave={() => setSliderPaused(false)}
              onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
              onTouchEnd={(e) => {
                if (touchStartX === null || banners.length <= 1) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartX;
                const diff = touchStartX - endX;
                if (diff > 40) {
                  setBannerIdx((safeBannerIdx + 1) % banners.length);
                } else if (diff < -40) {
                  setBannerIdx((safeBannerIdx - 1 + banners.length) % banners.length);
                }
                setTouchStartX(null);
              }}
            >
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${safeBannerIdx * 100}%)` }}
              >
                {banners.map((banner, idx) => {
                  const ctaLabel = getBannerCtaLabel(banner.linkUrl);
                  const hasTextOrCta = Boolean(banner.title || banner.subtitle || ctaLabel);
                  const slideInner = (
                    <>
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-white md:absolute md:inset-0 md:aspect-auto md:h-full">
                        <img
                          src={cld(banner.imageUrl, 1600)}
                          srcSet={`${cld(banner.imageUrl, 800)} 800w, ${cld(banner.imageUrl, 1600)} 1600w`}
                          sizes="(max-width: 767px) 800px, 1600px"
                          alt={banner.title || businessName}
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          fetchPriority={idx === 0 ? 'high' : 'auto'}
                          className="h-full w-full object-cover object-right transition-transform duration-500 group-hover:scale-[1.01]"
                        />
                      </div>

                      {hasTextOrCta && (
                        <div className="relative z-10 flex flex-col justify-center bg-white px-5 pb-12 pt-5 md:h-full md:max-w-[45%] md:bg-transparent md:py-10 md:pl-14 md:pr-6 lg:pl-16">
                          {banner.title && (
                            <h1 className="font-['Poppins'] text-[28px] font-bold leading-[1.15] tracking-tight text-[#0F172A] md:text-[38px] lg:text-[44px]">
                              {banner.title}
                            </h1>
                          )}
                          {banner.subtitle && (
                            <p className="mt-3 text-base leading-relaxed text-[#64748B]">
                              {banner.subtitle}
                            </p>
                          )}
                          {ctaLabel && (
                            <div className="mt-5">
                              <span className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#EA580C] px-5 text-sm font-semibold text-white shadow-sm transition-colors group-hover:bg-[#C2410C]">
                                {ctaLabel}
                                <ArrowRight className="h-4 w-4" />
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  );

                  const slideClasses =
                    'group relative flex w-full shrink-0 flex-col bg-white md:block md:aspect-[16/7]';

                  if (banner.linkUrl) {
                    return banner.linkUrl.startsWith('http') ? (
                      <a
                        key={banner.id}
                        href={banner.linkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={slideClasses}
                      >
                        {slideInner}
                      </a>
                    ) : (
                      <Link key={banner.id} to={banner.linkUrl} className={slideClasses}>
                        {slideInner}
                      </Link>
                    );
                  }

                  return (
                    <div key={banner.id} className={slideClasses}>
                      {slideInner}
                    </div>
                  );
                })}
              </div>

              {banners.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous banner"
                    onClick={() =>
                      setBannerIdx((safeBannerIdx - 1 + banners.length) % banners.length)
                    }
                    className="absolute left-3 top-[95px] z-20 -translate-y-1/2 rounded-full border border-[#E2E8F0] bg-white/95 p-2 text-[#0F172A] shadow-sm transition hover:bg-white md:top-1/2"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next banner"
                    onClick={() => setBannerIdx((safeBannerIdx + 1) % banners.length)}
                    className="absolute right-3 top-[95px] z-20 -translate-y-1/2 rounded-full border border-[#E2E8F0] bg-white/95 p-2 text-[#0F172A] shadow-sm transition hover:bg-white md:top-1/2"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>

                  <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1.5 shadow-sm backdrop-blur-sm">
                    {banners.map((b, i) => (
                      <button
                        key={b.id}
                        type="button"
                        aria-label={`Banner ${i + 1}`}
                        onClick={() => setBannerIdx(i)}
                        className={`h-2 rounded-full transition-all ${
                          i === safeBannerIdx
                            ? 'w-5 bg-[#EA580C]'
                            : 'w-2 bg-[#CBD5E1] hover:bg-[#94A3B8]'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-14 lg:px-8">
            <div>
              <span className="inline-flex items-center rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-xs font-semibold text-[#EA580C]">
                {businessName}
              </span>
              <h1 className="mt-4 font-['Poppins'] text-3xl font-extrabold leading-[1.15] tracking-tight text-[#0F172A] sm:text-[44px]">
                {settings?.tagline || businessName}
              </h1>
              {settings?.aboutText && (
                <p className="mt-4 line-clamp-3 max-w-xl text-sm leading-relaxed text-[#64748B] sm:text-base">
                  {settings.aboutText}
                </p>
              )}
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/products"
                  className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#EA580C] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#C2410C]"
                >
                  Browse Products
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => openQuoteModal()}
                  className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#16A34A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#15803D]"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  WhatsApp Enquiry
                </button>
              </div>
            </div>

            <div>
              {firstFeatured ? (
                <Link
                  to={`/product/${firstFeatured.slug}`}
                  className="group block overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-shadow duration-200 hover:shadow-[0_10px_24px_rgba(15,23,42,0.08)]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#F1F5F9]">
                    {firstFeatured.images?.[0]?.url ? (
                      <img
                        src={cld(firstFeatured.images[0].url, 800)}
                        alt={firstFeatured.name}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#94A3B8]">
                        <Package className="h-12 w-12" />
                      </div>
                    )}
                    <span className="absolute left-3 top-3 rounded-full bg-[#EA580C] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      Featured
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-4">
                    <div className="min-w-0">
                      <h2 className="truncate font-['Poppins'] text-base font-semibold text-[#0F172A] group-hover:text-[#EA580C]">
                        {firstFeatured.name}
                      </h2>
                      {firstFeatured.hasPrice &&
                      firstFeatured.priceFrom !== null &&
                      firstFeatured.priceFrom !== undefined ? (
                        <p className="mt-0.5 text-sm font-bold text-[#0F172A] tabular-nums">
                          From {formatINR(firstFeatured.priceFrom)}{' '}
                          <span className="text-[11px] font-medium text-[#64748B]">Incl. GST</span>
                        </p>
                      ) : (
                        <p className="mt-0.5 text-xs font-semibold text-[#64748B]">
                          Price on request
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-[8px] border border-[#CBD5E1] px-3 py-1.5 text-xs font-semibold text-[#0F172A]">
                      View
                    </span>
                  </div>
                </Link>
              ) : (
                <div className="flex aspect-[4/3] flex-col justify-between rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-6">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#EA580C] px-3 py-1 text-xs font-semibold text-white">
                      GST-Inclusive Catalog
                    </span>
                    {settings?.city && (
                      <span className="text-xs font-medium text-[#64748B]">
                        {settings.city}, {settings.state}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="font-['Poppins'] text-2xl font-bold text-[#0F172A]">
                      {businessName}
                    </p>
                    <p className="mt-1 text-sm text-[#64748B]">
                      Browse live product pricing or request a custom quotation directly from our team.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
                    <span>Transparent GST Billing</span>
                    <span>·</span>
                    <span>Direct Supplier Quotes</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Categories Row (5-col desktop, 2x2 mobile, horizontal scroll if > 5) */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-['Poppins'] text-[24px] font-bold text-[#0F172A]">
                Browse by Category
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">Explore our active product categories</p>
            </div>
            <Link
              to="/products"
              className="shrink-0 whitespace-nowrap text-sm font-semibold text-[#1D4ED8] hover:underline"
            >
              View All →
            </Link>
          </div>

          <div
            className={
              categories.length > 5
                ? 'mt-6 grid grid-cols-2 gap-4 lg:flex lg:overflow-x-auto lg:pb-2'
                : 'mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5'
            }
          >
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className={`group flex flex-col items-center rounded-[12px] border border-[#E2E8F0] bg-white p-3 text-center shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-shadow duration-200 hover:shadow-[0_10px_24px_rgba(15,23,42,0.08)] ${
                  categories.length > 5 ? 'lg:w-[228px] lg:shrink-0' : ''
                }`}
              >
                <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-[10px] border border-[#E2E8F0]/70 bg-[#F1F5F9]">
                  {cat.image ? (
                    <img
                      src={cld(cat.image, 400)}
                      alt={cat.name}
                      width={400}
                      height={400}
                      loading="lazy"
                      className="h-full w-full scale-[1.2] object-cover mix-blend-multiply transition-transform duration-200 group-hover:scale-[1.26]"
                    />
                  ) : (
                    <Package className="h-10 w-10 text-[#94A3B8]" />
                  )}
                </div>
                <h3 className="mt-3 font-['Poppins'] text-sm font-semibold text-[#0F172A] group-hover:text-[#EA580C]">
                  {cat.name}
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {cat.productCount ?? 0} product{(cat.productCount ?? 0) === 1 ? '' : 's'}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products (4-col grid) */}
      {featuredQuery.isLoading ? (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </section>
      ) : featuredQuery.isError && featuredProducts.length === 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <PublicErrorState
            onRetry={() => void featuredQuery.refetch()}
            isRetrying={featuredQuery.isFetching}
            settings={settings}
          />
        </section>
      ) : featuredProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-['Poppins'] text-[24px] font-bold text-[#0F172A]">
                Featured Products
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Popular display and promotional solutions
              </p>
            </div>
            <Link
              to="/products"
              className="shrink-0 whitespace-nowrap text-sm font-semibold text-[#1D4ED8] hover:underline"
            >
              All Products →
            </Link>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuote={(p) => openQuoteModal({ id: p.id, label: p.name })}
              />
            ))}
          </div>
        </section>
      )}

      {/* Clean Empty State when catalog has no items yet */}
      {!featuredQuery.isError && showEmptyCatalog && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-10 text-center shadow-[0_2px_8px_rgba(15,23,42,0.04)]">
            <Package className="mx-auto h-10 w-10 text-[#94A3B8]" />
            <h2 className="mt-3 font-['Poppins'] text-lg font-semibold text-[#0F172A]">
              No products yet
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Our online catalog is being updated. Contact us directly for custom quotes and product pricing.
            </p>
            <button
              type="button"
              onClick={() => openQuoteModal()}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#16A34A] px-5 text-sm font-semibold text-white hover:bg-[#15803D]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              WhatsApp Enquiry
            </button>
          </div>
        </section>
      )}

      {/* Why Choose Us Strip (generic points only) */}
      <section className="border-y border-[#E2E8F0] bg-white">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3">
            <div className="rounded-[10px] bg-[#FFF7ED] p-2.5 text-[#EA580C]">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-['Poppins'] text-sm font-bold text-[#0F172A]">
                Quality Printing
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                Crisp colour output and durable display hardware built for regular event use.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="rounded-[10px] bg-[#EFF6FF] p-2.5 text-[#1D4ED8]">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-['Poppins'] text-sm font-bold text-[#0F172A]">Bulk Orders</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                Reliable capacity for dealer requirements, campaigns, and multi-location rollouts.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="rounded-[10px] bg-[#F1F5F9] p-2.5 text-[#0F172A]">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-['Poppins'] text-sm font-bold text-[#0F172A]">Quick Delivery</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                Prompt dispatch and GST-compliant invoicing from our Surat facility.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Teaser (only when settings.aboutText exists) */}
      {settings?.aboutText && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-[0_2px_8px_rgba(15,23,42,0.04)] sm:p-8">
            <h2 className="font-['Poppins'] text-[22px] font-bold text-[#0F172A]">
              About {businessName}
            </h2>
            <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-[#64748B]">
              {settings.aboutText}
            </p>
            <Link
              to="/about"
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#1D4ED8] hover:underline"
            >
              Read more about us <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* CTA Band */}
      <section className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 rounded-[12px] bg-[#1D4ED8] p-6 text-white shadow-md sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-['Poppins'] text-xl font-bold text-white sm:text-2xl">
              Need custom sizes or bulk pricing?
            </h2>
            <p className="mt-1 text-sm text-blue-100">
              Send your requirement and our team will reply with the best quote.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openQuoteModal()}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[8px] bg-[#16A34A] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#15803D]"
          >
            <WhatsAppIcon className="h-4 w-4" />
            WhatsApp Enquiry
          </button>
        </div>
      </section>
    </>
  );
}
