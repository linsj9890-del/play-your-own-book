import { type InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, className = '', ...props }, ref) => {
    return (
      <div className="flex-1">
        {label && <label className="block mb-1.5 text-xs text-[var(--color-text-muted)]">{label}</label>}
        <input
          ref={ref}
          className={`w-full bg-black/60 border border-[#333] text-white px-3 py-3 rounded outline-none font-sans transition-all duration-300 focus:border-[var(--color-theme)] focus:[box-shadow:0_0_15px_rgba(0,240,255,0.15)] ${className}`}
          {...props}
        />
      </div>
    );
  },
);
Input.displayName = 'Input';
