import { useEffect } from 'react';
import { Link, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { ChevronLeft, ChevronRight, Package } from 'lucide-react';
import {
  PUBLIC_GC_TIME_MS,
  PUBLIC_STALE_TIME_MS,
  publicRetry,
  publicRetryDelay,
  usePublicSettings,
} from '../../hooks/usePublicData';
import { apiGet, apiGetEnvelope, extractApiError } from '../../lib/api';
import { cld } from '../../lib/cloudinary';
import { queryKeys } from '../../lib/queryKeys';
import { ProductCard } from '../../components/public/ProductCard';
import { ProductCardSkeleton } from '../../components/public/ProductCardSkeleton';
import { PublicErrorState } from '../../components/public/PublicErrorState';
import type { PublicOutletContext } from '../../layouts/PublicLayout';
import type { Category, Product } from '../../types';

export function CategoryPage() {
  const { slug = '' } = useParams();
  const { openQuoteModal } = useOutletContext<PublicOutletContext>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { data: settings } = usePublicSettings();

  const sort = searchParams.get('sort') || 'manual';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const categoryQuery = useQuery({
    queryKey: queryKeys.public.category(slug),
    queryFn: () => apiGet<Category>(`/public/categories/${slug}`),
    enabled: Boolean(slug),
    staleTime: PUBLIC_STALE_TIME_MS,
    gcTime: PUBLIC_GC_TIME_MS,
    refetchOnWindowFocus: true,
    retry: publicRetry,
    retryDelay: publicRetryDelay,
  });

  const productsQuery = useQuery({
    queryKey: queryKeys.public.products({ category: slug, sort, page, limit: 12 }),
    queryFn: () =>
      apiGetEnvelope<Product[]>('/public/products', {
        category: slug,
        sort,
        page,
        limit: 12,
      }),
    enabled: Boolean(slug),
    placeholderData: keepPreviousData,
    staleTime: PUBLIC_STALE_TIME_MS,
    gcTime: PUBLIC_GC_TIME_MS,
    refetchOnWindowFocus: true,
    retry: publicRetry,
    retryDelay: publicRetryDelay,
  });

  const meta = productsQuery.data?.meta;

  useEffect(() => {
    if (!slug || !meta || page >= meta.totalPages) return;
    const nextParams = { category: slug, sort, page: page + 1, limit: 12 };
    void queryClient.prefetchQuery({
      queryKey: queryKeys.public.products(nextParams),
      queryFn: () => apiGetEnvelope<Product[]>('/public/products', nextParams),
      staleTime: PUBLIC_STALE_TIME_MS,
    });
  }, [slug, meta, sort, page, queryClient]);

  if (categoryQuery.isError && extractApiError(categoryQuery.error).status !== 404) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <PublicErrorState
          title="Could not load category"
          onRetry={() => {
            void categoryQuery.refetch();
            void productsQuery.refetch();
          }}
          isRetrying={categoryQuery.isFetching || productsQuery.isFetching}
          settings={settings}
        />
      </div>
    );
  }

  if (categoryQuery.isError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-[#EA580C]">404</p>
        <h1 className="mt-2 font-['Poppins'] text-2xl font-bold text-[#0F172A]">
          Category not found
        </h1>
        <Link
          to="/products"
          className="mt-4 inline-block text-sm font-semibold text-[#1D4ED8] hover:underline"
        >
          Browse all products →
        </Link>
      </div>
    );
  }

  const category = categoryQuery.data;
  const products = productsQuery.data?.data ?? [];

  return (
    <>
      <Helmet>
        <title>{category ? `${category.name} | ShyamalSign` : 'Category | ShyamalSign'}</title>
        {category?.description && <meta name="description" content={category.description} />}
        <meta
          property="og:image"
          content={category?.image ? cld(category.image, 1200) : '/brand/logo.png'}
        />
      </Helmet>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-[#64748B]">
          <Link to="/" className="hover:text-[#0F172A]">
            Home
          </Link>
          <span className="mx-2">/</span>
          <Link to="/products" className="hover:text-[#0F172A]">
            Products
          </Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-[#0F172A]">{category?.name || '...'}</span>
        </nav>

        {category && (
          <div className="flex flex-col gap-6 rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-[0_2px_8px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {category.image && (
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-[#F1F5F9]">
                  <img
                    src={cld(category.image, 240)}
                    alt={category.name}
                    className="h-full w-full scale-[1.2] object-cover mix-blend-multiply"
                  />
                </div>
              )}
              <div>
                <h1 className="font-['Poppins'] text-2xl font-bold text-[#0F172A]">
                  {category.name}
                </h1>
                {category.description && (
                  <p className="mt-1 max-w-2xl text-sm text-[#64748B]">{category.description}</p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <label htmlFor="cat-sort" className="text-xs font-medium text-[#64748B]">
                Sort
              </label>
              <select
                id="cat-sort"
                value={sort}
                onChange={(e) => setSearchParams({ sort: e.target.value })}
                className="h-10 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
              >
                <option value="manual">Featured Order</option>
                <option value="newest">Newest</option>
                <option value="name">Name (A–Z)</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        )}

        <div className="mt-8">
          {productsQuery.isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : productsQuery.isError && products.length === 0 ? (
            <PublicErrorState
              onRetry={() => void productsQuery.refetch()}
              isRetrying={productsQuery.isFetching}
              settings={settings}
            />
          ) : products.length === 0 ? (
            <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-12 text-center shadow-[0_2px_8px_rgba(15,23,42,0.04)]">
              <Package className="mx-auto h-10 w-10 text-[#94A3B8]" />
              <p className="mt-3 font-['Poppins'] text-base font-semibold text-[#0F172A]">
                No products in this category yet
              </p>
              <Link
                to="/products"
                className="mt-4 inline-block text-sm font-semibold text-[#1D4ED8] hover:underline"
              >
                Browse other products →
              </Link>
            </div>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onQuote={(p) => openQuoteModal({ id: p.id, label: p.name })}
                  />
                ))}
              </div>

              {meta && meta.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setSearchParams({ sort, page: String(page - 1) })}
                    className="inline-flex h-9 items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </button>
                  <span className="px-2 text-xs text-[#64748B]">
                    Page {meta.page} of {meta.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= meta.totalPages}
                    onClick={() => setSearchParams({ sort, page: String(page + 1) })}
                    className="inline-flex h-9 items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold disabled:opacity-40"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
