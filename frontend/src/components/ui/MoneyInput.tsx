import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { paiseToRupees, rupeesToPaise } from '../../lib/money';

interface MoneyInputProps {
  id?: string;
  value: number | null;
  onChange: (paise: number | null) => void;
  placeholder?: string;
  disabled?: boolean;
  allowEmpty?: boolean;
  className?: string;
}

export function MoneyInput({
  id,
  value,
  onChange,
  placeholder = '0.00',
  disabled = false,
  allowEmpty = true,
  className,
}: MoneyInputProps) {
  const [text, setText] = useState<string>(() => paiseToRupees(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(paiseToRupees(value));
    }
  }, [value, focused]);

  const handleChange = (raw: string) => {
    // Allow digits and at most one decimal point with up to 2 decimals
    if (!/^\d*(?:\.\d{0,2})?$/.test(raw)) {
      return;
    }
    setText(raw);
    if (raw === '') {
      onChange(allowEmpty ? null : 0);
      return;
    }
    const paise = rupeesToPaise(raw);
    if (paise !== null) {
      onChange(paise);
    }
  };

  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-[#64748B]">
        ₹
      </span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={text}
        disabled={disabled}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setText(paiseToRupees(value));
        }}
        onChange={(e) => handleChange(e.target.value)}
        className={clsx(
          'h-[38px] w-full rounded-[8px] border border-[#CBD5E1] bg-white pl-7 pr-3 text-sm text-[#0F172A] tabular-nums placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 disabled:bg-slate-100 disabled:text-slate-500',
          className
        )}
      />
    </div>
  );
}
