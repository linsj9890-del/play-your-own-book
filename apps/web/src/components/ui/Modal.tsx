import type { ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ open, onClose, children }: ModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/95 z-[10000] flex justify-center items-center backdrop-blur-[5px]"
      style={{ display: open ? 'flex' : 'none' }}
    >
      <div className="bg-[#0a0a0a] border border-[var(--color-theme-gold)] max-w-[800px] w-[90%] max-h-[90vh] p-12 rounded-lg overflow-y-auto text-center font-serif animate-[fadeIn_1s_ease] flex flex-col">
        {children}
        <button
          onClick={onClose}
          className="mt-6 px-4 py-2 border border-[#555] text-[#aaa] rounded hover:bg-[#333] hover:text-white transition-colors"
        >
          关闭
        </button>
      </div>
    </div>
  );
}
