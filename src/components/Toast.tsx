import { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';

/** A short message at the bottom of the screen that disappears after a few seconds. */
export function Toast({ message, onClose }: { message: string | null; onClose: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onClose, 4000);
    return () => window.clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-2rem)] max-w-md">
      <div role="status" className="flex items-start gap-3 rounded-2xl bg-[#04333D] px-4 py-3 text-[13.5px] text-white shadow-2xl">
        <CheckCircle2 className="w-5 h-5 text-[#5EEAD4] shrink-0 mt-0.5" />
        <p className="flex-1">{message}</p>
        <button type="button" onClick={onClose} aria-label="Dismiss" className="text-white/70 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
