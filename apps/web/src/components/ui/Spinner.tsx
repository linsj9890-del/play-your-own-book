export function Spinner({ className = '' }: { className?: string }) {
  return (
    <div className={`w-10 h-10 border-[3px] border-[#333] border-t-[var(--color-theme)] rounded-full animate-[spin_0.8s_linear_infinite] ${className}`} />
  );
}
