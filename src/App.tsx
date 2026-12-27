import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowUpRight,
  Check,
  Coffee,
  Share2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OwnerStudioDrawer } from './components/OwnerStudioDrawer';
import { PaystackNoticeModal } from './components/PaystackNoticeModal';
import { SupportersLedger } from './components/SupportersLedger';
import {
  COVER_BANNER_URL,
  CREATOR_TAGS,
  formatMoney,
  INITIAL_PROFILE,
  INITIAL_SUPPORTERS,
  isValidHttpsUrl,
  PROFILE_AVATAR_URL,
} from './lib/constants';
import { auth } from './lib/firebase';
import { fetchTipJarData } from './lib/tipJarService';
import type { CreatorProfileData, SupporterEntry, SupporterFilter, ToastMessage } from './types';

function TipJarPage() {
  const [profile, setProfile] = useState<CreatorProfileData>(INITIAL_PROFILE);
  const [hasCloudProfile, setHasCloudProfile] = useState(false);
  const [supporters, setSupporters] = useState<SupporterEntry[]>(INITIAL_SUPPORTERS);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<SupporterFilter>('all');

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [ownerOpen, setOwnerOpen] = useState(false);
  const [autoAuthNonce, setAutoAuthNonce] = useState(0);
  const [paystackNoticeOpen, setPaystackNoticeOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [coverFailed, setCoverFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [progressMounted, setProgressMounted] = useState(false);

  const avatarTapTimes = useRef<number[]>([]);

  const notify = useCallback((text: string, tone: 'neutral' | 'error' = 'neutral') => {
    const id = `${Date.now()}`;
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3200);
  }, []);

  const openOwnerShortcut = useCallback(() => {
    setOwnerOpen(true);
    setAutoAuthNonce((count) => count + 1);
  }, []);

  const closeOwnerDrawer = useCallback(() => {
    setOwnerOpen(false);
    if (window.location.hash === '#owner') {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  }, []);

  const loadData = useCallback(async () => {
    try {
      const result = await fetchTipJarData();
      if (result.profile) {
        setProfile(result.profile);
        setHasCloudProfile(true);
      } else {
        setProfile(INITIAL_PROFILE);
        setHasCloudProfile(false);
      }

      if (result.supporters.length > 0 || result.profile) {
        setSupporters(result.supporters);
      } else {
        setSupporters(INITIAL_SUPPORTERS);
      }
    } catch {
      // Keep baseline display gracefully when offline or awaiting initial setup
      setProfile((current) => current);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setProgressMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  // Discreet owner shortcut: Ctrl+Shift+O / Cmd+Shift+O or #owner URL hash
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        openOwnerShortcut();
      }
    };

    const handleHashChange = () => {
      if (window.location.hash === '#owner') {
        openOwnerShortcut();
      }
    };

    if (window.location.hash === '#owner') {
      openOwnerShortcut();
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [openOwnerShortcut]);

  // Triple-click avatar shortcut for touch/mobile convenience
  const handleAvatarClick = () => {
    const now = Date.now();
    const recent = avatarTapTimes.current.filter((ts) => now - ts < 1000);
    recent.push(now);
    avatarTapTimes.current = recent;
    if (recent.length >= 3) {
      avatarTapTimes.current = [];
      openOwnerShortcut();
    }
  };

  const individualTotal = useMemo(
    () =>
      supporters.reduce(
        (sum, entry) => sum + (Number.isFinite(entry.amount) ? entry.amount : 0),
        0
      ),
    [supporters]
  );

  const totalRaised = useMemo(
    () => individualTotal + (profile.earlierSupportersTotal || 0),
    [individualTotal, profile.earlierSupportersTotal]
  );

  const totalSupporters = useMemo(
    () => supporters.length + (profile.earlierSupportersCount || 0),
    [supporters.length, profile.earlierSupportersCount]
  );

  const goalAmount = profile.goalAmount > 0 ? profile.goalAmount : 1000;
  const remainingAmount = Math.max(0, goalAmount - totalRaised);
  const progressRatio = Math.min(1, Math.max(0, totalRaised / goalAmount));
  const progressPercent = Math.round(progressRatio * 100);
  const hasValidPaystackUrl =
    profile.paystackUrl.trim().length > 0 && isValidHttpsUrl(profile.paystackUrl);

  const handleTipClick = () => {
    if (!hasValidPaystackUrl) {
      setPaystackNoticeOpen(true);
      return;
    }
    const anchor = document.createElement('a');
    anchor.href = profile.paystackUrl.trim();
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.click();
  };

  const handleCopyLink = async () => {
    try {
      const shareUrl = `${window.location.origin}${window.location.pathname}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      notify('Page link copied.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      notify('Copy link from your browser address bar.', 'error');
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col">
      {/* Clean Minimal Top Bar — no brand logo or owner button */}
      <header className="sticky top-0 z-30 h-[60px] bg-surface/95 backdrop-blur-sm border-b border-line">
        <div className="max-w-[952px] mx-auto px-4 h-full flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full overflow-hidden bg-surface-subtle border border-line shrink-0">
              {!avatarFailed ? (
                <img
                  src={PROFILE_AVATAR_URL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-display font-bold text-sm text-accent">
                  {profile.displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <span className="font-display font-bold text-[16px] text-ink truncate">
              {profile.displayName}
            </span>
          </a>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-ink bg-surface border border-line rounded-full hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-accent" /> : <Share2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Share'}</span>
            </button>
            <button
              type="button"
              onClick={handleTipClick}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-bold bg-accent text-white rounded-full hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <Coffee className="w-3.5 h-3.5" />
              Support
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Full-Width Cover Banner */}
        <section className="relative w-full h-[170px] sm:h-[220px] md:h-[260px] overflow-hidden bg-gradient-to-br from-[#467CEB] via-[#3A6BD6] to-[#24469B]">
          {!coverFailed && (
            <img
              src={COVER_BANNER_URL}
              alt={`${profile.displayName} cover banner`}
              referrerPolicy="no-referrer"
              onError={() => setCoverFailed(true)}
              className="w-full h-full object-cover object-center"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-t from-ink/25 via-transparent to-transparent pointer-events-none"
            aria-hidden="true"
          />
        </section>

        {/* Overlapping Profile Header */}
        <section className="bg-surface border-b border-line">
          <div className="max-w-[952px] mx-auto px-4 pb-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <div
                  onClick={handleAvatarClick}
                  className="relative -mt-[46px] sm:-mt-[54px] w-[92px] h-[92px] sm:w-[115px] sm:h-[115px] rounded-full overflow-hidden bg-surface border-[3px] border-white shrink-0 select-none"
                  style={{ boxShadow: '0 4px 20px rgba(70, 124, 235, 0.22)' }}
                >
                  {!avatarFailed ? (
                    <img
                      src={PROFILE_AVATAR_URL}
                      alt={profile.displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-accent-soft font-display text-4xl font-extrabold text-accent">
                      {profile.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="min-w-0 pb-1">
                  <h1 className="font-display text-[22px] sm:text-[26px] font-extrabold tracking-tight text-ink leading-tight truncate">
                    {profile.displayName}
                  </h1>
                  <p className="text-[14px] text-muted truncate mt-0.5">
                    @{profile.handle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 sm:pb-1">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-2 px-4 py-2 text-[14px] font-semibold text-ink bg-surface border border-line-strong/80 rounded-full hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-accent" /> : <Share2 className="w-4 h-4" />}
                  {copied ? 'Link copied' : 'Share'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Two-Column Creator Card Layout */}
        <section className="max-w-[952px] mx-auto px-4 pt-5 pb-16">
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)] gap-4 items-start">
            {/* Left Sidebar Column */}
            <aside className="space-y-4">
              {/* Support Goal Card */}
              <div id="progress" className="profile-card p-5 scroll-mt-20">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="font-display text-[17px] font-bold text-ink">
                    Support
                  </h2>
                  <span className="text-xs font-semibold text-muted tabular-nums">
                    {formatMoney(totalRaised, profile.currencySymbol)} /{' '}
                    {formatMoney(goalAmount, profile.currencySymbol)}
                  </span>
                </div>

                <div
                  className="w-full h-3 bg-accent-soft rounded-full overflow-hidden border border-accent-border/50"
                  role="progressbar"
                  aria-valuenow={Math.round(totalRaised)}
                  aria-valuemin={0}
                  aria-valuemax={Math.round(goalAmount)}
                  aria-label={`Support goal progress: ${progressPercent}% of goal`}
                >
                  <div
                    className="h-full bg-accent-bright rounded-full progress-fill-reveal"
                    style={{
                      transform: `scaleX(${progressMounted ? progressRatio : 0})`,
                    }}
                  />
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2 text-[14px]">
                  <p className="text-ink">
                    <span className="font-extrabold tabular-nums">{progressPercent}%</span>{' '}
                    <span className="text-muted">of goal</span>
                  </p>
                  <p className="text-xs text-muted tabular-nums">
                    {remainingAmount > 0
                      ? `${formatMoney(remainingAmount, profile.currencySymbol)} left`
                      : 'Goal reached'}
                  </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-line flex items-center justify-between text-xs text-muted tabular-nums">
                  <span>
                    {totalSupporters} {totalSupporters === 1 ? 'supporter' : 'supporters'}
                  </span>
                  <span>One-time tips</span>
                </div>
              </div>

              {/* About Card */}
              <div className="profile-card p-5">
                <h2 className="font-display text-[17px] font-bold text-ink mb-2.5">
                  About
                </h2>
                <p className="text-[14px] leading-[1.65] text-ink/85">
                  {profile.bio}
                </p>

                <p className="mt-4 pt-3.5 border-t border-line text-[12px] leading-relaxed text-muted flex flex-wrap gap-x-2 gap-y-1">
                  {CREATOR_TAGS.map((tag, idx) => (
                    <span key={tag} className="inline-flex items-center gap-2">
                      <span>{tag}</span>
                      {idx < CREATOR_TAGS.length - 1 && (
                        <span className="text-line-strong" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </p>
              </div>

            </aside>

            {/* Right Main Column */}
            <div className="space-y-4">
              {/* Support / Tip Card */}
              <section className="profile-card p-5 sm:p-6" aria-labelledby="tip-card-heading">
                <h2
                  id="tip-card-heading"
                  className="font-display text-[19px] font-extrabold text-ink tracking-tight"
                >
                  Buy a Coffee for <span className="text-accent">{profile.displayName}</span>
                </h2>

                <button
                  type="button"
                  onClick={handleTipClick}
                  className="mt-4 w-full h-12 rounded-full bg-accent hover:bg-accent-hover text-white font-display font-bold text-[15px] inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  Tip On Paystack
                  <ArrowUpRight className="w-4 h-4" />
                </button>

                <p className="mt-2.5 text-center text-[12px] text-muted">
                  Opens Paystack checkout in a new tab.
                </p>
              </section>

              {/* Supporters Feed Card */}
              <SupportersLedger
                supporters={supporters}
                filter={filter}
                onFilterChange={setFilter}
                earlierCount={profile.earlierSupportersCount}
                earlierTotal={profile.earlierSupportersTotal}
                totalRaised={totalRaised}
                totalSupporters={totalSupporters}
                currencySymbol={profile.currencySymbol}
                loading={loading}
              />
            </div>
          </div>
        </section>
      </main>

      {/* Clean Footer — no brand watermark, no visible login button */}
      <footer className="border-t border-line bg-surface">
        <div className="max-w-[952px] mx-auto px-4 py-5 flex items-center justify-end text-xs text-muted">
          <button
            type="button"
            onClick={handleCopyLink}
            className="hover:text-ink transition-colors cursor-pointer"
          >
            {copied ? 'Link copied' : 'Share page'}
          </button>
        </div>
      </footer>

      {/* Hidden Owner Studio — opened via Ctrl/Cmd+Shift+O, #owner, or triple-click on avatar */}
      <OwnerStudioDrawer
        open={ownerOpen}
        onClose={closeOwnerDrawer}
        user={user}
        authReady={authReady}
        autoAuthNonce={autoAuthNonce}
        profile={profile}
        hasCloudProfile={hasCloudProfile}
        supporters={supporters}
        totalRaised={totalRaised}
        totalSupporters={totalSupporters}
        onRefresh={loadData}
        onNotify={notify}
      />

      <PaystackNoticeModal
        open={paystackNoticeOpen}
        displayName={profile.displayName}
        onClose={() => setPaystackNoticeOpen(false)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-xs font-semibold shadow-lg whitespace-nowrap ${
            toast.tone === 'error' ? 'bg-[#9B2C2C] text-white' : 'bg-ink text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TipJarPage />
    </ErrorBoundary>
  );
}
