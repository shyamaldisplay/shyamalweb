import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Grid3X3,
  Loader2,
  Plus,
  Sparkles,
  Table as TableIcon,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useUnsavedWarning } from '../../hooks/useUnsavedWarning';
import { apiGet, apiPatch, apiPost, extractApiError } from '../../lib/api';
import { queryKeys } from '../../lib/queryKeys';
import { formatVariantDisplayLabel, getColours, getSizes } from '../../lib/variants';
import { ProductCard } from '../../components/public/ProductCard';
import { ColourDot } from '../../components/ui/ColourDot';
import { FormField } from '../../components/ui/FormField';
import { ImageUploader } from '../../components/ui/ImageUploader';
import type {
  BusinessSettings,
  Category,
  Product,
  ProductImage,
  ProductVariant,
} from '../../types';

const productSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(200),
  categoryId: z.string().trim().min(1, 'Category is required'),
  description: z.string().trim().max(5000).optional(),
  unit: z.string().trim().min(1, 'Unit is required').max(30),
  hsnCode: z.string().trim().max(20).optional(),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  regenerateSlug: z.boolean().optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;

interface SpecRow {
  key: string;
  value: string;
}

interface VariantDraft {
  id?: string;
  label: string;
  size: string;
  colour: string;
  sku: string;
  price: number | null;
  priceText: string;
  priceNote: string;
  isActive: boolean;
  showMore?: boolean;
}

function parseWholeRupees(raw: string): { valid: boolean; paise: number | null; error?: string } {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { valid: true, paise: null };
  }
  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      paise: null,
      error: 'Enter a whole rupee number ≥ 0 or leave empty',
    };
  }
  return { valid: true, paise: Number(trimmed) * 100 };
}

function comboKey(size: string, colour: string): string {
  return `${size.trim().toLowerCase()}||${colour.trim().toLowerCase()}`;
}

function paiseToWholeRupeeText(paise: number | null): string {
  if (paise === null || paise === undefined) return '';
  return String(Math.round(paise / 100));
}

function TagInput({
  id,
  label,
  placeholder,
  tags,
  inputValue,
  onInputChange,
  onAddTag,
  onRemoveTag,
}: {
  id: string;
  label: string;
  placeholder: string;
  tags: string[];
  inputValue: string;
  onInputChange: (val: string) => void;
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
}) {
  const commit = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    onAddTag(trimmed);
    onInputChange('');
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-[#475569]">
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 py-1.5 focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/20">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-[6px] bg-[#EFF6FF] px-2 py-0.5 text-xs font-medium text-[#1D4ED8]"
          >
            {tag}
            <button
              type="button"
              onClick={() => onRemoveTag(tag)}
              aria-label={`Remove ${tag}`}
              className="text-[#1D4ED8]/70 hover:text-[#1D4ED8]"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          value={inputValue}
          placeholder={tags.length === 0 ? placeholder : 'Type & press Enter...'}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              commit();
            } else if (e.key === 'Backspace' && inputValue === '' && tags.length > 0) {
              onRemoveTag(tags[tags.length - 1]);
            }
          }}
          className="h-7 min-w-[140px] flex-1 bg-transparent text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
        />
        {inputValue.trim() && (
          <button
            type="button"
            onClick={commit}
            className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-[#0F172A] hover:bg-slate-200"
          >
            Add
          </button>
        )}
      </div>
    </div>
  );
}

export function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [images, setImages] = useState<ProductImage[]>([]);
  const [specs, setSpecs] = useState<SpecRow[]>([]);
  const [variants, setVariants] = useState<VariantDraft[]>([
    {
      label: 'Standard',
      size: '',
      colour: '',
      sku: '',
      price: null,
      priceText: '',
      priceNote: '',
      isActive: true,
    },
  ]);
  const [extraDirty, setExtraDirty] = useState(false);

  const [variantTab, setVariantTab] = useState<'table' | 'grid'>('table');
  const [sizeTags, setSizeTags] = useState<string[]>([]);
  const [colourTags, setColourTags] = useState<string[]>([]);
  const [sizeTagInput, setSizeTagInput] = useState('');
  const [colourTagInput, setColourTagInput] = useState('');
  const [genMessage, setGenMessage] = useState<string | null>(null);
  const [applyAllPriceText, setApplyAllPriceText] = useState('');
  const [savingBulkPrices, setSavingBulkPrices] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: queryKeys.admin.categories,
    queryFn: () => apiGet<Category[]>('/admin/categories'),
  });

  const productQuery = useQuery({
    queryKey: queryKeys.admin.product(id || ''),
    queryFn: () => apiGet<Product>(`/admin/products/${id}`),
    enabled: isEdit,
  });

  const settingsQuery = useQuery({
    queryKey: queryKeys.admin.settings,
    queryFn: () => apiGet<BusinessSettings | null>('/admin/settings'),
  });
  const businessGstRate = settingsQuery.data?.gstRate ?? 18;

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema) as never,
    defaultValues: {
      name: '',
      categoryId: '',
      description: '',
      unit: 'pcs',
      hsnCode: '',
      isActive: true,
      isFeatured: false,
      regenerateSlug: false,
    },
  });

  useUnsavedWarning(isDirty || extraDirty);

  useEffect(() => {
    const p = productQuery.data;
    if (!p) return;

    reset({
      name: p.name,
      categoryId: p.categoryId,
      description: p.description ?? '',
      unit: p.unit,
      hsnCode: p.hsnCode ?? '',
      isActive: p.isActive,
      isFeatured: p.isFeatured,
      regenerateSlug: false,
    });
    setImages(Array.isArray(p.images) ? p.images : []);
    setSpecs(
      p.specs
        ? Object.entries(p.specs).map(([key, val]) => ({
            key,
            value: val === null ? '' : String(val),
          }))
        : []
    );
    setVariants(
      p.variants.map((v) => ({
        id: v.id,
        label: v.label,
        size: v.size ?? '',
        colour: v.colour ?? '',
        sku: v.sku ?? '',
        price: v.price,
        priceText: paiseToWholeRupeeText(v.price),
        priceNote: v.priceNote ?? '',
        isActive: v.isActive,
      }))
    );
    setExtraDirty(false);
  }, [productQuery.data, reset]);

  const [watchedName, watchedCatId, watchedFeatured, watchedUnit] = useWatch({
    control,
    name: ['name', 'categoryId', 'isFeatured', 'unit'],
  });
  const watchedCategory = (categoriesQuery.data ?? []).find((c) => c.id === watchedCatId);

  const duplicateIndices = useMemo(() => {
    const map = new Map<string, number[]>();
    variants.forEach((v, idx) => {
      const k = comboKey(v.size, v.colour);
      const list = map.get(k) ?? [];
      list.push(idx);
      map.set(k, list);
    });
    const dupes = new Set<number>();
    for (const idxs of map.values()) {
      if (idxs.length > 1) {
        for (const i of idxs) dupes.add(i);
      }
    }
    return dupes;
  }, [variants]);

  const priceValidationByIndex = useMemo(
    () => variants.map((v) => parseWholeRupees(v.priceText)),
    [variants]
  );

  const previewProduct: Product = useMemo(() => {
    const mappedVariants: ProductVariant[] = variants.map((v, idx) => ({
      id: v.id || `preview-${idx}`,
      productId: id || 'preview',
      label: v.label.trim() || formatVariantDisplayLabel(v.size, v.colour),
      size: v.size.trim() || null,
      colour: v.colour.trim() || null,
      sku: v.sku.trim() || null,
      price: parseWholeRupees(v.priceText).valid ? parseWholeRupees(v.priceText).paise : v.price,
      priceNote: v.priceNote.trim() || null,
      isActive: v.isActive,
      sortOrder: idx,
      createdAt: '',
      updatedAt: '',
    }));

    return {
      id: id || 'preview',
      name: watchedName?.trim() || 'Product Name',
      slug: 'preview',
      description: null,
      categoryId: watchedCatId || 'cat',
      category: watchedCategory
        ? { id: watchedCategory.id, name: watchedCategory.name, slug: watchedCategory.slug }
        : { id: 'cat', name: 'Category', slug: 'category' },
      images,
      specs: null,
      hsnCode: null,
      unit: watchedUnit || 'pcs',
      isFeatured: Boolean(watchedFeatured),
      isActive: true,
      sortOrder: 0,
      variants: mappedVariants,
      createdAt: '',
      updatedAt: '',
    };
  }, [variants, id, watchedName, watchedCatId, watchedCategory, images, watchedUnit, watchedFeatured]);

  const gridSizes = useMemo(
    () => getSizes(previewProduct.variants.map((v) => ({ ...v, isActive: true }))),
    [previewProduct.variants]
  );
  const gridColours = useMemo(
    () => getColours(previewProduct.variants.map((v) => ({ ...v, isActive: true }))),
    [previewProduct.variants]
  );
  const hasMatrix = gridSizes.length > 0 && gridColours.length > 0;

  const updateVariantField = (idx: number, patch: Partial<VariantDraft>) => {
    setVariants((prev) => {
      const copy = [...prev];
      const current = copy[idx];
      const next: VariantDraft = { ...current, ...patch };

      if (patch.size !== undefined || patch.colour !== undefined) {
        const prevAuto = formatVariantDisplayLabel(current.size, current.colour, '');
        const shouldAuto = !current.label.trim() || current.label.trim() === prevAuto;
        if (shouldAuto) {
          next.label = formatVariantDisplayLabel(next.size, next.colour, current.label);
        }
      }

      copy[idx] = next;
      return copy;
    });
    setExtraDirty(true);
  };

  const handlePriceTextChange = (idx: number, raw: string) => {
    const parsed = parseWholeRupees(raw);
    updateVariantField(idx, {
      priceText: raw,
      price: parsed.valid ? parsed.paise : variants[idx]?.price ?? null,
    });
  };

  const handleQuickGenerate = () => {
    const finalSizes = [...sizeTags];
    if (sizeTagInput.trim() && !finalSizes.includes(sizeTagInput.trim())) {
      finalSizes.push(sizeTagInput.trim());
      setSizeTags(finalSizes);
      setSizeTagInput('');
    }

    const finalColours = [...colourTags];
    if (colourTagInput.trim() && !finalColours.includes(colourTagInput.trim())) {
      finalColours.push(colourTagInput.trim());
      setColourTags(finalColours);
      setColourTagInput('');
    }

    if (finalSizes.length === 0 && finalColours.length === 0) {
      toast.error('Enter at least one Size or Colour to generate combinations');
      return;
    }

    const desired: Array<{ size: string; colour: string }> = [];
    if (finalSizes.length > 0 && finalColours.length > 0) {
      for (const s of finalSizes) {
        for (const c of finalColours) {
          desired.push({ size: s, colour: c });
        }
      }
    } else if (finalSizes.length > 0) {
      for (const s of finalSizes) desired.push({ size: s, colour: '' });
    } else {
      for (const c of finalColours) desired.push({ size: '', colour: c });
    }

    const existingKeys = new Set(variants.map((v) => comboKey(v.size, v.colour)));
    const toAdd: VariantDraft[] = [];
    let skipped = 0;

    for (const d of desired) {
      const k = comboKey(d.size, d.colour);
      if (existingKeys.has(k)) {
        skipped += 1;
        continue;
      }
      existingKeys.add(k);
      toAdd.push({
        label: formatVariantDisplayLabel(d.size, d.colour),
        size: d.size,
        colour: d.colour,
        sku: '',
        price: null,
        priceText: '',
        priceNote: '',
        isActive: true,
      });
    }

    if (toAdd.length > 0) {
      setVariants((prev) => [...prev, ...toAdd]);
      setExtraDirty(true);
    }

    const msg = `Added ${toAdd.length} combination${toAdd.length === 1 ? '' : 's'}${
      skipped > 0 ? ` (${skipped} already existed)` : ''
    }.`;
    setGenMessage(msg);
    toast.success(msg);
  };

  const handleApplySamePrice = () => {
    const parsed = parseWholeRupees(applyAllPriceText);
    if (!parsed.valid) {
      toast.error(parsed.error || 'Invalid price');
      return;
    }
    const nextText = paiseToWholeRupeeText(parsed.paise);
    setVariants((prev) =>
      prev.map((v) =>
        v.size.trim() && v.colour.trim()
          ? { ...v, price: parsed.paise, priceText: nextText }
          : v
      )
    );
    setExtraDirty(true);
    toast.success(
      parsed.paise === null
        ? 'Cleared prices for all grid cells'
        : `Applied ₹${nextText} to all grid cells`
    );
  };

  const canSavePricesOnly =
    isEdit &&
    !isDirty &&
    variants.length > 0 &&
    variants.every((v) => Boolean(v.id)) &&
    priceValidationByIndex.every((p) => p.valid);

  const handleSaveGridPricesOnly = async () => {
    if (!canSavePricesOnly) return;
    setSavingBulkPrices(true);
    try {
      const payload = variants.map((v, idx) => ({
        id: v.id!,
        price: priceValidationByIndex[idx].paise,
      }));
      await apiPatch('/admin/variants/bulk-price', payload);
      toast.success('Variant prices saved');
      setExtraDirty(false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.products() });
      if (id) void queryClient.invalidateQueries({ queryKey: queryKeys.admin.product(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.public.all });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update prices').message);
    } finally {
      setSavingBulkPrices(false);
    }
  };

  const onSubmit = async (values: ProductFormValues) => {
    if (duplicateIndices.size > 0) {
      toast.error('Remove duplicate Size + Colour combinations before saving');
      return;
    }
    for (let i = 0; i < variants.length; i += 1) {
      if (!variants[i].label.trim()) {
        toast.error(`Variant row #${i + 1} requires a label`);
        return;
      }
      if (!priceValidationByIndex[i].valid) {
        toast.error(`Variant row #${i + 1}: ${priceValidationByIndex[i].error}`);
        return;
      }
    }

    const specsRecord: Record<string, string> = {};
    for (const row of specs) {
      const k = row.key.trim();
      if (k) specsRecord[k] = row.value.trim();
    }

    const payload = {
      name: values.name,
      categoryId: values.categoryId,
      description: values.description || null,
      unit: values.unit,
      hsnCode: values.hsnCode || null,
      isActive: values.isActive,
      isFeatured: values.isFeatured,
      images,
      specs: Object.keys(specsRecord).length > 0 ? specsRecord : null,
      variants: variants.map((v, idx) => ({
        ...(v.id ? { id: v.id } : {}),
        label: v.label.trim(),
        size: v.size.trim() || null,
        colour: v.colour.trim() || null,
        sku: v.sku.trim() || null,
        price: priceValidationByIndex[idx].paise,
        priceNote: v.priceNote.trim() || null,
        isActive: v.isActive,
        sortOrder: idx,
      })),
      ...(isEdit ? { regenerateSlug: values.regenerateSlug } : {}),
    };

    try {
      if (isEdit && id) {
        await apiPatch(`/admin/products/${id}`, payload);
        toast.success('Product updated');
      } else {
        await apiPost('/admin/products', payload);
        toast.success('Product created');
      }
      setExtraDirty(false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.products() });
      if (id) void queryClient.invalidateQueries({ queryKey: queryKeys.admin.product(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.categories });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
      void queryClient.invalidateQueries({ queryKey: queryKeys.public.all });
      navigate('/admin/products');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save product').message);
    }
  };

  const moveVariant = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= variants.length) return;
    const copy = [...variants];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setVariants(copy);
    setExtraDirty(true);
  };

  if (isEdit && productQuery.isLoading) {
    return <div className="h-96 animate-pulse rounded-[10px] bg-white" />;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/admin/products"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Products
        </Link>
        <h2 className="text-base font-bold text-[#0F172A]">
          {isEdit ? 'Edit Product' : 'New Product'}
        </h2>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {/* Basic Info */}
          <section className="space-y-4 rounded-[10px] border border-[#E2E8F0] bg-white p-5">
            <h3 className="text-sm font-semibold text-[#0F172A]">Basic Details</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Product Name" htmlFor="prod-name" required error={errors.name?.message}>
                <input
                  id="prod-name"
                  type="text"
                  placeholder="e.g. Promotional Gazebo Tent"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...register('name')}
                />
              </FormField>

              <FormField label="Category" htmlFor="prod-cat" required error={errors.categoryId?.message}>
                <select
                  id="prod-cat"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm"
                  {...register('categoryId')}
                >
                  <option value="">Select category...</option>
                  {(categoriesQuery.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField label="Description" htmlFor="prod-desc" error={errors.description?.message}>
              <textarea
                id="prod-desc"
                rows={4}
                placeholder="Product features, material, print finish, usage..."
                className="w-full rounded-[8px] border border-[#CBD5E1] p-3 text-sm"
                {...register('description')}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Unit" htmlFor="prod-unit" required error={errors.unit?.message}>
                <input
                  id="prod-unit"
                  type="text"
                  placeholder="pcs / roll / litre"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...register('unit')}
                />
              </FormField>

              <FormField label="HSN Code" htmlFor="prod-hsn" error={errors.hsnCode?.message}>
                <input
                  id="prod-hsn"
                  type="text"
                  placeholder="e.g. 9405"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...register('hsnCode')}
                />
              </FormField>
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="flex items-center gap-2 text-sm text-[#0F172A]">
                <input type="checkbox" className="h-4 w-4 rounded" {...register('isActive')} />
                Active (visible on public site)
              </label>
              <label className="flex items-center gap-2 text-sm text-[#0F172A]">
                <input type="checkbox" className="h-4 w-4 rounded" {...register('isFeatured')} />
                Featured on Home
              </label>
              {isEdit && (
                <label className="flex items-center gap-2 text-xs text-[#64748B]">
                  <input type="checkbox" className="h-4 w-4 rounded" {...register('regenerateSlug')} />
                  Regenerate slug
                </label>
              )}
            </div>
          </section>

          {/* Images */}
          <section className="space-y-3 rounded-[10px] border border-[#E2E8F0] bg-white p-5">
            <h3 className="text-sm font-semibold text-[#0F172A]">Product Images</h3>
            <ImageUploader
              folder="products"
              maxFiles={8}
              value={images}
              onChange={(imgs) => {
                setImages(imgs);
                setExtraDirty(true);
              }}
            />
          </section>

          {/* Variants */}
          <section className="space-y-4 rounded-[10px] border border-[#E2E8F0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#0F172A]">Variants &amp; Pricing</h3>
                <p className="text-xs text-[#64748B]">
                  All prices are GST inclusive at the business GST rate (currently {businessGstRate}%). Leave price empty for &quot;Price on request&quot;.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setVariantTab('table')}
                    className={`inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1.5 font-medium transition-colors ${
                      variantTab === 'table'
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    <TableIcon className="h-3.5 w-3.5" />
                    Table
                  </button>
                  <button
                    type="button"
                    onClick={() => setVariantTab('grid')}
                    className={`inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1.5 font-medium transition-colors ${
                      variantTab === 'grid'
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    <Grid3X3 className="h-3.5 w-3.5" />
                    Price grid
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setVariants((prev) => [
                      ...prev,
                      {
                        label: '',
                        size: '',
                        colour: '',
                        sku: '',
                        price: null,
                        priceText: '',
                        priceNote: '',
                        isActive: true,
                      },
                    ]);
                    setExtraDirty(true);
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Variant
                </button>
              </div>
            </div>

            {/* Quick generate tool */}
            <div className="space-y-3 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                  <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
                  Quick generate combinations
                </p>
                {genMessage && <span className="text-xs font-medium text-[#16A34A]">{genMessage}</span>}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <TagInput
                  id="qg-sizes"
                  label="Sizes"
                  placeholder="e.g. 6.5x6.5 ft (press Enter)"
                  tags={sizeTags}
                  inputValue={sizeTagInput}
                  onInputChange={setSizeTagInput}
                  onAddTag={(tag) => {
                    if (!sizeTags.includes(tag)) setSizeTags((prev) => [...prev, tag]);
                  }}
                  onRemoveTag={(tag) => setSizeTags((prev) => prev.filter((t) => t !== tag))}
                />
                <TagInput
                  id="qg-colours"
                  label="Colours"
                  placeholder="e.g. Red (press Enter)"
                  tags={colourTags}
                  inputValue={colourTagInput}
                  onInputChange={setColourTagInput}
                  onAddTag={(tag) => {
                    if (!colourTags.includes(tag)) setColourTags((prev) => [...prev, tag]);
                  }}
                  onRemoveTag={(tag) => setColourTags((prev) => prev.filter((t) => t !== tag))}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-[#64748B]">
                  Adds missing size × colour rows without deleting or duplicating existing rows.
                </p>
                <button
                  type="button"
                  onClick={handleQuickGenerate}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#2563EB] px-3 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Generate combinations
                </button>
              </div>
            </div>

            {duplicateIndices.size > 0 && (
              <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
                Duplicate Size + Colour combinations detected. Each variant must have a unique Size + Colour combination.
              </div>
            )}

            {variantTab === 'table' ? (
              <div className="space-y-2.5">
                {variants.map((v, idx) => {
                  const priceCheck = priceValidationByIndex[idx];
                  const isDupe = duplicateIndices.has(idx);
                  return (
                    <div
                      key={v.id || `new-${idx}`}
                      className={`space-y-2 rounded-[8px] border p-3 ${
                        isDupe || !priceCheck.valid
                          ? 'border-red-300 bg-red-50/40'
                          : 'border-[#E2E8F0] bg-[#F8FAFC]'
                      }`}
                    >
                      <div className="grid gap-2.5 sm:grid-cols-12">
                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-[11px] font-medium text-[#64748B]">
                            Size
                          </label>
                          <input
                            type="text"
                            value={v.size}
                            onChange={(e) => updateVariantField(idx, { size: e.target.value })}
                            placeholder="e.g. 10x10 ft"
                            aria-label={`Variant ${idx + 1} size`}
                            className="h-9 w-full rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 text-xs"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-[11px] font-medium text-[#64748B]">
                            Colour
                          </label>
                          <div className="relative flex items-center">
                            {v.colour.trim() && (
                              <span className="pointer-events-none absolute left-2.5 flex items-center">
                                <ColourDot colour={v.colour} size="xs" />
                              </span>
                            )}
                            <input
                              type="text"
                              value={v.colour}
                              onChange={(e) => updateVariantField(idx, { colour: e.target.value })}
                              placeholder="e.g. Red"
                              aria-label={`Variant ${idx + 1} colour`}
                              className={`h-9 w-full rounded-[8px] border border-[#CBD5E1] bg-white pr-2.5 text-xs ${
                                v.colour.trim() ? 'pl-8' : 'pl-2.5'
                              }`}
                            />
                          </div>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[11px] font-medium text-[#64748B]">
                            Price (Rs)
                          </label>
                          <div className="relative">
                            <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs text-[#64748B]">
                              ₹
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={v.priceText}
                              onChange={(e) => handlePriceTextChange(idx, e.target.value)}
                              placeholder="On request"
                              aria-label={`Variant ${idx + 1} price`}
                              className={`h-9 w-full rounded-[8px] border bg-white pl-6 pr-2 text-xs tabular-nums ${
                                !priceCheck.valid ? 'border-[#DC2626]' : 'border-[#CBD5E1]'
                              }`}
                            />
                          </div>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[11px] font-medium text-[#64748B]">
                            Price note
                          </label>
                          <input
                            type="text"
                            value={v.priceNote}
                            onChange={(e) => updateVariantField(idx, { priceNote: e.target.value })}
                            placeholder="Optional note"
                            aria-label={`Variant ${idx + 1} price note`}
                            className="h-9 w-full rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 text-xs"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[11px] font-medium text-[#64748B]">
                            Label *
                          </label>
                          <input
                            type="text"
                            value={v.label}
                            onChange={(e) => updateVariantField(idx, { label: e.target.value })}
                            placeholder="Auto / Custom"
                            aria-label={`Variant ${idx + 1} label`}
                            className="h-9 w-full rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 text-xs"
                          />
                        </div>
                      </div>

                      {(!priceCheck.valid || isDupe) && (
                        <div className="space-y-0.5 text-[11px] font-medium text-[#DC2626]">
                          {!priceCheck.valid && <p>{priceCheck.error}</p>}
                          {isDupe && <p>Duplicate Size + Colour combination.</p>}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 text-xs text-[#475569]">
                            <input
                              type="checkbox"
                              checked={v.isActive}
                              onChange={(e) =>
                                updateVariantField(idx, { isActive: e.target.checked })
                              }
                            />
                            Active
                          </label>
                          <button
                            type="button"
                            onClick={() => updateVariantField(idx, { showMore: !v.showMore })}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
                          >
                            {v.showMore ? (
                              <ChevronDown className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" />
                            )}
                            More{v.sku.trim() ? ` (SKU: ${v.sku.trim()})` : ''}
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveVariant(idx, -1)}
                            aria-label="Move variant up"
                            className="rounded p-1 text-[#64748B] hover:bg-white disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === variants.length - 1}
                            onClick={() => moveVariant(idx, 1)}
                            aria-label="Move variant down"
                            className="rounded p-1 text-[#64748B] hover:bg-white disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setVariants((prev) => prev.filter((_, i) => i !== idx));
                              setExtraDirty(true);
                            }}
                            aria-label="Remove variant"
                            className="rounded p-1 text-[#DC2626] hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {v.showMore && (
                        <div className="border-t border-[#E2E8F0] pt-2">
                          <label className="mb-1 block text-[11px] font-medium text-[#64748B]">
                            SKU (optional)
                          </label>
                          <input
                            type="text"
                            value={v.sku}
                            onChange={(e) => updateVariantField(idx, { sku: e.target.value })}
                            placeholder="SKU code"
                            aria-label={`Variant ${idx + 1} SKU`}
                            className="h-8 w-48 rounded-[6px] border border-[#CBD5E1] bg-white px-2.5 text-xs"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : !hasMatrix ? (
              <div className="rounded-[8px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-xs text-[#64748B]">
                The Price grid appears when this product has variants with both <strong>Size</strong> and <strong>Colour</strong>. Add sizes and colours above or switch back to the Table view.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-[#475569]">
                      Apply same price to all:
                    </span>
                    <div className="relative w-32">
                      <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs text-[#64748B]">
                        ₹
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={applyAllPriceText}
                        onChange={(e) => setApplyAllPriceText(e.target.value)}
                        placeholder="Empty = request"
                        aria-label="Apply same price to all"
                        className="h-8 w-full rounded-[6px] border border-[#CBD5E1] bg-white pl-6 pr-2 text-xs tabular-nums"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplySamePrice}
                      className="h-8 rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                    >
                      Apply
                    </button>
                  </div>

                  {canSavePricesOnly && (
                    <button
                      type="button"
                      disabled={savingBulkPrices}
                      onClick={handleSaveGridPricesOnly}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#2563EB] px-3 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                    >
                      {savingBulkPrices && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Save Prices Only
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto rounded-[8px] border border-[#E2E8F0]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                        <th className="px-3 py-2.5 font-semibold text-[#475569]">Size</th>
                        {gridColours.map((colour) => (
                          <th key={colour} className="px-3 py-2.5 font-semibold text-[#0F172A]">
                            <span className="inline-flex items-center gap-1.5">
                              <ColourDot colour={colour} size="xs" />
                              <span>{colour}</span>
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {gridSizes.map((size) => (
                        <tr key={size} className="bg-white">
                          <td className="px-3 py-2 font-semibold text-[#0F172A] whitespace-nowrap">
                            {size}
                          </td>
                          {gridColours.map((colour) => {
                            const matchIdx = variants.findIndex(
                              (v) =>
                                v.size.trim() === size &&
                                v.colour.trim() === colour
                            );
                            if (matchIdx === -1) {
                              return (
                                <td key={colour} className="px-3 py-2 text-[#94A3B8]">
                                  —
                                </td>
                              );
                            }
                            const cellVariant = variants[matchIdx];
                            const cellCheck = priceValidationByIndex[matchIdx];
                            return (
                              <td key={colour} className="px-3 py-2">
                                <div className="relative w-28">
                                  <span className="pointer-events-none absolute inset-y-0 left-2 flex items-center text-xs text-[#64748B]">
                                    ₹
                                  </span>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    value={cellVariant.priceText}
                                    onChange={(e) =>
                                      handlePriceTextChange(matchIdx, e.target.value)
                                    }
                                    placeholder="On request"
                                    aria-label={`${size} ${colour} price`}
                                    className={`h-8 w-full rounded-[6px] border bg-white pl-5 pr-2 text-xs tabular-nums ${
                                      !cellCheck.valid ? 'border-[#DC2626]' : 'border-[#CBD5E1]'
                                    }`}
                                  />
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Specs */}
          <section className="space-y-3 rounded-[10px] border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0F172A]">Specifications (Key / Value)</h3>
              <button
                type="button"
                onClick={() => {
                  setSpecs((prev) => [...prev, { key: '', value: '' }]);
                  setExtraDirty(true);
                }}
                className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add Spec
              </button>
            </div>
            {specs.length === 0 ? (
              <p className="text-xs text-[#64748B]">No specifications added.</p>
            ) : (
              <div className="space-y-2">
                {specs.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={row.key}
                      onChange={(e) => {
                        const copy = [...specs];
                        copy[idx] = { ...copy[idx], key: e.target.value };
                        setSpecs(copy);
                        setExtraDirty(true);
                      }}
                      placeholder="Property (e.g. Frame Material)"
                      className="h-9 flex-1 rounded-[8px] border border-[#CBD5E1] px-3 text-xs"
                    />
                    <input
                      type="text"
                      value={row.value}
                      onChange={(e) => {
                        const copy = [...specs];
                        copy[idx] = { ...copy[idx], value: e.target.value };
                        setSpecs(copy);
                        setExtraDirty(true);
                      }}
                      placeholder="Value (e.g. Powder-coated Steel)"
                      className="h-9 flex-1 rounded-[8px] border border-[#CBD5E1] px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSpecs((prev) => prev.filter((_, i) => i !== idx));
                        setExtraDirty(true);
                      }}
                      aria-label="Remove spec"
                      className="rounded p-1.5 text-[#DC2626] hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar: Live Preview + Submit */}
        <div className="space-y-4 lg:col-span-4">
          <div className="sticky top-20 space-y-4">
            <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                How it appears on the website
              </p>
              <div className="pointer-events-none">
                <ProductCard product={previewProduct} onQuote={() => {}} />
              </div>
            </div>

            <div className="flex gap-2">
              <Link
                to="/admin/products"
                className="inline-flex h-[38px] flex-1 items-center justify-center rounded-[8px] border border-[#CBD5E1] bg-white text-sm font-medium text-[#0F172A]"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-[38px] flex-1 items-center justify-center gap-2 rounded-[8px] bg-[#2563EB] px-4 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Saving...' : isEdit ? 'Save Product' : 'Create Product'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
