import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Image as ImageIcon,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  apiDelete,
  apiGet,
  apiGetEnvelope,
  apiPatch,
  apiPost,
  extractApiError,
} from '../../lib/api';
import { getBannerCtaLabel } from '../../lib/banners';
import { cld } from '../../lib/cloudinary';
import { queryKeys } from '../../lib/queryKeys';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Drawer } from '../../components/ui/Drawer';
import { FormField } from '../../components/ui/FormField';
import { ImageUploader } from '../../components/ui/ImageUploader';
import { StatusChip } from '../../components/ui/StatusChip';
import type { Banner, Category, Product, ProductImage } from '../../types';

const bannerSchema = z.object({
  title: z.string().trim().max(200).optional(),
  subtitle: z.string().trim().max(300).optional(),
  linkUrl: z.string().trim().max(500).optional(),
  isActive: z.boolean(),
});

type BannerFormValues = z.infer<typeof bannerSchema>;

const STATIC_LINK_OPTIONS = [
  { label: 'All Products', path: '/products', group: 'Pages' },
  { label: 'Contact & Quote', path: '/contact', group: 'Pages' },
  { label: 'About Us', path: '/about', group: 'Pages' },
] as const;

interface BannerLinkPickerProps {
  value: string;
  onChange: (val: string) => void;
  categories: Category[];
  drawerOpen: boolean;
}

function BannerLinkPicker({ value, onChange, categories, drawerOpen }: BannerLinkPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 200);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    const onDocMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  const productsQuery = useQuery({
    queryKey: queryKeys.admin.products({ q: debouncedSearch || undefined, limit: 50, source: 'banner-link' }),
    queryFn: () =>
      apiGetEnvelope<Product[]>('/admin/products', {
        q: debouncedSearch || undefined,
        limit: 50,
      }),
    enabled: drawerOpen,
    staleTime: 30_000,
  });

  const products = useMemo(() => productsQuery.data?.data ?? [], [productsQuery.data]);

  const qLower = search.trim().toLowerCase();

  const filteredPages = useMemo(
    () =>
      STATIC_LINK_OPTIONS.filter(
        (p) => !qLower || p.label.toLowerCase().includes(qLower) || p.path.includes(qLower)
      ),
    [qLower]
  );

  const filteredCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          !qLower ||
          c.name.toLowerCase().includes(qLower) ||
          c.slug.toLowerCase().includes(qLower)
      ),
    [categories, qLower]
  );

  const filteredProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          !qLower ||
          p.name.toLowerCase().includes(qLower) ||
          p.slug.toLowerCase().includes(qLower)
      ),
    [products, qLower]
  );

  const selectedLabel = useMemo(() => {
    if (!value) return '';
    const pageMatch = STATIC_LINK_OPTIONS.find((p) => p.path === value);
    if (pageMatch) return `${pageMatch.label} (${pageMatch.path})`;
    const catMatch = categories.find((c) => `/category/${c.slug}` === value);
    if (catMatch) return `Category: ${catMatch.name}`;
    const prodMatch = products.find((p) => `/product/${p.slug}` === value);
    if (prodMatch) return `Product: ${prodMatch.name}`;
    return value;
  }, [value, categories, products]);

  const trimmedSearch = search.trim();
  const canUseCustomUrl =
    (trimmedSearch.startsWith('/') ||
      trimmedSearch.startsWith('https://') ||
      trimmedSearch.startsWith('http://')) &&
    !STATIC_LINK_OPTIONS.some((p) => p.path === trimmedSearch) &&
    !categories.some((c) => `/category/${c.slug}` === trimmedSearch) &&
    !products.some((p) => `/product/${p.slug}` === trimmedSearch);

  const pickOption = (nextVal: string) => {
    onChange(nextVal);
    setOpen(false);
    setSearch('');
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          id="ban-link"
          aria-expanded={open}
          aria-label="Select banner destination link"
          onClick={() => setOpen((v) => !v)}
          className="flex h-[38px] w-full items-center justify-between gap-2 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-left text-sm text-[#0F172A] transition-colors hover:border-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Link2 className="h-4 w-4 shrink-0 text-[#64748B]" />
            {value ? (
              <span className="truncate font-medium text-[#0F172A]">{selectedLabel}</span>
            ) : (
              <span className="truncate text-[#94A3B8]">
                Select a page, category, or product...
              </span>
            )}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {value && (
          <button
            type="button"
            onClick={() => pickOption('')}
            aria-label="Clear banner link"
            title="Clear link"
            className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[8px] border border-[#CBD5E1] bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#DC2626]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-[10px] border border-[#CBD5E1] bg-white shadow-lg">
          <div className="border-b border-[#E2E8F0] p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                ref={searchInputRef}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pages, categories, products, or type /custom-url..."
                aria-label="Search destination link"
                className="h-8 w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] pl-8 pr-2.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-1.5 text-xs">
            {value && (
              <button
                type="button"
                onClick={() => pickOption('')}
                className="mb-1 flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left text-[#DC2626] hover:bg-red-50"
              >
                <span>No link (hide Explore button)</span>
              </button>
            )}

            {filteredPages.length > 0 && (
              <div className="mb-1.5">
                <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Pages
                </p>
                {filteredPages.map((opt) => {
                  const active = value === opt.path;
                  return (
                    <button
                      key={opt.path}
                      type="button"
                      onClick={() => pickOption(opt.path)}
                      className={`flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left ${
                        active
                          ? 'bg-[#EFF6FF] font-semibold text-[#2563EB]'
                          : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                        {opt.path}
                        {active && <Check className="h-3.5 w-3.5 text-[#2563EB]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {filteredCategories.length > 0 && (
              <div className="mb-1.5">
                <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Categories
                </p>
                {filteredCategories.map((cat) => {
                  const target = `/category/${cat.slug}`;
                  const active = value === target;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => pickOption(target)}
                      className={`flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-1.5 text-left ${
                        active
                          ? 'bg-[#EFF6FF] font-semibold text-[#2563EB]'
                          : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-[#64748B]">
                        {!cat.isActive && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">
                            Inactive
                          </span>
                        )}
                        {target}
                        {active && <Check className="h-3.5 w-3.5 text-[#2563EB]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {filteredProducts.length > 0 && (
              <div className="mb-1.5">
                <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Products
                </p>
                {filteredProducts.map((prod) => {
                  const target = `/product/${prod.slug}`;
                  const active = value === target;
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => pickOption(target)}
                      className={`flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-1.5 text-left ${
                        active
                          ? 'bg-[#EFF6FF] font-semibold text-[#2563EB]'
                          : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <span className="min-w-0 truncate">
                        {prod.name}
                        {prod.category?.name && (
                          <span className="ml-1.5 text-[11px] font-normal text-[#64748B]">
                            · {prod.category.name}
                          </span>
                        )}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-[#64748B]">
                        {!prod.isActive && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">
                            Inactive
                          </span>
                        )}
                        {active && <Check className="h-3.5 w-3.5 text-[#2563EB]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {canUseCustomUrl && (
              <button
                type="button"
                onClick={() => pickOption(trimmedSearch)}
                className="mt-1 flex w-full items-center justify-between rounded-[6px] border border-dashed border-[#CBD5E1] px-2.5 py-2 text-left font-medium text-[#2563EB] hover:bg-[#EFF6FF]"
              >
                <span className="truncate">Use custom URL: {trimmedSearch}</span>
              </button>
            )}

            {filteredPages.length === 0 &&
              filteredCategories.length === 0 &&
              filteredProducts.length === 0 &&
              !canUseCustomUrl && (
                <p className="px-2.5 py-4 text-center text-xs text-[#64748B]">
                  {productsQuery.isFetching
                    ? 'Searching products...'
                    : 'No matching page, category, or product found.'}
                </p>
              )}
          </div>
        </div>
      )}
    </div>
  );
}

export function BannersPage() {
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [deleting, setDeleting] = useState<Banner | null>(null);
  const [images, setImages] = useState<ProductImage[]>([]);

  const bannersQuery = useQuery({
    queryKey: queryKeys.admin.banners,
    queryFn: () => apiGet<Banner[]>('/admin/banners'),
  });

  const categoriesQuery = useQuery({
    queryKey: queryKeys.admin.categories,
    queryFn: () => apiGet<Category[]>('/admin/categories'),
  });

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BannerFormValues>({
    resolver: zodResolver(bannerSchema),
    defaultValues: { title: '', subtitle: '', linkUrl: '', isActive: true },
  });

  const [watchedTitle, watchedSubtitle, watchedLinkUrl] = useWatch({
    control,
    name: ['title', 'subtitle', 'linkUrl'],
  });
  const previewCta = getBannerCtaLabel(watchedLinkUrl);

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.banners });
    void queryClient.invalidateQueries({ queryKey: queryKeys.public.banners });
  };

  const openCreate = () => {
    setEditing(null);
    setImages([]);
    reset({ title: '', subtitle: '', linkUrl: '', isActive: true });
    setDrawerOpen(true);
  };

  const openEdit = (banner: Banner) => {
    setEditing(banner);
    setImages([{ url: banner.imageUrl, publicId: banner.publicId || '' }]);
    reset({
      title: banner.title ?? '',
      subtitle: banner.subtitle ?? '',
      linkUrl: banner.linkUrl ?? '',
      isActive: banner.isActive,
    });
    setDrawerOpen(true);
  };

  const onSubmit = async (values: BannerFormValues) => {
    if (images.length === 0) {
      toast.error('Please upload a banner image');
      return;
    }
    const img = images[0];
    const payload = {
      title: values.title || null,
      subtitle: values.subtitle || null,
      linkUrl: values.linkUrl || null,
      imageUrl: img.url,
      publicId: img.publicId || null,
      isActive: values.isActive,
    };

    try {
      if (editing) {
        await apiPatch(`/admin/banners/${editing.id}`, payload);
        toast.success('Banner updated');
      } else {
        await apiPost('/admin/banners', payload);
        toast.success('Banner created');
      }
      setDrawerOpen(false);
      invalidateAll();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save banner').message);
    }
  };

  const toggleMutation = useMutation({
    mutationFn: (id: string) => apiPatch(`/admin/banners/${id}/toggle`),
    onSuccess: () => {
      toast.success('Banner visibility updated');
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/admin/banners/${id}`),
    onSuccess: () => {
      toast.success('Banner deleted');
      setDeleting(null);
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const reorderMutation = useMutation({
    mutationFn: (order: Array<{ id: string; sortOrder: number }>) =>
      apiPatch('/admin/banners/reorder', order),
    onSuccess: () => {
      toast.success('Banner order saved');
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const banners = bannersQuery.data ?? [];

  const moveBanner = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= banners.length) return;
    const copy = [...banners];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    reorderMutation.mutate(copy.map((b, i) => ({ id: b.id, sortOrder: i })));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#64748B]">
          Slides for the homepage hero banner slider. Active slides rotate automatically in this order.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" />
          Add Banner
        </button>
      </div>

      {bannersQuery.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-56 animate-pulse rounded-[10px] bg-white" />
          <div className="h-56 animate-pulse rounded-[10px] bg-white" />
        </div>
      ) : banners.length === 0 ? (
        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-12 text-center">
          <ImageIcon className="mx-auto h-9 w-9 text-[#94A3B8]" />
          <p className="mt-3 text-sm font-semibold text-[#0F172A]">No banners yet</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Without banners, the public homepage displays a branded fallback hero.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white"
          >
            <Plus className="h-4 w-4" />
            Add your first banner
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {banners.map((banner, idx) => (
            <div
              key={banner.id}
              className="overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="relative aspect-[16/7] bg-white">
                <img
                  src={cld(banner.imageUrl, 800)}
                  alt={banner.title || 'Banner'}
                  className="h-full w-full object-cover object-right"
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F172A] shadow-sm">
                  Slide #{idx + 1}
                </span>
                <div className="absolute right-3 top-3">
                  <button type="button" onClick={() => toggleMutation.mutate(banner.id)}>
                    <StatusChip status={banner.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#0F172A]">
                    {banner.title || '(No title)'}
                  </p>
                  <p className="truncate text-xs text-[#64748B]">
                    {banner.subtitle || banner.linkUrl || 'No subtitle'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveBanner(idx, -1)}
                    aria-label="Move up"
                    className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === banners.length - 1}
                    onClick={() => moveBanner(idx, 1)}
                    aria-label="Move down"
                    className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(banner)}
                    aria-label="Edit banner"
                    className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(banner)}
                    aria-label="Delete banner"
                    className="rounded p-1.5 text-[#DC2626] hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? 'Edit Banner' : 'New Banner'}
        widthClass="max-w-xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Banner Image" required>
            <ImageUploader
              folder="banners"
              maxFiles={1}
              value={images}
              onChange={setImages}
            />
            <p className="mt-1.5 text-xs text-[#64748B]">
              Recommended size 1600x700 px. Keep the product on the right and the left side plain, because the title and subtitle appear on the left.
            </p>
          </FormField>

          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Live Preview (Homepage Desktop)
            </p>
            <div className="relative aspect-[16/7] w-full overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white shadow-sm">
              {images[0]?.url ? (
                <img
                  src={cld(images[0].url, 800)}
                  alt={watchedTitle || 'Banner preview'}
                  className="absolute inset-0 h-full w-full object-cover object-right"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-end bg-[#F8FAFC] pr-8 text-xs text-[#94A3B8]">
                  Upload a banner image to preview
                </div>
              )}

              {(watchedTitle || watchedSubtitle || previewCta) && (
                <div className="relative z-10 flex h-full max-w-[46%] flex-col justify-center px-5 py-4">
                  {watchedTitle && (
                    <p className="font-['Poppins'] text-base font-bold leading-tight text-[#0F172A] sm:text-lg">
                      {watchedTitle}
                    </p>
                  )}
                  {watchedSubtitle && (
                    <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#64748B]">
                      {watchedSubtitle}
                    </p>
                  )}
                  {previewCta && (
                    <div className="mt-2.5">
                      <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#EA580C] px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                        {previewCta}
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <FormField label="Title" htmlFor="ban-title" error={errors.title?.message}>
            <input
              id="ban-title"
              type="text"
              placeholder="e.g. Custom Gazebo Tents & Outdoor Displays"
              className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
              {...register('title')}
            />
          </FormField>

          <FormField label="Subtitle" htmlFor="ban-sub" error={errors.subtitle?.message}>
            <input
              id="ban-sub"
              type="text"
              placeholder="Optional supporting text"
              className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
              {...register('subtitle')}
            />
          </FormField>

          <FormField label="Link Destination (Optional)" htmlFor="ban-link" error={errors.linkUrl?.message}>
            <Controller
              control={control}
              name="linkUrl"
              render={({ field }) => (
                <BannerLinkPicker
                  key={editing?.id ?? (drawerOpen ? 'open' : 'closed')}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  categories={categoriesQuery.data ?? []}
                  drawerOpen={drawerOpen}
                />
              )}
            />
          </FormField>

          <label className="flex items-center gap-2 text-sm text-[#0F172A]">
            <input type="checkbox" className="h-4 w-4 rounded" {...register('isActive')} />
            Active on homepage
          </label>

          <div className="flex justify-end gap-2 pt-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="h-[38px] rounded-[8px] border border-[#CBD5E1] px-4 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-[38px] rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : editing ? 'Save Banner' : 'Create Banner'}
            </button>
          </div>
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Banner"
        description="Are you sure you want to delete this banner? Its image will also be removed from Cloudinary."
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
