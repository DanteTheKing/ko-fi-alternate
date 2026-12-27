import { useEffect } from 'react';
import { formatKes, type UsdKesRateState } from '../lib/exchangeRate';

interface WelcomeNoteModalProps {
  open: boolean;
  onClose: () => void;
  kesRate: UsdKesRateState;
}

export function WelcomeNoteModal({ open, onClose, kesRate }: WelcomeNoteModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const { rate, loading } = kesRate;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-[2px] px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-note-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-surface border border-line rounded-[18px] p-5 sm:p-6 shadow-2xl max-h-[90dvh] overflow-y-auto overscroll-contain"
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="welcome-note-title"
          className="font-display text-[19px] font-extrabold tracking-tight text-ink mb-3"
        >
          A quick note
        </h2>

        <p className="text-[14.5px] leading-[1.65] text-ink/85 mb-3">
          This is my own private page I made. PayPal has very high commission rates and takes a lot out of me, so I prefer this as a recommended donation site instead.
        </p>

        <p className="text-[14.5px] leading-[1.65] text-ink/85 mb-6 tabular-nums">
          You will see KES when you visit, which is my country’s conversion rate, so keep in mind that{' '}
          {rate !== null ? (
            <span className="whitespace-nowrap">$1 = {formatKes(rate, 2)} KES</span>
          ) : loading ? (
            'the live KES rate is loading'
          ) : (
            'the current USD to KES rate applies'
          )}
          .
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] h-11 px-6 rounded-full bg-accent hover:bg-accent-hover active:scale-[0.99] text-white font-display font-bold text-[15px] transition-all shadow-sm cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Okay
        </button>
      </div>
    </div>
  );
}
