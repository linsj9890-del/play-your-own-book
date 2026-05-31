import { type SelectHTMLAttributes } from 'react';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: { value: string; label: string }[];
}

export function Select({ label, options, className = '', ...props }: SelectProps) {
  return (
    <div className="flex-1">
      {label && <label className="block mb-1.5 text-xs text-[var(--color-text-muted)]">{label}</label>}
      <select
        className={`w-full bg-black/60 border border-[#333] text-white px-3 py-3 rounded outline-none font-sans transition-all duration-300 focus:border-[var(--color-theme)] focus:[box-shadow:0_0_15px_rgba(0,240,255,0.15)] ${className}`}
        {...props}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-[#111]">
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
