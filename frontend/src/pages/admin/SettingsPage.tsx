import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
  extractApiError,
} from '../../lib/api';
import { cld } from '../../lib/cloudinary';
import { queryKeys } from '../../lib/queryKeys';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Drawer } from '../../components/ui/Drawer';
import { FormField } from '../../components/ui/FormField';
import { ImageUploader } from '../../components/ui/ImageUploader';
import { StatusChip } from '../../components/ui/StatusChip';
import type {
  BusinessProfile,
  BusinessSettings,
  IndianState,
  ProductImage,
} from '../../types';

const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const pincodeRegex = /^\d{6}$/;
const prefixRegex = /^[A-Z0-9]{2,6}$/;

const websiteSettingsSchema = z.object({
  businessName: z.string().trim().min(1, 'Business name is required').max(200),
  tagline: z.string().trim().max(300).optional(),
  aboutText: z.string().trim().max(5000).optional(),
  phone: z.string().trim().max(30).optional(),
  whatsapp: z.string().trim().max(30).optional(),
  email: z.string().trim().email('Invalid email').optional().or(z.literal('')),
  addressLine1: z.string().trim().max(300).optional(),
  addressLine2: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().min(1, 'State is required').max(100),
  pincode: z
    .string()
    .trim()
    .refine((v) => !v || pincodeRegex.test(v), 'Pincode must be 6 digits')
    .optional(),
  workingHours: z.string().trim().max(200).optional(),
  mapUrl: z.string().trim().url('Must be a valid URL').optional().or(z.literal('')),
  instagram: z.string().trim().max(300).optional(),
  facebook: z.string().trim().max(300).optional(),
  youtube: z.string().trim().max(300).optional(),
});

type WebsiteSettingsValues = z.infer<typeof websiteSettingsSchema>;

const profileSchema = z
  .object({
    label: z.string().trim().min(1, 'Label is required (e.g. Surat Main)').max(100),
    legalName: z.string().trim().min(1, 'Legal name is required').max(200),
    tradeName: z.string().trim().max(200).optional(),
    gstin: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => gstinRegex.test(v), 'Invalid 15-character GSTIN format'),
    pan: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => !v || panRegex.test(v), 'Invalid 10-character PAN format')
      .optional(),
    addressLine1: z.string().trim().min(1, 'Address line 1 is required').max(300),
    addressLine2: z.string().trim().max(300).optional(),
    city: z.string().trim().min(1, 'City is required').max(100),
    stateCode: z.string().trim().min(2, 'State is required'),
    pincode: z.string().trim().regex(pincodeRegex, 'Pincode must be 6 digits'),
    phone: z.string().trim().max(30).optional(),
    email: z.string().trim().email('Invalid email').optional().or(z.literal('')),
    bankName: z.string().trim().max(150).optional(),
    bankAccountNo: z.string().trim().max(50).optional(),
    bankIfsc: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => !v || ifscRegex.test(v), 'Invalid 11-character IFSC format')
      .optional(),
    bankBranch: z.string().trim().max(150).optional(),
    upiId: z.string().trim().max(100).optional(),
    invoicePrefix: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => prefixRegex.test(v), 'Prefix must be 2 to 6 uppercase letters or digits (A-Z, 0-9)'),
    invoiceTerms: z.string().trim().max(3000).optional(),
    isActive: z.boolean(),
    isDefault: z.boolean(),
  })
  .superRefine((d, ctx) => {
    if (d.gstin.length === 15 && d.stateCode && d.gstin.slice(0, 2) !== d.stateCode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['stateCode'],
        message: `State code must match GSTIN prefix (${d.gstin.slice(0, 2)})`,
      });
    }
    if (d.gstin.length === 15 && d.pan && d.pan !== d.gstin.slice(2, 12)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['pan'],
        message: `PAN must match GSTIN chars 3–12 (${d.gstin.slice(2, 12)})`,
      });
    }
  });

type ProfileFormValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;
type SettingsTab = 'website' | 'profiles' | 'account';

function getCurrentFyLabel(): string {
  const now = new Date();
  const startYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

export function SettingsPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const resolvedTab: SettingsTab =
    rawTab === 'profiles' || rawTab === 'account' ? rawTab : 'website';
  const [tab, setTab] = useState<SettingsTab>(resolvedTab);

  useEffect(() => {
    if (rawTab === 'profiles' || rawTab === 'account' || rawTab === 'website') {
      setTab(rawTab);
    }
  }, [rawTab]);

  // Website settings state
  const [websiteLogos, setWebsiteLogos] = useState<ProductImage[]>([]);
  const [gstRateInput, setGstRateInput] = useState<string>('18');
  const [savingGst, setSavingGst] = useState(false);

  // Billing profiles drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<BusinessProfile | null>(null);
  const [deletingProfile, setDeletingProfile] = useState<BusinessProfile | null>(null);
  const [profileLogos, setProfileLogos] = useState<ProductImage[]>([]);

  const settingsQuery = useQuery({
    queryKey: queryKeys.admin.settings,
    queryFn: () => apiGet<BusinessSettings | null>('/admin/settings'),
  });

  const profilesQuery = useQuery({
    queryKey: queryKeys.admin.businessProfiles(),
    queryFn: () => apiGet<BusinessProfile[]>('/admin/business-profiles'),
  });

  const statesQuery = useQuery({
    queryKey: queryKeys.admin.states,
    queryFn: () => apiGet<IndianState[]>('/admin/meta/states'),
    staleTime: Infinity,
  });

  const websiteForm = useForm<WebsiteSettingsValues>({
    resolver: zodResolver(websiteSettingsSchema),
    defaultValues: {
      businessName: 'Shyamal Enterprise',
      state: 'Gujarat',
    },
  });

  useEffect(() => {
    const s = settingsQuery.data;
    if (!s) return;
    websiteForm.reset({
      businessName: s.businessName,
      tagline: s.tagline ?? '',
      aboutText: s.aboutText ?? '',
      phone: s.phone ?? '',
      whatsapp: s.whatsapp ?? '',
      email: s.email ?? '',
      addressLine1: s.addressLine1 ?? '',
      addressLine2: s.addressLine2 ?? '',
      city: s.city ?? '',
      state: s.state || 'Gujarat',
      pincode: s.pincode ?? '',
      workingHours: s.workingHours ?? '',
      mapUrl: s.mapUrl ?? '',
      instagram: s.instagram ?? '',
      facebook: s.facebook ?? '',
      youtube: s.youtube ?? '',
    });
    setWebsiteLogos(s.logoUrl ? [{ url: s.logoUrl, publicId: s.logoPublicId || '' }] : []);
    setGstRateInput(String(s.gstRate ?? 18));
  }, [settingsQuery.data, websiteForm]);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      label: '',
      legalName: 'Shyamal Enterprise',
      tradeName: '',
      gstin: '',
      pan: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      stateCode: '24',
      pincode: '',
      phone: '',
      email: '',
      bankName: '',
      bankAccountNo: '',
      bankIfsc: '',
      bankBranch: '',
      upiId: '',
      invoicePrefix: 'SE1',
      invoiceTerms: '',
      isActive: true,
      isDefault: false,
    },
  });

  const pwForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
  });

  const invalidateProfileDependents = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.businessProfiles() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.public.settings });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.invoices() });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] });
  };

  const onSaveWebsiteSettings = async (values: WebsiteSettingsValues) => {
    const logo = websiteLogos[0];
    try {
      await apiPut('/admin/settings', {
        ...values,
        tagline: values.tagline || null,
        aboutText: values.aboutText || null,
        phone: values.phone || null,
        whatsapp: values.whatsapp || null,
        email: values.email || null,
        addressLine1: values.addressLine1 || null,
        addressLine2: values.addressLine2 || null,
        city: values.city || null,
        pincode: values.pincode || null,
        workingHours: values.workingHours || null,
        mapUrl: values.mapUrl || null,
        instagram: values.instagram || null,
        facebook: values.facebook || null,
        youtube: values.youtube || null,
        logoUrl: logo ? logo.url : null,
        logoPublicId: logo ? logo.publicId || null : null,
      });
      toast.success('Website info saved');
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.settings });
      void queryClient.invalidateQueries({ queryKey: queryKeys.public.settings });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save website settings').message);
    }
  };

  const onSaveGlobalGst = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedRate = Number(gstRateInput);
    if (!Number.isInteger(parsedRate) || parsedRate < 0 || parsedRate > 28) {
      toast.error('GST rate must be an integer between 0 and 28');
      return;
    }
    setSavingGst(true);
    try {
      await apiPut('/admin/settings', { gstRate: parsedRate });
      toast.success(`Global GST rate updated to ${parsedRate}%`);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.settings });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.products() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.invoices() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
      void queryClient.invalidateQueries({ queryKey: queryKeys.public.products() });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save GST rate').message);
    } finally {
      setSavingGst(false);
    }
  };

  const openCreateProfile = () => {
    setEditingProfile(null);
    setProfileLogos([]);
    const hasProfiles = (profilesQuery.data ?? []).length > 0;
    const nextNum = (profilesQuery.data ?? []).length + 1;
    profileForm.reset({
      label: '',
      legalName: settingsQuery.data?.businessName || 'Shyamal Enterprise',
      tradeName: '',
      gstin: '',
      pan: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      stateCode: '24',
      pincode: '',
      phone: '',
      email: '',
      bankName: '',
      bankAccountNo: '',
      bankIfsc: '',
      bankBranch: '',
      upiId: '',
      invoicePrefix: `SE${nextNum}`,
      invoiceTerms: '',
      isActive: true,
      isDefault: !hasProfiles,
    });
    setDrawerOpen(true);
  };

  const openEditProfile = (profile: BusinessProfile) => {
    setEditingProfile(profile);
    setProfileLogos(profile.logoUrl ? [{ url: profile.logoUrl, publicId: profile.logoPublicId || '' }] : []);
    profileForm.reset({
      label: profile.label,
      legalName: profile.legalName,
      tradeName: profile.tradeName ?? '',
      gstin: profile.gstin,
      pan: profile.pan ?? '',
      addressLine1: profile.addressLine1,
      addressLine2: profile.addressLine2 ?? '',
      city: profile.city,
      stateCode: profile.stateCode,
      pincode: profile.pincode,
      phone: profile.phone ?? '',
      email: profile.email ?? '',
      bankName: profile.bankName ?? '',
      bankAccountNo: profile.bankAccountNo ?? '',
      bankIfsc: profile.bankIfsc ?? '',
      bankBranch: profile.bankBranch ?? '',
      upiId: profile.upiId ?? '',
      invoicePrefix: profile.invoicePrefix,
      invoiceTerms: profile.invoiceTerms ?? '',
      isActive: profile.isActive,
      isDefault: profile.isDefault,
    });
    setDrawerOpen(true);
  };

  const handleGstinInput = (rawVal: string) => {
    const upper = rawVal.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15);
    profileForm.setValue('gstin', upper, { shouldValidate: true });
    if (upper.length >= 2) {
      const code = upper.slice(0, 2);
      const statesList = statesQuery.data ?? [];
      if (statesList.length === 0 || statesList.some((s) => s.code === code)) {
        profileForm.setValue('stateCode', code, { shouldValidate: true });
      }
    }
    if (upper.length >= 12) {
      const derivedPan = upper.slice(2, 12);
      if (panRegex.test(derivedPan)) {
        profileForm.setValue('pan', derivedPan, { shouldValidate: true });
      }
    }
  };

  const onSaveProfile = async (values: ProfileFormValues) => {
    const logo = profileLogos[0];
    const stateObj = (statesQuery.data ?? []).find((s) => s.code === values.stateCode);
    const payload = {
      label: values.label,
      legalName: values.legalName,
      tradeName: values.tradeName || null,
      gstin: values.gstin.toUpperCase(),
      pan: values.pan ? values.pan.toUpperCase() : null,
      addressLine1: values.addressLine1,
      addressLine2: values.addressLine2 || null,
      city: values.city,
      stateCode: values.stateCode,
      state: stateObj?.name || undefined,
      pincode: values.pincode,
      phone: values.phone || null,
      email: values.email || null,
      bankName: values.bankName || null,
      bankAccountNo: values.bankAccountNo || null,
      bankIfsc: values.bankIfsc ? values.bankIfsc.toUpperCase() : null,
      bankBranch: values.bankBranch || null,
      upiId: values.upiId || null,
      logoUrl: logo ? logo.url : null,
      logoPublicId: logo ? logo.publicId || null : null,
      invoicePrefix: values.invoicePrefix.toUpperCase(),
      invoiceTerms: values.invoiceTerms || null,
      isActive: values.isActive,
      ...(!editingProfile ? { isDefault: values.isDefault } : {}),
    };

    try {
      if (editingProfile) {
        await apiPatch(`/admin/business-profiles/${editingProfile.id}`, payload);
        toast.success(`Updated billing profile "${values.label}"`);
      } else {
        await apiPost('/admin/business-profiles', payload);
        toast.success(`Created billing profile "${values.label}"`);
      }
      setDrawerOpen(false);
      invalidateProfileDependents();
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to save billing profile');
      toast.error(parsed.message);
      if (parsed.fieldErrors) {
        for (const [k, msgs] of Object.entries(parsed.fieldErrors)) {
          if (k in values && Array.isArray(msgs) && msgs[0]) {
            profileForm.setError(k as keyof ProfileFormValues, { message: msgs[0] });
          }
        }
      }
    }
  };

  const setDefaultMutation = useMutation({
    mutationFn: (id: string) => apiPatch(`/admin/business-profiles/${id}/set-default`),
    onSuccess: () => {
      toast.success('Default billing profile updated');
      invalidateProfileDependents();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (id: string) => apiPatch(`/admin/business-profiles/${id}/toggle-active`),
    onSuccess: () => {
      toast.success('Billing profile status updated');
      invalidateProfileDependents();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const reorderMutation = useMutation({
    mutationFn: (order: Array<{ id: string; sortOrder: number }>) =>
      apiPatch('/admin/business-profiles/reorder', order),
    onSuccess: () => {
      toast.success('Profile order saved');
      invalidateProfileDependents();
    },
    onError: (err) => toast.error(extractApiError(err).message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/admin/business-profiles/${id}`),
    onSuccess: () => {
      toast.success('Billing profile deleted');
      setDeletingProfile(null);
      invalidateProfileDependents();
    },
    onError: (err) => {
      toast.error(extractApiError(err).message);
      setDeletingProfile(null);
    },
  });

  const moveProfile = (idx: number, delta: -1 | 1) => {
    const list = profilesQuery.data ?? [];
    const target = idx + delta;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    reorderMutation.mutate(copy.map((p, i) => ({ id: p.id, sortOrder: i })));
  };

  const onSubmitPassword = async (values: PasswordFormValues) => {
    try {
      await apiPost('/admin/auth/change-password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success('Password updated');
      pwForm.reset();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update password').message);
    }
  };

  const watchedPrefix = (profileForm.watch('invoicePrefix') || 'SE1').toUpperCase();
  const fyPreview = getCurrentFyLabel();
  const previewInvoiceNo = `${watchedPrefix}/${fyPreview}/0001`;
  const profiles = profilesQuery.data ?? [];

  const switchTab = (next: SettingsTab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white p-1 w-fit">
        {(
          [
            { key: 'website', label: 'Website Info' },
            { key: 'profiles', label: `Billing Profiles (${profiles.length})` },
            { key: 'account', label: 'Account' },
          ] as Array<{ key: SettingsTab; label: string }>
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => switchTab(t.key)}
            className={`rounded-[6px] px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === t.key ? 'bg-[#EFF6FF] text-[#2563EB]' : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Website Info */}
      {tab === 'website' && (
        <form
          onSubmit={websiteForm.handleSubmit(onSaveWebsiteSettings)}
          className="rounded-[10px] border border-[#E2E8F0] bg-white p-6 space-y-6"
        >
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[#0F172A]">Public Website Profile</h2>

            <FormField
              label="Website Logo (optional, max 1)"
              htmlFor="web-logo"
              hint="If empty, the default ShyamalSign logo is used."
            >
              <ImageUploader
                folder="logo"
                maxFiles={1}
                value={websiteLogos}
                onChange={setWebsiteLogos}
                label="Upload website logo (PNG/JPG/WebP)"
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Business Name"
                htmlFor="set-bname"
                required
                error={websiteForm.formState.errors.businessName?.message}
              >
                <input
                  id="set-bname"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('businessName')}
                />
              </FormField>
              <FormField
                label="Tagline"
                htmlFor="set-tag"
                error={websiteForm.formState.errors.tagline?.message}
              >
                <input
                  id="set-tag"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('tagline')}
                />
              </FormField>
            </div>

            <FormField
              label="About Text"
              htmlFor="set-about"
              error={websiteForm.formState.errors.aboutText?.message}
            >
              <textarea
                id="set-about"
                rows={4}
                className="w-full rounded-[8px] border border-[#CBD5E1] p-3 text-sm"
                {...websiteForm.register('aboutText')}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Phone" htmlFor="set-phone" error={websiteForm.formState.errors.phone?.message}>
                <input
                  id="set-phone"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('phone')}
                />
              </FormField>
              <FormField
                label="WhatsApp"
                htmlFor="set-wa"
                error={websiteForm.formState.errors.whatsapp?.message}
              >
                <input
                  id="set-wa"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('whatsapp')}
                />
              </FormField>
              <FormField label="Email" htmlFor="set-email" error={websiteForm.formState.errors.email?.message}>
                <input
                  id="set-email"
                  type="email"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('email')}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Address Line 1"
                htmlFor="set-addr1"
                error={websiteForm.formState.errors.addressLine1?.message}
              >
                <input
                  id="set-addr1"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('addressLine1')}
                />
              </FormField>
              <FormField
                label="Address Line 2"
                htmlFor="set-addr2"
                error={websiteForm.formState.errors.addressLine2?.message}
              >
                <input
                  id="set-addr2"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('addressLine2')}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="City" htmlFor="set-city" error={websiteForm.formState.errors.city?.message}>
                <input
                  id="set-city"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('city')}
                />
              </FormField>
              <FormField
                label="State"
                htmlFor="set-state"
                required
                error={websiteForm.formState.errors.state?.message}
              >
                <input
                  id="set-state"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('state')}
                />
              </FormField>
              <FormField
                label="Pincode"
                htmlFor="set-pin"
                error={websiteForm.formState.errors.pincode?.message}
              >
                <input
                  id="set-pin"
                  type="text"
                  maxLength={6}
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('pincode')}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Working Hours"
                htmlFor="set-hours"
                error={websiteForm.formState.errors.workingHours?.message}
              >
                <input
                  id="set-hours"
                  type="text"
                  placeholder="Mon–Sat, 9:30 AM – 7:00 PM"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('workingHours')}
                />
              </FormField>
              <FormField
                label="Google Maps Embed URL"
                htmlFor="set-map"
                error={websiteForm.formState.errors.mapUrl?.message}
              >
                <input
                  id="set-map"
                  type="url"
                  placeholder="https://www.google.com/maps/embed?..."
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('mapUrl')}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Instagram URL" htmlFor="set-ig">
                <input
                  id="set-ig"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('instagram')}
                />
              </FormField>
              <FormField label="Facebook URL" htmlFor="set-fb">
                <input
                  id="set-fb"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('facebook')}
                />
              </FormField>
              <FormField label="YouTube URL" htmlFor="set-yt">
                <input
                  id="set-yt"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...websiteForm.register('youtube')}
                />
              </FormField>
            </div>
          </div>

          <div className="flex justify-end border-t border-[#E2E8F0] pt-4">
            <button
              type="submit"
              disabled={websiteForm.formState.isSubmitting}
              className="inline-flex h-[38px] items-center gap-2 rounded-[8px] bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {websiteForm.formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {websiteForm.formState.isSubmitting ? 'Saving...' : 'Save Website Info'}
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Billing Profiles (Multi-GSTIN) */}
      {tab === 'profiles' && (
        <div className="space-y-5">
          {/* Single Global GST Rate Card */}
          <form
            onSubmit={onSaveGlobalGst}
            className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 space-y-3"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-lg flex-1 space-y-1.5">
                <label htmlFor="global-gst-rate" className="block text-sm font-semibold text-[#0F172A]">
                  GST Rate (%)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="global-gst-rate"
                    type="number"
                    min={0}
                    max={28}
                    step={1}
                    value={gstRateInput}
                    onChange={(e) => setGstRateInput(e.target.value)}
                    className="h-[38px] w-32 rounded-[8px] border border-[#CBD5E1] px-3 text-sm tabular-nums"
                  />
                  <button
                    type="submit"
                    disabled={savingGst}
                    className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    {savingGst && <Loader2 className="h-4 w-4 animate-spin" />}
                    {savingGst ? 'Saving...' : 'Save GST Rate'}
                  </button>
                </div>
                <p className="text-xs text-[#64748B]">
                  One rate applies to all products. Prices are GST inclusive. Existing issued invoices are not changed.
                </p>
              </div>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                GST Billing Profiles
              </h2>
              <p className="text-xs text-[#64748B]">
                Manage multiple GSTIN registrations, bank accounts, and sequential invoice prefixes.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateProfile}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white hover:bg-[#1D4ED8]"
            >
              <Plus className="h-4 w-4" />
              Add Billing Profile
            </button>
          </div>

          {profilesQuery.isLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="h-44 animate-pulse rounded-[10px] bg-white" />
              <div className="h-44 animate-pulse rounded-[10px] bg-white" />
            </div>
          ) : profiles.length === 0 ? (
            <div className="rounded-[10px] border border-[#E2E8F0] bg-white p-12 text-center">
              <Building2 className="mx-auto h-9 w-9 text-[#94A3B8]" />
              <p className="mt-3 text-sm font-semibold text-[#0F172A]">No billing profiles yet</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Add your first GST registration to create and issue tax invoices.
              </p>
              <button
                type="button"
                onClick={openCreateProfile}
                className="mt-4 inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-4 text-sm font-medium text-white"
              >
                <Plus className="h-4 w-4" />
                Add First Billing Profile
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {profiles.map((profile, idx) => (
                <div
                  key={profile.id}
                  className={`rounded-[10px] border bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${
                    profile.isDefault ? 'border-[#2563EB]' : 'border-[#E2E8F0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {profile.logoUrl && (
                        <img
                          src={cld(profile.logoUrl, 120)}
                          alt={profile.label}
                          className="h-11 w-11 shrink-0 rounded-[8px] border border-[#E2E8F0] object-contain p-1"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-semibold text-[#0F172A]">{profile.label}</h3>
                          {profile.isDefault && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#2563EB]">
                              <Star className="h-3 w-3 fill-current" /> Default
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-[#475569]">{profile.legalName}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleActiveMutation.mutate(profile.id)}
                      title="Toggle active status"
                    >
                      <StatusChip status={profile.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-[8px] bg-[#F8FAFC] p-3 text-xs">
                    <div>
                      <span className="text-[#64748B]">GSTIN:</span>{' '}
                      <span className="font-mono font-semibold text-[#0F172A]">{profile.gstin}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B]">Prefix:</span>{' '}
                      <span className="font-mono font-semibold text-[#0F172A]">
                        {profile.invoicePrefix}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B]">State:</span>{' '}
                      <span className="font-medium text-[#0F172A]">
                        {profile.state} ({profile.stateCode})
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B]">Invoices:</span>{' '}
                      <span className="font-medium text-[#0F172A]">
                        {profile._count?.invoices ?? 0}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3">
                    <div className="flex items-center gap-2">
                      {!profile.isDefault && profile.isActive && (
                        <button
                          type="button"
                          onClick={() => setDefaultMutation.mutate(profile.id)}
                          className="rounded-[6px] border border-[#CBD5E1] px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                        >
                          Set as default
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveProfile(idx, -1)}
                        aria-label="Move profile up"
                        className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === profiles.length - 1}
                        onClick={() => moveProfile(idx, 1)}
                        aria-label="Move profile down"
                        className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditProfile(profile)}
                        aria-label={`Edit ${profile.label}`}
                        className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingProfile(profile)}
                        aria-label={`Delete ${profile.label}`}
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
        </div>
      )}

      {/* Tab 3: Account */}
      {tab === 'account' && (
        <form
          onSubmit={pwForm.handleSubmit(onSubmitPassword)}
          className="rounded-[10px] border border-[#E2E8F0] bg-white p-6 space-y-4 max-w-md"
        >
          <h2 className="text-base font-semibold text-[#0F172A]">Change Admin Password</h2>
          <FormField
            label="Current Password"
            htmlFor="pw-cur"
            required
            error={pwForm.formState.errors.currentPassword?.message}
          >
            <input
              id="pw-cur"
              type="password"
              className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
              {...pwForm.register('currentPassword')}
            />
          </FormField>
          <FormField
            label="New Password"
            htmlFor="pw-new"
            required
            error={pwForm.formState.errors.newPassword?.message}
          >
            <input
              id="pw-new"
              type="password"
              className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
              {...pwForm.register('newPassword')}
            />
          </FormField>
          <FormField
            label="Confirm New Password"
            htmlFor="pw-conf"
            required
            error={pwForm.formState.errors.confirmPassword?.message}
          >
            <input
              id="pw-conf"
              type="password"
              className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
              {...pwForm.register('confirmPassword')}
            />
          </FormField>
          <button
            type="submit"
            disabled={pwForm.formState.isSubmitting}
            className="h-[38px] rounded-[8px] bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {pwForm.formState.isSubmitting ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}

      {/* Add / Edit Billing Profile Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingProfile ? `Edit Profile: ${editingProfile.label}` : 'Add Billing Profile'}
        widthClass="max-w-xl"
      >
        <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Profile Label"
              htmlFor="bp-label"
              required
              error={profileForm.formState.errors.label?.message}
            >
              <input
                id="bp-label"
                type="text"
                placeholder="e.g. Surat Main"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...profileForm.register('label')}
              />
            </FormField>
            <FormField
              label="Legal Name"
              htmlFor="bp-legal"
              required
              error={profileForm.formState.errors.legalName?.message}
            >
              <input
                id="bp-legal"
                type="text"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...profileForm.register('legalName')}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="GSTIN"
              htmlFor="bp-gstin"
              required
              error={profileForm.formState.errors.gstin?.message}
              hint="Auto-fills State and PAN from GSTIN"
            >
              <input
                id="bp-gstin"
                type="text"
                maxLength={15}
                placeholder="24AABCS1429B1Z1"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 font-mono text-sm uppercase"
                {...profileForm.register('gstin', {
                  onChange: (e) => handleGstinInput(e.target.value),
                })}
              />
            </FormField>
            <FormField label="PAN" htmlFor="bp-pan" error={profileForm.formState.errors.pan?.message}>
              <input
                id="bp-pan"
                type="text"
                maxLength={10}
                placeholder="AABCS1429B"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 font-mono text-sm uppercase"
                {...profileForm.register('pan')}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Trade Name (Optional)"
              htmlFor="bp-trade"
              error={profileForm.formState.errors.tradeName?.message}
            >
              <input
                id="bp-trade"
                type="text"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...profileForm.register('tradeName')}
              />
            </FormField>
            <FormField
              label="Invoice Prefix (2–6 chars)"
              htmlFor="bp-prefix"
              required
              error={profileForm.formState.errors.invoicePrefix?.message}
              hint={`Live preview: ${previewInvoiceNo}${previewInvoiceNo.length > 16 ? ' (>16 chars!)' : ''}`}
            >
              <input
                id="bp-prefix"
                type="text"
                maxLength={6}
                placeholder="SE1"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 font-mono text-sm uppercase"
                {...profileForm.register('invoicePrefix', {
                  onChange: (e) =>
                    profileForm.setValue(
                      'invoicePrefix',
                      String(e.target.value)
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, '')
                        .slice(0, 6),
                      { shouldValidate: true }
                    ),
                })}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Address Line 1"
              htmlFor="bp-addr1"
              required
              error={profileForm.formState.errors.addressLine1?.message}
            >
              <input
                id="bp-addr1"
                type="text"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...profileForm.register('addressLine1')}
              />
            </FormField>
            <FormField
              label="Address Line 2"
              htmlFor="bp-addr2"
              error={profileForm.formState.errors.addressLine2?.message}
            >
              <input
                id="bp-addr2"
                type="text"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...profileForm.register('addressLine2')}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              label="City"
              htmlFor="bp-city"
              required
              error={profileForm.formState.errors.city?.message}
            >
              <input
                id="bp-city"
                type="text"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...profileForm.register('city')}
              />
            </FormField>
            <FormField
              label="State (GST Code)"
              htmlFor="bp-state"
              required
              error={profileForm.formState.errors.stateCode?.message}
            >
              <Controller
                control={profileForm.control}
                name="stateCode"
                render={({ field }) => (
                  <select
                    id="bp-state"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm"
                  >
                    {(statesQuery.data ?? [{ code: '24', name: 'Gujarat' }]).map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                )}
              />
            </FormField>
            <FormField
              label="Pincode"
              htmlFor="bp-pin"
              required
              error={profileForm.formState.errors.pincode?.message}
            >
              <input
                id="bp-pin"
                type="text"
                maxLength={6}
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...profileForm.register('pincode')}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Phone" htmlFor="bp-phone" error={profileForm.formState.errors.phone?.message}>
              <input
                id="bp-phone"
                type="text"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...profileForm.register('phone')}
              />
            </FormField>
            <FormField label="Email" htmlFor="bp-email" error={profileForm.formState.errors.email?.message}>
              <input
                id="bp-email"
                type="email"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...profileForm.register('email')}
              />
            </FormField>
          </div>

          <div className="border-t border-[#E2E8F0] pt-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Bank, UPI &amp; Terms
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Bank Name" htmlFor="bp-bank">
                <input
                  id="bp-bank"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...profileForm.register('bankName')}
                />
              </FormField>
              <FormField label="Account Number" htmlFor="bp-acc">
                <input
                  id="bp-acc"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...profileForm.register('bankAccountNo')}
                />
              </FormField>
              <FormField
                label="IFSC Code"
                htmlFor="bp-ifsc"
                error={profileForm.formState.errors.bankIfsc?.message}
              >
                <input
                  id="bp-ifsc"
                  type="text"
                  maxLength={11}
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 font-mono text-sm uppercase"
                  {...profileForm.register('bankIfsc')}
                />
              </FormField>
              <FormField label="Branch" htmlFor="bp-branch">
                <input
                  id="bp-branch"
                  type="text"
                  className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                  {...profileForm.register('bankBranch')}
                />
              </FormField>
            </div>
            <FormField label="UPI ID" htmlFor="bp-upi">
              <input
                id="bp-upi"
                type="text"
                className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] px-3 text-sm"
                {...profileForm.register('upiId')}
              />
            </FormField>
            <FormField label="Default Invoice Terms" htmlFor="bp-terms">
              <textarea
                id="bp-terms"
                rows={3}
                className="w-full rounded-[8px] border border-[#CBD5E1] p-3 text-sm"
                {...profileForm.register('invoiceTerms')}
              />
            </FormField>
          </div>

          <FormField label="Invoice Logo (optional, max 1)" htmlFor="bp-logo">
            <ImageUploader
              folder="logo"
              maxFiles={1}
              value={profileLogos}
              onChange={setProfileLogos}
              label="Upload profile invoice logo"
            />
          </FormField>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm text-[#0F172A]">
              <input type="checkbox" className="h-4 w-4 rounded" {...profileForm.register('isActive')} />
              Active profile
            </label>
            {!editingProfile && (
              <label className="flex items-center gap-2 text-sm text-[#0F172A]">
                <input type="checkbox" className="h-4 w-4 rounded" {...profileForm.register('isDefault')} />
                Set as default profile
              </label>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="h-[38px] rounded-[8px] border border-[#CBD5E1] px-4 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={profileForm.formState.isSubmitting}
              className="inline-flex h-[38px] items-center gap-2 rounded-[8px] bg-[#2563EB] px-4 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {profileForm.formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingProfile ? 'Save Profile' : 'Create Profile'}
            </button>
          </div>
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deletingProfile)}
        title="Delete Billing Profile"
        description={`Delete "${deletingProfile?.label}"? Profiles with existing invoices cannot be deleted and must be deactivated instead.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeletingProfile(null)}
        onConfirm={() => deletingProfile && deleteMutation.mutate(deletingProfile.id)}
      />
    </div>
  );
}
