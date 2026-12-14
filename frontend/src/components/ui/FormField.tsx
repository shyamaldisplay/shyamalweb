import type { ReactNode } from 'react';
import clsx from 'clsx';

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required,
  error,
  hint,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={clsx('space-y-1.5', className)}>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-[#0F172A]"
      >
        {label}
        {required && <span className="ml-0.5 text-[#DC2626]">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-[#64748B]">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}
    </div>
  );
}
