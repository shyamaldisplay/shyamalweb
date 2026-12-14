import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, extractApiError } from '../../lib/api';
import { cld } from '../../lib/format';
import type { ApiEnvelope, ProductImage, UploadFolder, UploadedImage } from '../../types';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

interface ImageUploaderProps {
  folder: UploadFolder;
  value: ProductImage[];
  onChange: (images: ProductImage[]) => void;
  maxFiles?: number;
  label?: string;
}

export function ImageUploader({
  folder,
  value,
  onChange,
  maxFiles = 8,
  label = 'Drag and drop images here, or click to browse',
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    if (value.length + files.length > maxFiles) {
      toast.error(`You can upload at most ${maxFiles} image${maxFiles > 1 ? 's' : ''}`);
      return;
    }

    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) {
        toast.error(`"${file.name}" is not supported. Use JPG, PNG, or WebP.`);
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`"${file.name}" exceeds the 5 MB size limit.`);
        return;
      }
    }

    const formData = new FormData();
    formData.append('folder', folder);
    for (const file of files) {
      formData.append('files', file);
    }

    setUploading(true);
    setProgress(0);

    try {
      const res = await api.post<ApiEnvelope<UploadedImage[]>>(
        `/admin/upload?folder=${encodeURIComponent(folder)}`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (evt) => {
            if (evt.total) {
              setProgress(Math.round((evt.loaded * 100) / evt.total));
            }
          },
        }
      );

      const added: ProductImage[] = res.data.data.map((u) => ({
        url: u.url,
        publicId: u.publicId,
      }));
      onChange(maxFiles === 1 ? added.slice(0, 1) : [...value, ...added]);
      toast.success(`Uploaded ${added.length} image${added.length > 1 ? 's' : ''}`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to upload image').message);
    } finally {
      setUploading(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const removeAt = (index: number) => {
    const next = value.filter((_, i) => i !== index);
    onChange(next);
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= value.length) return;
    const copy = [...value];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onChange(copy);
  };

  return (
    <div className="space-y-3">
      {(maxFiles > 1 || value.length === 0) && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-[8px] border-2 border-dashed px-4 py-6 text-center transition-colors focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
            isDragging
              ? 'border-[#2563EB] bg-[#EFF6FF]'
              : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8]'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple={maxFiles > 1}
            className="hidden"
            onChange={(e) => void handleFiles(e.target.files)}
          />
          {uploading ? (
            <div className="flex flex-col items-center gap-2 text-[#2563EB]">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="text-xs font-medium">Uploading... {progress}%</span>
            </div>
          ) : (
            <>
              <ImagePlus className="h-6 w-6 text-[#64748B]" />
              <p className="mt-2 text-xs font-medium text-[#0F172A]">{label}</p>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                JPG, PNG, or WebP up to 5 MB each ({value.length}/{maxFiles})
              </p>
            </>
          )}
        </div>
      )}

      {value.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {value.map((img, idx) => (
            <div
              key={`${img.publicId}-${idx}`}
              className="group relative overflow-hidden rounded-[8px] border border-[#E2E8F0] bg-white"
            >
              <img
                src={cld(img.url, 320)}
                alt={`Uploaded preview ${idx + 1}`}
                className="h-24 w-full object-cover"
                loading="lazy"
              />
              <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1">
                <div className="flex items-center gap-1">
                  {maxFiles > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move image left"
                        className="rounded p-1 text-[#64748B] hover:bg-white hover:text-[#0F172A] disabled:opacity-30"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === value.length - 1}
                        aria-label="Move image right"
                        className="rounded p-1 text-[#64748B] hover:bg-white hover:text-[#0F172A] disabled:opacity-30"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  aria-label="Remove image"
                  className="rounded p-1 text-[#DC2626] hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
