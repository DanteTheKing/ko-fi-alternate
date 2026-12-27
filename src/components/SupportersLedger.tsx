import { ChevronDown, ChevronUp, Coffee, MessageCircle, Pin, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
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

const INITIAL_VISIBLE_COUNT = 6;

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
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expanded, setExpanded] = useState(false);

  const noteCount = useMemo(
    () => supporters.filter((entry) => entry.note.trim().length > 0).length,
    [supporters]
  );

  const amountCount = useMemo(
    () => supporters.filter((entry) => entry.amount > 0).length,
    [supporters]
  );

  const unlistedCount = useMemo(
    () => supporters.filter((entry) => entry.amount === 0).length,
    [supporters]
  );

  const filteredSupporters = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return supporters.filter((entry) => {
      if (filter === 'notes' && entry.note.trim().length === 0) return false;
      if (filter === 'amounts' && entry.amount <= 0) return false;
      if (!normalizedQuery) return true;
      const displayName = (entry.isAnonymous ? 'Supporter' : entry.name).toLowerCase();
      const note = entry.note.toLowerCase();
      const date = entry.dateLabel.toLowerCase();
      return (
        displayName.includes(normalizedQuery) ||
        note.includes(normalizedQuery) ||
        date.includes(normalizedQuery)
      );
    });
  }, [supporters, filter, searchQuery]);

  const shouldCollapse =
    filter === 'all' &&
    searchQuery.trim() === '' &&
    !expanded &&
    filteredSupporters.length > INITIAL_VISIBLE_COUNT;

  const visibleSupporters = shouldCollapse
    ? filteredSupporters.slice(0, INITIAL_VISIBLE_COUNT)
    : filteredSupporters;

  const hasGroupedRow = earlierCount > 0 || earlierTotal > 0;
  const hiddenCount = filteredSupporters.length - visibleSupporters.length;

  const handleClearSearch = () => {
    setSearchQuery('');
    setSearchOpen(false);
  };

  return (
    <section
      id="supporters"
      className="profile-card p-4 sm:p-6 scroll-mt-20"
      aria-labelledby="supporters-heading"
    >
      <div className="space-y-3 pb-4 border-b border-line">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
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

          <button
            type="button"
            onClick={() => {
              if (searchOpen) {
                handleClearSearch();
              } else {
                setSearchOpen(true);
              }
            }}
            aria-label={searchOpen ? 'Close search' : 'Search supporters'}
            aria-expanded={searchOpen}
            className="w-10 h-10 -mr-1 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-surface-subtle transition-colors shrink-0 cursor-pointer"
          >
            {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>
        </div>

        {searchOpen && (
          <div className="relative">
            <Search
              className="w-4 h-4 text-muted-soft absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search name or message…"
              aria-label="Search supporters by name or message"
              className="w-full h-11 pl-10 pr-10 text-[16px] sm:text-sm bg-surface-subtle border border-line rounded-full text-ink placeholder:text-muted-soft focus:outline-none focus:bg-surface focus:border-accent"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-ink absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 py-0.5"
          role="tablist"
          aria-label="Filter supporters"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => onFilterChange('all')}
            className={`px-3.5 min-h-[36px] text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              filter === 'all'
                ? 'bg-accent text-white shadow-xs'
                : 'bg-surface-subtle text-muted hover:text-ink'
            }`}
          >
            All ({supporters.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'notes'}
            onClick={() => onFilterChange('notes')}
            className={`px-3.5 min-h-[36px] text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              filter === 'notes'
                ? 'bg-accent text-white shadow-xs'
                : 'bg-surface-subtle text-muted hover:text-ink'
            }`}
          >
            With notes ({noteCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'amounts'}
            onClick={() => onFilterChange('amounts')}
            className={`px-3.5 min-h-[36px] text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              filter === 'amounts'
                ? 'bg-accent text-white shadow-xs'
                : 'bg-surface-subtle text-muted hover:text-ink'
            }`}
          >
            Amounts ({amountCount})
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
                  <div className="h-3.5 w-36 bg-surface-subtle rounded" />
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
                  <li key={entry.id} className="py-3.5 sm:py-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-display font-bold text-sm shrink-0 mt-0.5 ${getAvatarTone(
                          entry.name,
                          entry.isAnonymous
                        )}`}
                        aria-hidden="true"
                      >
                        {getInitial(entry.name, entry.isAnonymous)}
                      </div>

                      <div className="min-w-0">
                        {entry.pinned && (
                          <p className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-soft mb-0.5">
                            <Pin className="w-3 h-3" aria-hidden="true" />
                            Pinned
                          </p>
                        )}
                        <p className="text-[14.5px] leading-snug text-ink break-words">
                          <span className="font-bold">{displayName}</span>{' '}
                          <span className="text-muted">bought a coffee</span>
                        </p>
                        <p className="text-xs text-muted-soft mt-0.5">{entry.dateLabel}</p>

                        {entry.note.trim().length > 0 && (
                          <div className="mt-2 px-3.5 py-2.5 rounded-[10px] bg-accent-soft/75 border border-accent-border/70 text-[14px] leading-relaxed text-ink break-words">
                            {entry.note.trim()}
                          </div>
                        )}

                        {entry.creatorReply && (
                          <p className="mt-2 pl-3 border-l-2 border-line-strong text-[13px] leading-relaxed text-muted break-words">
                            <span className="font-semibold text-ink/80">Daniel replied:</span>{' '}
                            {entry.creatorReply}
                          </p>
                        )}

                        {entry.repliedViaDm && (
                          <p className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] text-muted-soft">
                            <MessageCircle className="w-3 h-3" aria-hidden="true" />
                            Replied with a direct message
                          </p>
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
                {searchQuery.trim()
                  ? `No supporters match “${searchQuery.trim()}”.`
                  : 'No supporters match this filter yet.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onFilterChange('all');
                  setSearchQuery('');
                }}
                className="text-sm font-semibold text-accent hover:text-accent-hover underline underline-offset-4 cursor-pointer min-h-[40px]"
              >
                Show all supporters
              </button>
            </div>
          )}

          {filter === 'all' && searchQuery.trim() === '' && filteredSupporters.length > INITIAL_VISIBLE_COUNT && (
            <div className="pt-2 pb-3 border-t border-line">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="w-full min-h-[44px] rounded-[10px] bg-surface-subtle hover:bg-accent-soft text-accent text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {expanded ? (
                  <>
                    Show fewer
                    <ChevronUp className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    Show all {filteredSupporters.length} supporters ({hiddenCount} more)
                    <ChevronDown className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}

          {filter === 'all' && searchQuery.trim() === '' && hasGroupedRow && (
            <div className="py-3.5 sm:py-4 border-t border-line flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface-subtle text-muted flex items-center justify-center shrink-0"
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
                  <p className="text-xs text-muted-soft">
                    {earlierCount > 0 && unlistedCount > 0
                      ? 'Includes unlisted amounts to reconcile with goal'
                      : 'Reconciles with goal progress'}
                  </p>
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
                {filter !== 'all' || searchQuery.trim() ? ' across all tips' : ''}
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
