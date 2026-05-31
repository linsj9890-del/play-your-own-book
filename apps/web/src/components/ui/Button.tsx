import { type ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'epic' | 'ghost';
}

export function Button({ variant = 'primary', className = '', children, ...props }: ButtonProps) {
  const base = 'px-5 py-3 font-bold cursor-pointer rounded transition-all duration-300 tracking-wider';
  const variants: Record<string, string> = {
    primary:
      'bg-transparent border border-[var(--color-theme)] text-[var(--color-theme)] hover:bg-[var(--color-theme)] hover:text-black hover:[box-shadow:0_0_20px_var(--color-theme)]',
    secondary:
      'bg-transparent border border-[#555] text-[#aaa] hover:bg-[#333] hover:text-white hover:border-white',
    epic: 'bg-transparent border border-[var(--color-theme-gold)] text-[var(--color-theme-gold)] hover:bg-[var(--color-theme-gold)] hover:text-black hover:[box-shadow:0_0_20px_var(--color-theme-gold)]',
    ghost:
      'bg-transparent border border-transparent text-[#888] hover:text-white hover:border-[var(--color-theme)]',
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${props.disabled ? '!border-[#444] !text-[#444] !cursor-not-allowed !bg-transparent ![box-shadow:none]' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
