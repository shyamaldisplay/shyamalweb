import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Package } from 'lucide-react';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import { apiGet } from '../../lib/api';
import { cld } from '../../lib/cloudinary';
import { formatINR } from '../../lib/money';
import { queryKeys } from '../../lib/queryKeys';
import { PUBLIC_STALE_TIME_MS } from '../../hooks/usePublicData';
import { getColours, getSizes, priceSummary } from '../../lib/variants';
import { ColourDot } from '../ui/ColourDot';
import type { Product } from '../../types';

interface ProductCardProps {
  product: Product;
  onQuote?: (product: Product) => void;
}

export function ProductCard({ product, onQuote }: ProductCardProps) {
  const queryClient = useQueryClient();
  const thumb = product.images?.[0]?.url;
  const variants = product.variants ?? [];

  const sizes =
    Array.isArray(product.sizes) && variants.length === 0
      ? product.sizes
      : getSizes(variants);
  const colours =
    Array.isArray(product.colours) && variants.length === 0
      ? product.colours
      : getColours(variants);

  const summary = priceSummary(variants);

  const displayPrice =
    variants.length > 0
      ? summary.hasPrice && summary.from !== null
        ? {
            amount: summary.from,
            isFrom: !summary.allSame || summary.hasUnpriced,
          }
        : null
      : product.hasPrice && product.priceFrom !== null && product.priceFrom !== undefined
        ? {
            amount: product.priceFrom,
            isFrom: product.priceAllSame !== undefined ? !product.priceAllSame || Boolean(product.hasUnpriced) : true,
          }
        : null;

  const sizeLine =
    sizes.length === 1
      ? `Size: ${sizes[0]}`
      : sizes.length > 1
        ? `Sizes: ${sizes.slice(0, 3).join(', ')}${sizes.length > 3 ? `, +${sizes.length - 3} more` : ''}`
        : null;

  const prefetchDetail = () => {
    if (!product.slug || product.slug === 'preview') return;
    void queryClient.prefetchQuery({
      queryKey: queryKeys.public.product(product.slug),
      queryFn: () => apiGet<Product>(`/public/products/${product.slug}`),
      staleTime: PUBLIC_STALE_TIME_MS,
    });
  };

  return (
    <article
      onMouseEnter={prefetchDetail}
      onFocus={prefetchDetail}
      className="group flex h-full flex-col overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-shadow duration-200 hover:shadow-[0_10px_24px_rgba(15,23,42,0.08)]"
    >
      <Link
        to={`/product/${product.slug}`}
        className="relative block h-[180px] overflow-hidden bg-[#F1F5F9]"
      >
        {thumb ? (
          <img
            src={cld(thumb, 400)}
            alt={product.name}
            width={400}
            height={180}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#94A3B8]">
            <Package className="h-10 w-10" />
          </div>
        )}
        {product.isFeatured && (
          <span className="absolute left-3 top-3 rounded-full bg-[#EA580C] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
            Featured
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {product.category && (
          <Link
            to={`/category/${product.category.slug}`}
            className="text-[11px] font-semibold uppercase tracking-wide text-[#1D4ED8] hover:underline"
          >
            {product.category.name}
          </Link>
        )}

        <Link to={`/product/${product.slug}`} className="mt-1">
          <h3 className="line-clamp-2 font-['Poppins'] text-[15px] font-semibold leading-snug text-[#0F172A] transition-colors group-hover:text-[#EA580C]">
            {product.name}
          </h3>
        </Link>

        {/* Attribute block: reserved height so grid rows align cleanly */}
        <div className="mt-2 min-h-[42px] space-y-1.5">
          {sizeLine && (
            <p className="line-clamp-1 text-xs text-[#64748B]" title={sizes.join(', ')}>
              {sizeLine}
            </p>
          )}

          {colours.length === 1 && (
            <div className="flex items-center gap-1.5">
              <ColourDot colour={colours[0]} size="sm" />
              <span className="truncate text-xs text-[#64748B]">{colours[0]}</span>
            </div>
          )}

          {colours.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {colours.slice(0, 5).map((c) => (
                <ColourDot key={c} colour={c} size="sm" showLabelIfUnknown />
              ))}
              {colours.length > 5 && (
                <span className="text-[11px] font-medium text-[#64748B]">
                  +{colours.length - 5}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="mt-auto pt-3">
          {displayPrice ? (
            <div className="flex items-baseline gap-1.5">
              <p className="text-base font-bold text-[#0F172A] tabular-nums">
                {displayPrice.isFrom ? 'From ' : ''}
                {formatINR(displayPrice.amount)}
              </p>
              <span className="text-[11px] font-medium text-[#64748B]">Incl. GST</span>
            </div>
          ) : (
            <p className="text-sm font-semibold text-[#64748B]">Price on request</p>
          )}

          <div className="mt-3 flex items-center gap-2">
            <Link
              to={`/product/${product.slug}`}
              className="inline-flex h-10 flex-1 items-center justify-center rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
            >
              View Details
            </Link>
            {onQuote && (
              <button
                type="button"
                onClick={() => onQuote(product)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[8px] bg-[#16A34A] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#15803D]"
              >
                <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
                <span>WhatsApp</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
