import { useEffect } from 'react';
import { formatKes, type UsdKesRateState } from '../lib/exchangeRate';

interface WelcomeNoteModalProps {
  open: boolean;
  onClose: () => void;
  kesRate: UsdKesRateState;
}

const QUICK_USD_AMOUNTS = [5, 10, 25];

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
          className="font-display text-[19px] font-extrabold tracking-tight text-ink mb-2.5"
        >
          A quick note
        </h2>

        <p className="text-[14.5px] leading-[1.65] text-ink/85 mb-3.5">
          This is my own private page I made. PayPal has very high commission rates and takes a lot out of me, so I prefer this as a recommended donation site instead.
        </p>

        <div className="mb-5 p-3.5 rounded-[12px] bg-accent-soft/75 border border-accent-border/80 space-y-2">
          <p className="text-[13.5px] leading-[1.55] text-ink">
            You will see <span className="font-bold">KES</span> when you visit checkout, which is my country’s conversion rate, so keep in mind that{' '}
            {rate !== null ? (
              <span className="font-bold text-accent tabular-nums">
                $1 ≈ {formatKes(rate, 2)} KES
              </span>
            ) : loading ? (
              <span className="font-semibold text-muted">loading live KES rate…</span>
            ) : (
              <span className="font-semibold text-accent">
                the live USD → KES rate applies
              </span>
            )}
            .
          </p>

          {rate !== null && (
            <p className="text-[12px] text-muted tabular-nums flex flex-wrap gap-x-2 gap-y-0.5">
              {QUICK_USD_AMOUNTS.map((usd, idx) => (
                <span key={usd} className="inline-flex items-center gap-2">
                  <span>
                    ${usd} ≈ KSh {formatKes(usd * rate, 0)}
                  </span>
                  {idx < QUICK_USD_AMOUNTS.length - 1 && (
                    <span className="text-line-strong" aria-hidden="true">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          autoFocus
          className="w-full min-h-[44px] h-11 px-6 rounded-full bg-accent hover:bg-accent-hover active:scale-[0.99] text-white font-display font-bold text-[15px] transition-all shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Okay
        </button>
      </div>
    </div>
  );
}
