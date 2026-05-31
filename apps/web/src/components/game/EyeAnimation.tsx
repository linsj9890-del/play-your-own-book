import { useEffect, useState } from 'react';

interface EyeAnimationProps {
  play: boolean;
  onComplete?: () => void;
}

export function EyeAnimation({ play, onComplete }: EyeAnimationProps) {
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!play) return;

    setVisible(true);
    setOpen(false);

    const openTimer = setTimeout(() => setOpen(true), 1000);
    const closeTimer = setTimeout(() => {
      setVisible(false);
      setOpen(false);
      onComplete?.();
    }, 4000);

    return () => {
      clearTimeout(openTimer);
      clearTimeout(closeTimer);
    };
  }, [play, onComplete]);

  if (!visible) return null;

  return (
    <div className={`eye-overlay ${open ? 'eyes-open' : ''}`}>
      <div className="eyelid top" />
      <div className="eyelid bottom" />
    </div>
  );
}
