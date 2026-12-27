import { Coffee } from 'lucide-react';
import { formatMoney } from '../lib/constants';
import type { SupporterEntry, SupporterFilter } from '../types';

interface SupportersLedgerProps {
  supporters: SupporterEntry[];
  filter: SupporterFilter;
  onFilterChange: (next: SupporterFilter) => void;
  earlierCount: number;
  earlierTotal: number;
  totalRaised: number;
  totalSupporters: number;
  currencySymbol: string;
  loading: boolean;
}

const AVATAR_TONES = [
  'bg-[#EAF0FC] text-[#2F63D4]',
  'bg-[#EEF2F6] text-[#3B4A5E]',
  'bg-[#F3EEF8] text-[#60428A]',
  'bg-[#EBF4F0] text-[#2D6A54]',
  'bg-[#FBF1E8] text-[#8E5322]',
];

function getAvatarTone(name: string, isAnonymous: boolean): string {
  if (isAnonymous) return 'bg-surface-subtle text-muted';
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash + name.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[hash];
}

function getInitial(name: string, isAnonymous: boolean): string {
  if (isAnonymous) return 'S';
  return (name.trim().charAt(0) || 'S').toUpperCase();
}

export function SupportersLedger({
  supporters,
  filter,
  onFilterChange,
  earlierCount,
  earlierTotal,
  totalRaised,
  totalSupporters,
  currencySymbol,
  loading,
}: SupportersLedgerProps) {
  const visibleSupporters =
    filter === 'notes'
      ? supporters.filter((entry) => entry.note.trim().length > 0)
      : supporters;

  const hasGroupedRow = earlierCount > 0 || earlierTotal > 0;
  const noteCount = supporters.filter((entry) => entry.note.trim().length > 0).length;
  const unlistedCount = supporters.filter((entry) => entry.amount === 0).length;

  return (
    <section
      id="supporters"
      className="profile-card p-5 sm:p-6 scroll-mt-20"
      aria-labelledby="supporters-heading"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
        <div>
          <h2
            id="supporters-heading"
            className="font-display text-[18px] font-bold tracking-tight text-ink"
          >
            Supporters
          </h2>
          <p className="text-[13px] text-muted mt-0.5 tabular-nums">
            {totalSupporters} {totalSupporters === 1 ? 'supporter' : 'supporters'} ·{' '}
            {formatMoney(totalRaised, currencySymbol)} raised
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 bg-surface-subtle rounded-full self-start sm:self-auto"
          role="tablist"
          aria-label="Filter supporters"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => onFilterChange('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              filter === 'all'
                ? 'bg-surface text-accent shadow-xs'
                : 'text-muted hover:text-ink'
            }`}
          >
            All ({supporters.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'notes'}
            onClick={() => onFilterChange('notes')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              filter === 'notes'
                ? 'bg-surface text-accent shadow-xs'
                : 'text-muted hover:text-ink'
            }`}
          >
            With notes ({noteCount})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="divide-y divide-line">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="py-4 flex items-center justify-between gap-4 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-surface-subtle shrink-0" />
                <div className="space-y-2">
                  <div className="h-3.5 w-40 bg-surface-subtle rounded" />
                  <div className="h-3 w-20 bg-surface-subtle rounded" />
                </div>
              </div>
              <div className="h-4 w-12 bg-surface-subtle rounded" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {visibleSupporters.length > 0 ? (
            <ul className="divide-y divide-line">
              {visibleSupporters.map((entry) => {
                const displayName = entry.isAnonymous ? 'Supporter' : entry.name;
                return (
                  <li key={entry.id} className="py-4 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-sm shrink-0 mt-0.5 ${getAvatarTone(
                          entry.name,
                          entry.isAnonymous
                        )}`}
                        aria-hidden="true"
                      >
                        {getInitial(entry.name, entry.isAnonymous)}
                      </div>

                      <div className="min-w-0">
                        <p className="text-[14.5px] leading-snug text-ink">
                          <span className="font-bold">{displayName}</span>{' '}
                          <span className="text-muted">bought a coffee</span>
                        </p>
                        <p className="text-xs text-muted-soft mt-0.5">{entry.dateLabel}</p>

                        {entry.note.trim().length > 0 && (
                          <div className="mt-2.5 px-3.5 py-2.5 rounded-[10px] bg-accent-soft/75 border border-accent-border/70 text-[14px] leading-relaxed text-ink">
                            {entry.note.trim()}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 pt-0.5 text-right">
                      {entry.amount > 0 ? (
                        <span className="text-[15px] font-bold text-ink tabular-nums">
                          {formatMoney(entry.amount, currencySymbol)}
                        </span>
                      ) : (
                        <span
                          className="text-sm text-muted-soft tabular-nums"
                          aria-label="Amount unlisted"
                        >
                          —
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="py-10 text-center">
              <p className="text-sm text-muted mb-3">
                No supporters with written notes match this filter yet.
              </p>
              <button
                type="button"
                onClick={() => onFilterChange('all')}
                className="text-sm font-semibold text-accent hover:text-accent-hover underline underline-offset-4 cursor-pointer"
              >
                Show all supporters
              </button>
            </div>
          )}

          {filter === 'all' && hasGroupedRow && (
            <div className="py-4 border-t border-line flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-full bg-surface-subtle text-muted flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <Coffee className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-ink">
                    {earlierCount > 0
                      ? `${earlierCount} earlier ${earlierCount === 1 ? 'supporter' : 'supporters'}`
                      : unlistedCount > 0
                        ? `Combined total for ${unlistedCount} unlisted ${unlistedCount === 1 ? 'tip' : 'tips'}`
                        : 'Additional confirmed tips'}
                  </p>
                  <p className="text-xs text-muted-soft">Reconciles with goal progress</p>
                </div>
              </div>
              <span className="text-[15px] font-bold text-ink tabular-nums shrink-0">
                {formatMoney(earlierTotal, currencySymbol)}
              </span>
            </div>
          )}

          <div className="pt-4 mt-1 border-t border-line-strong/70 flex items-baseline justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-ink">Total raised</p>
              <p className="text-xs text-muted tabular-nums mt-0.5">
                {totalSupporters} {totalSupporters === 1 ? 'supporter' : 'supporters'}
                {filter === 'notes' ? ' across all tips' : ''}
              </p>
            </div>
            <p className="font-display text-2xl font-extrabold tracking-tight text-accent tabular-nums">
              {formatMoney(totalRaised, currencySymbol)}
            </p>
          </div>
        </>
      )}
    </section>
  );
}
