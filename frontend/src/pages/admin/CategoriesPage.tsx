import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
import { FolderTree, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiDelete, apiGet, apiPatch, apiPost, extractApiError } from '../../lib/api';
import { cld } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Drawer } from '../../components/ui/Drawer';
import { FormField } from '../../components/ui/FormField';
import { ImageUploader } from '../../components/ui/ImageUploader';
import { StatusChip } from '../../components/ui/StatusChip';
import type { Category, ProductImage } from '../../types';

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  description: z.string().trim().max(2000).optional(),
  isActive: z.boolean(),
  regenerateSlug: z.boolean().optional(),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

function SortableCategoryRow({
  category,
  onEdit,
  onDelete,
  onToggleActive,
}: {
  category: Category;
  onEdit: (cat: Category) => void;
  onDelete: (cat: Category) => void;
  onToggleActive: (cat: Category) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: category.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={`h-12 border-b border-[#F1F5F9] bg-white hover:bg-[#F8FAFC] ${
        isDragging ? 'opacity-60 shadow-md' : ''
      }`}
    >
      <td className="w-10 px-3">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Drag to reorder"
          className="cursor-grab rounded p-1 text-[#94A3B8] hover:text-[#0F172A]"
        >
          <GripVertical className="h-4 w-4" />
        </button>
      </td>
      <td className="px-4 py-2">
        <div className="flex items-center gap-3">
          {category.image ? (
            <img
              src={cld(category.image, 100)}
              alt={category.name}
              className="h-9 w-9 rounded-[6px] border border-[#E2E8F0] object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-slate-100 text-slate-400">
              <FolderTree className="h-4 w-4" />
            </div>
          )}
          <div>
            <p className="font-medium text-[#0F172A]">{category.name}</p>
            <p className="text-xs text-[#64748B]">/{category.slug}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-2 text-sm text-[#0F172A] tabular-nums">
        {category.productCount ?? 0}
      </td>
      <td className="px-4 py-2">
        <button type="button" onClick={() => onToggleActive(category)}>
          <StatusChip status={category.isActive ? 'ACTIVE' : 'INACTIVE'} />
        </button>
      </td>
      <td className="px-4 py-2 text-right">
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(category)}
            aria-label={`Edit ${category.name}`}
            className="rounded-[6px] p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(category)}
            aria-label={`Delete ${category.name}`}
            className="rounded-[6px] p-1.5 text-[#DC2626] hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

export function CategoriesPage() {
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [items, setItems] = useState<Category[]>([]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const categoriesQuery = useQuery({
    queryKey: queryKeys.admin.categories,
    queryFn: () => apiGet<Category[]>('/admin/categories'),
  });

  useEffect(() => {
    if (categoriesQuery.data) {
      setItems(categoriesQuery.data);
    }
  }, [categoriesQuery.data]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', description: '', isActive: true, regenerateSlug: false },
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.categories });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
    void queryClient.invalidateQueries({ queryKey: queryKeys.public.all });
  };

  const openCreate = () => {
    setEditing(null);
    setImages([]);
    reset({ name: '', description: '', isActive: true, regenerateSlug: false });
    setDrawerOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setImages(
      cat.image
        ? [{ url: cat.image, publicId: cat.imagePublicId || '' }]
        : []
    );
    reset({
      name: cat.name,
      description: cat.description ?? '',
      isActive: cat.isActive,
      regenerateSlug: false,
    });
    setDrawerOpen(true);
  };

  const onSubmit = async (values: CategoryFormValues) => {
    const img = images[0];
    const payload = {
      name: values.name,
      description: values.description || null,
      image: img ? img.url : null,
      imagePublicId: img && img.publicId ? img.publicId : null,
      isActive: values.isActive,
      ...(editing ? { regenerateSlug: values.regenerateSlug } : {}),
    };

    try {
      if (editing) {
        await apiPatch(`/admin/categories/${editing.id}`, payload);
        toast.success('Category updated');
      } else {
        await apiPost('/admin/categories', payload);
        toast.success('Category created');
      }
      setDrawerOpen(false);
      invalidateAll();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save category').message);
    }
  };

  const toggleMutation = useMutation({
    mutationFn: (cat: Category) =>
      apiPatch(`/admin/categories/${cat.id}`, { isActive: !cat.isActive }),
    onSuccess: () => {
      toast.success('Category status updated');
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/admin/categories/${id}`),
    onSuccess: () => {
      toast.success('Category deleted');
      setDeleting(null);
      invalidateAll();
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Cannot delete category').message);
      setDeleting(null);
    },
  });

  const reorderMutation = useMutation({
    mutationFn: (order: Array<{ id: string; sortOrder: number }>) =>
      apiPatch('/admin/categories/reorder', order),
    onSuccess: () => {
      toast.success('Order saved');
      invalidateAll();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(items, oldIndex, newIndex);
    setItems(reordered);
    reorderMutation.mutate(reordered.map((item, idx) => ({ id: item.id, sortOrder: idx })));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#64748B]">
          Drag rows to control category order on the public website.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      {categoriesQuery.isLoading ? (
        <div className="h-48 animate-pulse rounded-[10px] border border-[#E2E8F0] bg-white" />
      ) : items.length === 0 ? (
        <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-12 text-center">
          <FolderTree className="mx-auto h-9 w-9 text-[#94A3B8]" />
          <p className="mt-3 text-sm font-semibold text-[#0F172A]">No categories yet</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Add your first product category to organize the catalog.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white"
          >
            <Plus className="h-4 w-4" />
            Add your first category
          </button>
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
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Products</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((cat) => (
                      <SortableCategoryRow
                        key={cat.id}
                        category={cat}
                        onEdit={openEdit}
                        onDelete={setDeleting}
                        onToggleActive={(c) => toggleMutation.mutate(c)}
                      />
                    ))}
                  </tbody>
                </table>
              </SortableContext>
            </DndContext>
          </div>
        </div>
      )}

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? 'Edit Category' : 'New Category'}
        widthClass="max-w-md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Category Name" htmlFor="cat-name" required error={errors.name?.message}>
            <input
              id="cat-name"
              type="text"
              placeholder="e.g. LED Frames"
              className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              {...register('name')}
            />
          </FormField>

          <FormField
            label="Description"
            htmlFor="cat-desc"
            error={errors.description?.message}
          >
            <textarea
              id="cat-desc"
              rows={3}
              className="w-full rounded-[8px] border border-[#CBD5E1] p-3 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              {...register('description')}
            />
          </FormField>

          <FormField label="Category Image">
            <ImageUploader
              folder="categories"
              maxFiles={1}
              value={images}
              onChange={setImages}
            />
          </FormField>

          <label className="flex items-center gap-2 text-sm text-[#0F172A]">
            <input type="checkbox" className="h-4 w-4 rounded" {...register('isActive')} />
            Active (visible on public website)
          </label>

          {editing && (
            <label className="flex items-center gap-2 text-xs text-[#64748B]">
              <input type="checkbox" className="h-4 w-4 rounded" {...register('regenerateSlug')} />
              Regenerate URL slug if name changed
            </label>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="h-[38px] rounded-[8px] border border-[#CBD5E1] px-4 text-sm font-medium text-[#0F172A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-[38px] rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Category'}
            </button>
          </div>
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Category"
        description={`Are you sure you want to delete "${deleting?.name}"? Categories with existing products cannot be deleted.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
