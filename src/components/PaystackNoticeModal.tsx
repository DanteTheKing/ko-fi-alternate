import { X } from 'lucide-react';
import { useEffect } from 'react';

interface PaystackNoticeModalProps {
  open: boolean;
  displayName: string;
  onClose: () => void;
}

export function PaystackNoticeModal({
  open,
  displayName,
  onClose,
}: PaystackNoticeModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paystack-notice-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-surface border border-line rounded-[14px] p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-3">
          <h2
            id="paystack-notice-title"
            className="font-display text-xl font-bold tracking-tight text-ink"
          >
            Tip link coming shortly
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notice"
            className="p-1.5 -mr-1.5 -mt-1 text-muted hover:text-ink transition-colors rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[14.5px] leading-relaxed text-muted mb-6">
          {displayName} hasn’t added a live Paystack checkout link yet. Please check back soon.
        </p>
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-semibold bg-accent text-white rounded-full hover:bg-accent-hover transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
