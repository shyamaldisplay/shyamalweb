import { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { ChevronLeft, ChevronRight, Package, Search } from 'lucide-react';
import {
  PUBLIC_GC_TIME_MS,
  PUBLIC_STALE_TIME_MS,
  publicRetry,
  publicRetryDelay,
  usePublicCategories,
  usePublicSettings,
} from '../../hooks/usePublicData';
import { apiGetEnvelope } from '../../lib/api';
import { paiseToRupees, rupeesToPaise } from '../../lib/money';
import { readPersistedQuery, writePersistedQuery } from '../../lib/queryPersist';
import { queryKeys } from '../../lib/queryKeys';
import { ProductCard } from '../../components/public/ProductCard';
import { ProductCardSkeleton } from '../../components/public/ProductCardSkeleton';
import { PublicErrorState } from '../../components/public/PublicErrorState';
import type { PublicOutletContext } from '../../layouts/PublicLayout';
import type { PaginationMeta, Product } from '../../types';

export function ProductsPage() {
  const { openQuoteModal } = useOutletContext<PublicOutletContext>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { data: settings } = usePublicSettings();
  const { data: categories = [] } = usePublicCategories();

  const category = searchParams.get('category') || '';
  const q = searchParams.get('q') || '';
  const sort = searchParams.get('sort') || 'manual';
  const hasPriceParam = searchParams.get('hasPrice') === 'true';
  const minPriceParam = searchParams.get('minPrice') || '';
  const maxPriceParam = searchParams.get('maxPrice') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [qInput, setQInput] = useState(q);
  const [minRupees, setMinRupees] = useState(() =>
    minPriceParam ? paiseToRupees(Number(minPriceParam)) : ''
  );
  const [maxRupees, setMaxRupees] = useState(() =>
    maxPriceParam ? paiseToRupees(Number(maxPriceParam)) : ''
  );

  useEffect(() => {
    setQInput(q);
  }, [q]);

  const effectiveMinPrice =
    minPriceParam !== '' ? Number(minPriceParam) : hasPriceParam ? 0 : undefined;
  const effectiveMaxPrice = maxPriceParam !== '' ? Number(maxPriceParam) : undefined;

  const queryParams = {
    category: category || undefined,
    q: q || undefined,
    minPrice: effectiveMinPrice,
    maxPrice: effectiveMaxPrice,
    sort,
    page,
    limit: 12,
  };

  const isDefaultFirstPage =
    !category &&
    !q &&
    !hasPriceParam &&
    minPriceParam === '' &&
    maxPriceParam === '' &&
    sort === 'manual' &&
    page === 1;

  const persistedDefault = isDefaultFirstPage
    ? readPersistedQuery<{ data: Product[]; meta?: PaginationMeta }>('products_p1')
    : undefined;

  const productsQuery = useQuery({
    queryKey: queryKeys.public.products(queryParams),
    queryFn: async () => {
      const result = await apiGetEnvelope<Product[]>('/public/products', queryParams);
      if (isDefaultFirstPage) {
        writePersistedQuery('products_p1', result);
      }
      return result;
    },
    initialData: persistedDefault?.data,
    initialDataUpdatedAt: persistedDefault?.updatedAt,
    placeholderData: keepPreviousData,
    staleTime: PUBLIC_STALE_TIME_MS,
    gcTime: PUBLIC_GC_TIME_MS,
    refetchOnWindowFocus: true,
    retry: publicRetry,
    retryDelay: publicRetryDelay,
  });

  const meta = productsQuery.data?.meta;

  useEffect(() => {
    if (!meta || page >= meta.totalPages) return;
    const nextParams = {
      category: category || undefined,
      q: q || undefined,
      minPrice: effectiveMinPrice,
      maxPrice: effectiveMaxPrice,
      sort,
      page: page + 1,
      limit: 12,
    };
    void queryClient.prefetchQuery({
      queryKey: queryKeys.public.products(nextParams),
      queryFn: () => apiGetEnvelope<Product[]>('/public/products', nextParams),
      staleTime: PUBLIC_STALE_TIME_MS,
    });
  }, [meta, page, category, q, effectiveMinPrice, effectiveMaxPrice, sort, queryClient]);

  const updateParam = (updates: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === '') {
        next.delete(k);
      } else {
        next.set(k, v);
      }
    }
    if (resetPage) next.delete('page');
    setSearchParams(next);
  };

  const applyPriceFilter = (e: React.FormEvent) => {
    e.preventDefault();
    const minP = minRupees ? rupeesToPaise(minRupees) : null;
    const maxP = maxRupees ? rupeesToPaise(maxRupees) : null;
    updateParam({
      minPrice: minP !== null ? String(minP) : null,
      maxPrice: maxP !== null ? String(maxP) : null,
    });
  };

  const clearFilters = () => {
    setQInput('');
    setMinRupees('');
    setMaxRupees('');
    setSearchParams({});
  };

  const products = productsQuery.data?.data ?? [];
  const hasActiveFilters = Boolean(
    category || q || hasPriceParam || minPriceParam || maxPriceParam
  );

  return (
    <>
      <Helmet>
        <title>Products | ShyamalSign</title>
        <meta
          name="description"
          content="Browse our advertising and display product catalog with transparent GST-inclusive pricing."
        />
        <meta property="og:image" content="/brand/logo.png" />
      </Helmet>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="border-b border-[#E2E8F0] pb-5">
          <h1 className="font-['Poppins'] text-[24px] font-bold text-[#0F172A] sm:text-3xl">
            Products
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            All listed prices are inclusive of GST. Request a quote for bulk orders or custom sizes.
          </p>
        </div>

        {/* TOP Horizontal Filter Bar */}
        <div className="mt-6 rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_8px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateParam({ q: qInput.trim() || null });
              }}
              className="relative flex-1 min-w-[200px]"
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                placeholder="Search products..."
                aria-label="Search catalog"
                className="h-10 w-full rounded-[8px] border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
              />
            </form>

            {/* Category Select */}
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => updateParam({ category: e.target.value || null })}
              className="h-10 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#EA580C] focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name} ({c.productCount ?? 0})
                </option>
              ))}
            </select>

            {/* Price Range */}
            <form onSubmit={applyPriceFilter} className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                value={minRupees}
                onChange={(e) => setMinRupees(e.target.value)}
                placeholder="Min Rs"
                aria-label="Minimum price in rupees"
                className="h-10 w-24 rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 text-sm text-[#0F172A] focus:border-[#EA580C] focus:outline-none"
              />
              <span className="text-xs text-[#64748B]">–</span>
              <input
                type="number"
                min={0}
                value={maxRupees}
                onChange={(e) => setMaxRupees(e.target.value)}
                placeholder="Max Rs"
                aria-label="Maximum price in rupees"
                className="h-10 w-24 rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 text-sm text-[#0F172A] focus:border-[#EA580C] focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 rounded-[8px] border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                Apply
              </button>
            </form>

            {/* Has published price toggle */}
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[8px] border border-[#E2E8F0] px-3 text-xs font-medium text-[#0F172A]">
              <input
                type="checkbox"
                checked={hasPriceParam}
                onChange={(e) => updateParam({ hasPrice: e.target.checked ? 'true' : null })}
                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#EA580C]"
              />
              Has published price only
            </label>

            {/* Sort */}
            <select
              id="sort-select"
              aria-label="Sort products"
              value={sort}
              onChange={(e) => updateParam({ sort: e.target.value })}
              className="h-10 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#EA580C] focus:outline-none"
            >
              <option value="manual">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-10 px-2 text-xs font-semibold text-[#EA580C] hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* 4-Column Product Grid */}
        <div className="mt-6">
          {productsQuery.isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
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
              <h2 className="mt-3 font-['Poppins'] text-base font-semibold text-[#0F172A]">
                No products yet
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                {hasActiveFilters
                  ? 'No products matched your selected filters.'
                  : 'Products will appear here once added to the catalog.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 inline-flex h-10 items-center rounded-[8px] border border-[#CBD5E1] px-4 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  Reset Filters
                </button>
              )}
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
                    onClick={() => updateParam({ page: String(page - 1) }, false)}
                    className="inline-flex h-9 items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </button>
                  {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((pNum) => (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => updateParam({ page: String(pNum) }, false)}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-[8px] border text-xs font-semibold ${
                        pNum === page
                          ? 'border-[#EA580C] bg-[#EA580C] text-white'
                          : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {pNum}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={page >= meta.totalPages}
                    onClick={() => updateParam({ page: String(page + 1) }, false)}
                    className="inline-flex h-9 items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] disabled:opacity-40"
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
