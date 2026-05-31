import { Spinner } from '../ui/Spinner.js';

export function LoadingOverlay({ show }: { show: boolean }) {
  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[9998] flex justify-center items-center bg-black/60 backdrop-blur-[2px]">
      <Spinner />
    </div>
  );
}
