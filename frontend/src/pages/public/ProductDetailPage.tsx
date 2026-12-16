import { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { MessageCircle, Package, ZoomIn } from 'lucide-react';
import {
  PUBLIC_GC_TIME_MS,
  PUBLIC_STALE_TIME_MS,
  publicRetry,
  publicRetryDelay,
  usePublicSettings,
} from '../../hooks/usePublicData';
import { apiGet, extractApiError } from '../../lib/api';
import { cld } from '../../lib/cloudinary';
import {
  DEFAULT_WHATSAPP_NUMBER,
  buildProductWhatsAppMessage,
  buildWhatsAppUrl,
} from '../../lib/whatsapp';
import { formatINR } from '../../lib/money';
import { queryKeys } from '../../lib/queryKeys';
import {
  findVariant,
  getColours,
  getSizes,
  isCombinationAvailable,
} from '../../lib/variants';
import { ColourDot } from '../../components/ui/ColourDot';
import { Modal } from '../../components/ui/Modal';
import { ProductCard } from '../../components/public/ProductCard';
import { PublicErrorState } from '../../components/public/PublicErrorState';
import type { PublicOutletContext } from '../../layouts/PublicLayout';
import type { Product, ProductVariant } from '../../types';

function formatQuoteLabel(productName: string, variant: ProductVariant | null): string {
  const parts = [productName];
  if (variant?.size?.trim()) parts.push(`Size: ${variant.size.trim()}`);
  if (variant?.colour?.trim()) parts.push(`Colour: ${variant.colour.trim()}`);
  if (!variant?.size?.trim() && !variant?.colour?.trim() && variant?.label) {
    parts.push(variant.label);
  }
  return parts.join(', ');
}

export function ProductDetailPage() {
  const { slug = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { openQuoteModal, setWhatsAppMessage } = useOutletContext<PublicOutletContext>();
  const { data: settings } = usePublicSettings();

  const productQuery = useQuery({
    queryKey: queryKeys.public.product(slug),
    queryFn: () => apiGet<Product>(`/public/products/${slug}`),
    enabled: Boolean(slug),
    staleTime: PUBLIC_STALE_TIME_MS,
    gcTime: PUBLIC_GC_TIME_MS,
    refetchOnWindowFocus: true,
    retry: publicRetry,
    retryDelay: publicRetryDelay,
  });

  const product = productQuery.data;
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);

  const activeVariants = useMemo(
    () =>
      (product?.variants ?? [])
        .filter((v) => v.isActive)
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [product?.variants]
  );

  const sizes = useMemo(() => getSizes(activeVariants), [activeVariants]);
  const colours = useMemo(() => getColours(activeVariants), [activeVariants]);

  const urlSize = searchParams.get('size');
  const urlColour = searchParams.get('colour');

  useEffect(() => {
    setSelectedImageIdx(0);
    if (activeVariants.length === 0) {
      setSelectedVariantId(null);
      return;
    }
    const fromUrl =
      urlSize || urlColour ? findVariant(activeVariants, urlSize, urlColour) : null;
    setSelectedVariantId(fromUrl?.id ?? activeVariants[0].id);
  }, [product?.id, activeVariants, urlSize, urlColour]);

  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) ?? activeVariants[0] ?? null;

  const selectedSize = selectedVariant?.size?.trim() || null;
  const selectedColour = selectedVariant?.colour?.trim() || null;

  const selectVariant = (variant: ProductVariant) => {
    setSelectedVariantId(variant.id);
    const nextParams = new URLSearchParams(searchParams);
    if (variant.size?.trim()) {
      nextParams.set('size', variant.size.trim());
    } else {
      nextParams.delete('size');
    }
    if (variant.colour?.trim()) {
      nextParams.set('colour', variant.colour.trim());
    } else {
      nextParams.delete('colour');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleSelectSize = (size: string) => {
    const exact = findVariant(activeVariants, size, selectedColour);
    if (exact) {
      selectVariant(exact);
      return;
    }
    const firstForSize = activeVariants.find((v) => (v.size?.trim() || null) === size);
    if (firstForSize) {
      selectVariant(firstForSize);
    }
  };

  const handleSelectColour = (colour: string) => {
    const targetSize = sizes.length > 0 ? selectedSize : null;
    const match = findVariant(activeVariants, targetSize, colour);
    if (match) {
      selectVariant(match);
    }
  };

  useEffect(() => {
    if (!product) return;
    const priceText =
      selectedVariant?.price !== null && selectedVariant?.price !== undefined
        ? `${formatINR(selectedVariant.price)} (Incl. GST)`
        : 'Price on request';
    const url = typeof window !== 'undefined' ? window.location.href : null;
    setWhatsAppMessage(
      buildProductWhatsAppMessage({
        productName: product.name,
        size: selectedVariant?.size,
        colour: selectedVariant?.colour,
        label: selectedVariant?.label,
        priceText,
        productUrl: url,
      })
    );
    return () => setWhatsAppMessage(null);
  }, [product, selectedVariant, setWhatsAppMessage]);

  if (productQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="aspect-[4/3] animate-pulse rounded-[12px] bg-white" />
          <div className="h-96 animate-pulse rounded-[12px] bg-white" />
        </div>
      </div>
    );
  }

  if (productQuery.isError && extractApiError(productQuery.error).status !== 404) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <PublicErrorState
          title="Could not load product details"
          onRetry={() => void productQuery.refetch()}
          isRetrying={productQuery.isFetching}
          settings={settings}
        />
      </div>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-[#EA580C]">404</p>
        <h1 className="mt-2 font-['Poppins'] text-3xl font-bold text-[#0F172A]">
          Product not found
        </h1>
        <p className="mt-2 text-sm text-[#64748B]">
          This product may have been removed or is currently unavailable.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex h-10 items-center rounded-[8px] bg-[#EA580C] px-5 text-sm font-semibold text-white hover:bg-[#C2410C]"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  const images = product.images ?? [];
  const activeImage = images[selectedImageIdx]?.url;
  const specsEntries = product.specs ? Object.entries(product.specs) : [];
  const quoteLabel = formatQuoteLabel(product.name, selectedVariant);
  const waPriceText =
    selectedVariant?.price !== null && selectedVariant?.price !== undefined
      ? `${formatINR(selectedVariant.price)} (Incl. GST)`
      : 'Price on request';
  const productWhatsAppMessage = buildProductWhatsAppMessage({
    productName: product.name,
    size: selectedVariant?.size,
    colour: selectedVariant?.colour,
    label: selectedVariant?.label,
    priceText: waPriceText,
    productUrl: typeof window !== 'undefined' ? window.location.href : null,
  });
  const whatsappPhone = settings?.whatsapp || DEFAULT_WHATSAPP_NUMBER;

  const seoBits = [product.description || `${product.name} from Shyamal Enterprise`];
  if (sizes.length > 0) seoBits.push(`Sizes: ${sizes.join(', ')}.`);
  if (colours.length > 0) seoBits.push(`Colours: ${colours.join(', ')}.`);
  const seoDescription = seoBits.join(' ');

  const showTableSizeCol = sizes.length > 0;
  const showTableColourCol = colours.length > 0;

  return (
    <>
      <Helmet>
        <title>{`${product.name} | ShyamalSign`}</title>
        <meta name="description" content={seoDescription} />
        <meta property="og:description" content={seoDescription} />
        <meta
          property="og:image"
          content={activeImage ? cld(activeImage, 1200) : '/brand/logo.png'}
        />
      </Helmet>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-[#64748B]">
          <Link to="/" className="hover:text-[#0F172A]">
            Home
          </Link>
          <span className="mx-2">/</span>
          <Link to="/products" className="hover:text-[#0F172A]">
            Products
          </Link>
          <span className="mx-2">/</span>
          {product.category && (
            <>
              <Link to={`/category/${product.category.slug}`} className="hover:text-[#0F172A]">
                {product.category.name}
              </Link>
              <span className="mx-2">/</span>
            </>
          )}
          <span className="font-medium text-[#0F172A]">{product.name}</span>
        </nav>

        {/* Sticky 2-Column Split */}
        <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
          {/* Left Sticky Gallery + 4 Thumbnails (swipeable on mobile) */}
          <div className="space-y-3 lg:sticky lg:top-24">
            <div className="relative overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-[#F1F5F9]">
              {images.length > 1 ? (
                <div className="flex snap-x snap-mandatory overflow-x-auto sm:block">
                  {images.map((img, i) => (
                    <div
                      key={img.publicId}
                      className={`aspect-[4/3] w-full shrink-0 snap-center ${
                        i === selectedImageIdx ? 'block' : 'sm:hidden'
                      }`}
                    >
                      <img
                        src={cld(img.url, 900)}
                        alt={`${product.name} image ${i + 1}`}
                        loading={i === 0 ? 'eager' : 'lazy'}
                        onClick={() => {
                          setSelectedImageIdx(i);
                          setZoomOpen(true);
                        }}
                        className="h-full w-full cursor-zoom-in object-contain"
                      />
                    </div>
                  ))}
                </div>
              ) : activeImage ? (
                <div className="aspect-[4/3]">
                  <img
                    src={cld(activeImage, 900)}
                    alt={product.name}
                    className="h-full w-full cursor-zoom-in object-contain"
                    onClick={() => setZoomOpen(true)}
                  />
                </div>
              ) : (
                <div className="flex aspect-[4/3] w-full items-center justify-center text-[#94A3B8]">
                  <Package className="h-14 w-14" />
                </div>
              )}

              {activeImage && (
                <button
                  type="button"
                  aria-label="Zoom product image"
                  onClick={() => setZoomOpen(true)}
                  className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white/95 px-3 text-xs font-medium text-[#0F172A] shadow-sm hover:bg-white"
                >
                  <ZoomIn className="h-4 w-4" />
                  Zoom
                </button>
              )}
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-4 gap-2.5">
                {images.slice(0, 4).map((img, i) => (
                  <button
                    key={img.publicId}
                    type="button"
                    onClick={() => setSelectedImageIdx(i)}
                    className={`aspect-square overflow-hidden rounded-[8px] border-2 bg-[#F1F5F9] transition-colors ${
                      i === selectedImageIdx ? 'border-[#EA580C]' : 'border-[#E2E8F0]'
                    }`}
                  >
                    <img
                      src={cld(img.url, 200)}
                      alt={`${product.name} thumbnail ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Product Info & Size / Colour Selectors */}
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-[0_2px_8px_rgba(15,23,42,0.04)]">
            {product.category && (
              <Link
                to={`/category/${product.category.slug}`}
                className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] hover:underline"
              >
                {product.category.name}
              </Link>
            )}

            <h1 className="mt-1.5 font-['Poppins'] text-2xl font-bold text-[#0F172A] sm:text-3xl">
              {product.name}
            </h1>

            {/* Price Box */}
            <div className="mt-4 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              {selectedVariant ? (
                selectedVariant.price !== null ? (
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-['Poppins'] text-2xl font-bold text-[#EA580C] tabular-nums">
                        {formatINR(selectedVariant.price)}
                      </span>
                      <span className="text-xs font-semibold text-[#64748B]">
                        per {product.unit} · Incl. GST
                      </span>
                    </div>
                    {selectedVariant.priceNote && (
                      <p className="mt-1 text-xs text-[#64748B]">{selectedVariant.priceNote}</p>
                    )}
                  </div>
                ) : (
                  <div>
                    <p className="font-['Poppins'] text-lg font-bold text-[#0F172A]">
                      Price on request
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {selectedVariant.priceNote || 'Send an enquiry for the latest rate'}
                    </p>
                  </div>
                )
              ) : product.hasPrice && product.priceFrom !== null && product.priceFrom !== undefined ? (
                <div>
                  <span className="font-['Poppins'] text-2xl font-bold text-[#EA580C] tabular-nums">
                    From {formatINR(product.priceFrom)}
                  </span>
                  <span className="ml-2 text-xs font-semibold text-[#64748B]">
                    Incl. GST
                  </span>
                </div>
              ) : (
                <div>
                  <p className="font-['Poppins'] text-lg font-bold text-[#0F172A]">
                    Price on request
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Send an enquiry for the latest rate
                  </p>
                </div>
              )}
            </div>

            {/* Size Option Group */}
            {sizes.length === 1 && (
              <p className="mt-5 text-sm text-[#475569]">
                <span className="font-semibold text-[#0F172A]">Size:</span> {sizes[0]}
              </p>
            )}

            {sizes.length > 1 && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Size
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {sizes.map((size) => {
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => handleSelectSize(size)}
                        className={`rounded-[8px] border px-3.5 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#EA580C] bg-[#FFF7ED] text-[#EA580C]'
                            : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Colour Option Group */}
            {colours.length === 1 && (
              <div className="mt-4 flex items-center gap-2 text-sm text-[#475569]">
                <span className="font-semibold text-[#0F172A]">Colour:</span>
                <ColourDot colour={colours[0]} size="sm" />
                <span>{colours[0]}</span>
              </div>
            )}

            {colours.length > 1 && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Colour
                </p>
                <div className="mt-2 flex flex-wrap gap-2.5">
                  {colours.map((colour) => {
                    const available = isCombinationAvailable(
                      activeVariants,
                      sizes.length > 0 ? selectedSize : null,
                      colour
                    );
                    const active = selectedColour === colour;
                    return (
                      <button
                        key={colour}
                        type="button"
                        disabled={!available}
                        onClick={() => handleSelectColour(colour)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-2 rounded-[8px] border px-3 py-2 text-xs font-semibold transition-colors ${
                          !available
                            ? 'cursor-not-allowed border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] opacity-50'
                            : active
                              ? 'border-[#EA580C] bg-[#FFF7ED] text-[#EA580C]'
                              : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <ColourDot colour={colour} size="md" selected={active} />
                        <span>{colour}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* All Options & Prices Table (2+ variants) */}
            {activeVariants.length >= 2 && (
              <div className="mt-6">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  All options and prices
                </h2>
                <div className="mt-2 overflow-x-auto rounded-[8px] border border-[#E2E8F0]">
                  <table className="w-full min-w-[320px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        {showTableSizeCol && <th className="px-3 py-2">Size</th>}
                        {showTableColourCol && <th className="px-3 py-2">Colour</th>}
                        {!showTableSizeCol && !showTableColourCol && (
                          <th className="px-3 py-2">Option</th>
                        )}
                        <th className="px-3 py-2 text-right">Price Incl. GST</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {activeVariants.map((v) => {
                        const isSelected = selectedVariant?.id === v.id;
                        return (
                          <tr
                            key={v.id}
                            onClick={() => selectVariant(v)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#FFF7ED] font-semibold' : 'hover:bg-[#F8FAFC]'
                            }`}
                          >
                            {showTableSizeCol && (
                              <td className="px-3 py-2 text-[#0F172A]">{v.size || '-'}</td>
                            )}
                            {showTableColourCol && (
                              <td className="px-3 py-2 text-[#0F172A]">
                                {v.colour ? (
                                  <span className="inline-flex items-center gap-1.5">
                                    <ColourDot colour={v.colour} size="xs" />
                                    <span>{v.colour}</span>
                                  </span>
                                ) : (
                                  '-'
                                )}
                              </td>
                            )}
                            {!showTableSizeCol && !showTableColourCol && (
                              <td className="px-3 py-2 text-[#0F172A]">{v.label}</td>
                            )}
                            <td className="px-3 py-2 text-right tabular-nums text-[#0F172A]">
                              {v.price !== null ? formatINR(v.price) : 'Price on request'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Primary & WhatsApp CTAs */}
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => openQuoteModal({ id: product.id, label: quoteLabel })}
                className="inline-flex h-10 flex-1 items-center justify-center rounded-[8px] bg-[#EA580C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#C2410C]"
              >
                Get Quote
              </button>

              <a
                href={buildWhatsAppUrl(whatsappPhone, productWhatsAppMessage)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[8px] bg-[#16A34A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#15803D]"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Enquiry
              </a>
            </div>

            {/* Bordered Spec Table */}
            {specsEntries.length > 0 && (
              <div className="mt-6 border-t border-[#E2E8F0] pt-5">
                <h2 className="font-['Poppins'] text-sm font-bold text-[#0F172A]">
                  Specifications
                </h2>
                <dl className="mt-2.5 divide-y divide-[#E2E8F0] rounded-[8px] border border-[#E2E8F0] text-sm">
                  {specsEntries.map(([key, val]) => (
                    <div key={key} className="grid grid-cols-3 gap-2 px-3.5 py-2.5">
                      <dt className="font-medium text-[#64748B]">{key}</dt>
                      <dd className="col-span-2 font-medium text-[#0F172A]">
                        {val === null ? '-' : String(val)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>

        {/* Description below split */}
        {product.description && (
          <section className="mt-10 rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-[0_2px_8px_rgba(15,23,42,0.04)]">
            <h2 className="font-['Poppins'] text-lg font-bold text-[#0F172A]">Description</h2>
            <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-[#475569]">
              {product.description}
            </p>
          </section>
        )}

        {/* Related Products (4-column) */}
        {product.relatedProducts && product.relatedProducts.length > 0 && (
          <section className="mt-12">
            <h2 className="font-['Poppins'] text-[24px] font-bold text-[#0F172A]">
              Related Products
            </h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {product.relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  onQuote={(p) => openQuoteModal({ id: p.id, label: p.name })}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {activeImage && (
        <Modal
          open={zoomOpen}
          onClose={() => setZoomOpen(false)}
          title={product.name}
          maxWidthClass="max-w-4xl"
        >
          <img
            src={cld(activeImage, 1400)}
            alt={product.name}
            className="mx-auto max-h-[75vh] w-auto object-contain"
          />
        </Modal>
      )}
    </>
  );
}
