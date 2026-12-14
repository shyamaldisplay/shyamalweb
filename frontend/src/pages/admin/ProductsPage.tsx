import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  GripVertical,
  IndianRupee,
  Package,
  Pencil,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiDelete, apiGet, apiGetEnvelope, apiPatch, apiPost, extractApiError } from '../../lib/api';
import { cld } from '../../lib/format';
import { formatINR } from '../../lib/money';
import { queryKeys } from '../../lib/queryKeys';
import { getColours, getSizes } from '../../lib/variants';
import { ColourDot } from '../../components/ui/ColourDot';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Drawer } from '../../components/ui/Drawer';
import { MoneyInput } from '../../components/ui/MoneyInput';
import { StatusChip } from '../../components/ui/StatusChip';
import type { AdminOutletContext } from '../../layouts/AdminLayout';
import type { Category, Product } from '../../types';

function getPriceRangeLabel(product: Product): string {
  const prices = product.variants
    .map((v) => v.price)
    .filter((p): p is number => typeof p === 'number');
  if (prices.length === 0) return 'On request';
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? formatINR(min) : `${formatINR(min)} – ${formatINR(max)}`;
}

function SortableProductRow({
  product,
  canDrag,
  onToggleActive,
  onToggleFeatured,
  onDuplicate,
  onDelete,
}: {
  product: Product;
  canDrag: boolean;
  onToggleActive: (id: string) => void;
  onToggleFeatured: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (p: Product) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: product.id,
    disabled: !canDrag,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const thumb = product.images?.[0]?.url;
  const sizes = getSizes(product.variants);
  const colours = getColours(product.variants);

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={`h-12 border-b border-[#F1F5F9] bg-white hover:bg-[#F8FAFC] ${
        isDragging ? 'opacity-60 shadow-md' : ''
      }`}
    >
      <td className="w-10 px-3">
        {canDrag && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label="Drag to reorder"
            className="cursor-grab rounded p-1 text-[#94A3B8] hover:text-[#0F172A]"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}
      </td>
      <td className="px-4 py-2">
        <div className="flex items-center gap-3">
          {thumb ? (
            <img
              src={cld(thumb, 100)}
              alt={product.name}
              className="h-9 w-9 rounded-[6px] border border-[#E2E8F0] object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-slate-100 text-slate-400">
              <Package className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <Link
              to={`/admin/products/${product.id}/edit`}
              className="block truncate font-medium text-[#0F172A] hover:text-[#2563EB]"
            >
              {product.name}
            </Link>
            <p className="text-[11px] text-[#64748B]">
              {product.variants.length} variant{product.variants.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      </td>
      <td className="px-4 py-2 text-xs text-[#475569]">{product.category?.name || '-'}</td>
      <td className="px-4 py-2 text-xs text-[#475569]">
        {sizes.length === 0 ? (
          <span className="text-[#94A3B8]">-</span>
        ) : (
          <span title={sizes.join(', ')}>
            <span className="font-semibold text-[#0F172A]">{sizes.length}</span>
            <span className="text-[#64748B]">
              {' '}
              ({sizes.slice(0, 2).join(', ')}
              {sizes.length > 2 ? `, +${sizes.length - 2}` : ''})
            </span>
          </span>
        )}
      </td>
      <td className="px-4 py-2">
        {colours.length === 0 ? (
          <span className="text-xs text-[#94A3B8]">-</span>
        ) : (
          <div className="flex items-center gap-1" title={colours.join(', ')}>
            {colours.slice(0, 4).map((c) => (
              <ColourDot key={c} colour={c} size="xs" />
            ))}
            {colours.length > 4 && (
              <span className="text-[11px] font-medium text-[#64748B]">
                +{colours.length - 4}
              </span>
            )}
          </div>
        )}
      </td>
      <td className="px-4 py-2 text-xs font-medium text-[#0F172A] tabular-nums">
        {getPriceRangeLabel(product)}
      </td>
      <td className="px-4 py-2">
        <button type="button" onClick={() => onToggleActive(product.id)}>
          <StatusChip status={product.isActive ? 'ACTIVE' : 'INACTIVE'} />
        </button>
      </td>
      <td className="px-4 py-2">
        <button
          type="button"
          onClick={() => onToggleFeatured(product.id)}
          aria-label="Toggle featured"
          className={`rounded p-1.5 ${
            product.isFeatured ? 'text-[#D97706]' : 'text-slate-300 hover:text-slate-500'
          }`}
        >
          <Star className="h-4 w-4 fill-current" />
        </button>
      </td>
      <td className="px-4 py-2 text-right">
        <div className="inline-flex items-center gap-1">
          <Link
            to={`/admin/products/${product.id}/edit`}
            aria-label={`Edit ${product.name}`}
            className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <Pencil className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => onDuplicate(product.id)}
            aria-label={`Duplicate ${product.name}`}
            className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <Copy className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(product)}
            aria-label={`Delete ${product.name}`}
            className="rounded p-1.5 text-[#DC2626] hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

export function AdminProductsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { searchQuery } = useOutletContext<AdminOutletContext>();

  const [categoryFilter, setCategoryFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [featuredFilter, setFeaturedFilter] = useState('');
  const [hasPriceFilter, setHasPriceFilter] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Product[]>([]);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkPrices, setBulkPrices] = useState<Record<string, number | null>>({});

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const categoriesQuery = useQuery({
    queryKey: queryKeys.admin.categories,
    queryFn: () => apiGet<Category[]>('/admin/categories'),
  });

  const params = {
    category: categoryFilter || undefined,
    q: searchQuery || undefined,
    isActive: activeFilter || undefined,
    isFeatured: featuredFilter || undefined,
    hasPrice: hasPriceFilter || undefined,
    page,
    limit: 20,
  };

  const productsQuery = useQuery({
    queryKey: queryKeys.admin.products(params),
    queryFn: () => apiGetEnvelope<Product[]>('/admin/products', params),
  });

  useEffect(() => {
    if (productsQuery.data?.data) {
      setItems(productsQuery.data.data);
    }
  }, [productsQuery.data]);

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.products() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.categories });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
    void queryClient.invalidateQueries({ queryKey: queryKeys.public.all });
  };

  const toggleActiveMutation = useMutation({
    mutationFn: (id: string) => apiPatch(`/admin/products/${id}/toggle-active`),
    onSuccess: () => {
      toast.success('Product visibility updated');
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const toggleFeaturedMutation = useMutation({
    mutationFn: (id: string) => apiPatch(`/admin/products/${id}/toggle-featured`),
    onSuccess: () => {
      toast.success('Featured flag updated');
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => apiPost<Product>(`/admin/products/${id}/duplicate`),
    onSuccess: (copy) => {
      toast.success(`Created "${copy.name}"`);
      invalidateAll();
      navigate(`/admin/products/${copy.id}/edit`);
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/admin/products/${id}`),
    onSuccess: () => {
      toast.success('Product deleted');
      setDeleting(null);
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const reorderMutation = useMutation({
    mutationFn: (order: Array<{ id: string; sortOrder: number }>) =>
      apiPatch('/admin/products/reorder', order),
    onSuccess: () => {
      toast.success('Product order saved');
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const bulkPriceMutation = useMutation({
    mutationFn: (updates: Array<{ id: string; price: number | null }>) =>
      apiPatch('/admin/variants/bulk-price', updates),
    onSuccess: () => {
      toast.success('Variant prices updated');
      setBulkOpen(false);
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const openBulkEditor = () => {
    const initial: Record<string, number | null> = {};
    for (const prod of items) {
      for (const v of prod.variants) {
        initial[v.id] = v.price;
      }
    }
    setBulkPrices(initial);
    setBulkOpen(true);
  };

  const canDrag =
    !categoryFilter && !searchQuery && !activeFilter && !featuredFilter && !hasPriceFilter && page === 1;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(items, oldIndex, newIndex);
    setItems(reordered);
    reorderMutation.mutate(reordered.map((p, idx) => ({ id: p.id, sortOrder: idx })));
  };

  const meta = productsQuery.data?.meta;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium"
          >
            <option value="">All Categories</option>
            {(categoriesQuery.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value);
              setPage(1);
            }}
            className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium"
          >
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>

          <select
            aria-label="Filter by featured"
            value={featuredFilter}
            onChange={(e) => {
              setFeaturedFilter(e.target.value);
              setPage(1);
            }}
            className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium"
          >
            <option value="">All Featured</option>
            <option value="true">Featured</option>
            <option value="false">Not Featured</option>
          </select>

          <select
            aria-label="Filter by price presence"
            value={hasPriceFilter}
            onChange={(e) => {
              setHasPriceFilter(e.target.value);
              setPage(1);
            }}
            className="h-[38px] rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium"
          >
            <option value="">All Prices</option>
            <option value="true">Has Price</option>
            <option value="false">Price on Request</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          {items.some((p) => p.variants.length > 0) && (
            <button
              type="button"
              onClick={openBulkEditor}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 text-sm font-medium text-[#0F172A] hover:bg-slate-50"
            >
              <IndianRupee className="h-4 w-4 text-[#2563EB]" />
              Bulk Price Edit
            </button>
          )}
          <Link
            to="/admin/products/new"
            className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </Link>
        </div>
      </div>

      {productsQuery.isLoading ? (
        <div className="h-64 animate-pulse rounded-[10px] border border-[#E2E8F0] bg-white" />
      ) : items.length === 0 ? (
        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-12 text-center">
          <Package className="mx-auto h-10 w-10 text-[#94A3B8]" />
          <p className="mt-3 text-sm font-semibold text-[#0F172A]">No products yet</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Add your first product with variants and GST-inclusive pricing.
          </p>
          <Link
            to="/admin/products/new"
            className="mt-4 inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white"
          >
            <Plus className="h-4 w-4" />
            Add your first product
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="overflow-x-auto">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={items.map((i) => i.id)}
                strategy={verticalListSortingStrategy}
              >
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      <th className="w-10 px-3 py-3" />
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Sizes</th>
                      <th className="px-4 py-3">Colours</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Featured</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((product) => (
                      <SortableProductRow
                        key={product.id}
                        product={product}
                        canDrag={canDrag}
                        onToggleActive={(id) => toggleActiveMutation.mutate(id)}
                        onToggleFeatured={(id) => toggleFeaturedMutation.mutate(id)}
                        onDuplicate={(id) => duplicateMutation.mutate(id)}
                        onDelete={setDeleting}
                      />
                    ))}
                  </tbody>
                </table>
              </SortableContext>
            </DndContext>
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs text-[#64748B]">
              <span>
                Page <strong className="text-[#0F172A]">{meta.page}</strong> of{' '}
                <strong className="text-[#0F172A]">{meta.totalPages}</strong> ({meta.total} total)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#CBD5E1] bg-white px-2.5 font-medium text-[#0F172A] disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#CBD5E1] bg-white px-2.5 font-medium text-[#0F172A] disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bulk Price Drawer */}
      <Drawer
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk Variant Price Edit"
        subtitle="Enter prices in Rupees (GST inclusive). Leave empty for 'Price on request'."
        widthClass="max-w-lg"
      >
        <div className="space-y-4">
          {items
            .filter((p) => p.variants.length > 0)
            .map((prod) => (
              <div key={prod.id} className="rounded-[8px] border border-[#E2E8F0] p-3">
                <p className="text-xs font-semibold text-[#0F172A]">{prod.name}</p>
                <div className="mt-2 space-y-2">
                  {prod.variants.map((v) => (
                    <div key={v.id} className="grid grid-cols-2 items-center gap-2">
                      <span className="truncate text-xs text-[#475569]">{v.label}</span>
                      <MoneyInput
                        value={bulkPrices[v.id] ?? null}
                        placeholder="On request"
                        onChange={(paise) =>
                          setBulkPrices((prev) => ({ ...prev, [v.id]: paise }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBulkOpen(false)}
              className="h-[38px] rounded-[8px] border border-[#CBD5E1] px-4 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={bulkPriceMutation.isPending}
              onClick={() =>
                bulkPriceMutation.mutate(
                  Object.entries(bulkPrices).map(([id, price]) => ({ id, price }))
                )
              }
              className="h-[38px] rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {bulkPriceMutation.isPending ? 'Updating...' : 'Save All Prices'}
            </button>
          </div>
        </div>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Product"
        description={`Are you sure you want to delete "${deleting?.name}"? Its variants and Cloudinary images will also be deleted.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
