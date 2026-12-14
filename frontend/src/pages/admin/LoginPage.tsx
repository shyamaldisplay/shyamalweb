import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { apiPost, extractApiError } from '../../lib/api';
import { queryKeys } from '../../lib/queryKeys';
import { Logo } from '../../components/ui/Logo';
import { FormField } from '../../components/ui/FormField';
import type { AdminUser } from '../../types';

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { isAuthenticated, isLoading } = useAdminAuth(true);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (!isLoading && isAuthenticated) {
    const dest = (location.state as { from?: string } | null)?.from || '/admin';
    return <Navigate to={dest} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const res = await apiPost<{ admin: AdminUser }>('/admin/auth/login', values);
      queryClient.setQueryData(queryKeys.admin.me, res.admin);
      toast.success('Welcome back');
      const dest = (location.state as { from?: string } | null)?.from || '/admin';
      navigate(dest, { replace: true });
    } catch (err) {
      const parsed = extractApiError(err, 'Login failed');
      if (parsed.status === 429) {
        setServerError(parsed.message || 'Too many login attempts. Please wait 15 minutes.');
      } else {
        setServerError(parsed.message);
      }
    }
  };

  return (
    <div className="admin-theme flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4">
      <div className="w-full max-w-md rounded-[10px] border border-[#E2E8F0] bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo height={48} />
          <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Admin Sign In</h1>
          <p className="mt-1 text-xs text-[#64748B]">
            Manage products, inquiries, customers, and GST billing
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mb-4 rounded-[8px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField label="Email Address" htmlFor="login-email" required error={errors.email?.message}>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="admin@shyamalsign.in"
              className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              {...register('email')}
            />
          </FormField>

          <FormField
            label="Password"
            htmlFor="login-password"
            required
            error={errors.password?.message}
          >
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              className="h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              {...register('password')}
            />
          </FormField>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-[38px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#2563EB] px-4 text-sm font-semibold text-white hover:bg-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
