import { LucideIcon } from 'lucide-react';

interface AuthFieldProps {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
  placeholder: string;
  value: string;
  error?: string;
  icon: LucideIcon;
  onChange: (value: string) => void;
}

/**
 * Accessible form input with leading icon and inline validation message.
 */
export function AuthField({
  id,
  name,
  label,
  type,
  autoComplete,
  placeholder,
  value,
  error,
  icon: Icon,
  onChange,
}: AuthFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-200">
        {label}
      </label>
      <div className="relative mt-1.5">
        <Icon
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          id={id}
          name={name}
          type={type}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          placeholder={placeholder}
          className="w-full rounded-xl border border-white/15 bg-slate-900/80 py-2.5 pr-3 pl-10 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
        />
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}
