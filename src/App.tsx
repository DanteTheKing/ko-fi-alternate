import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Coffee,
  Share2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OwnerStudioDrawer } from './components/OwnerStudioDrawer';
import { PaystackNoticeModal } from './components/PaystackNoticeModal';
import { SupportersLedger } from './components/SupportersLedger';
import { WelcomeNoteModal } from './components/WelcomeNoteModal';
import {
  COVER_BANNER_URL,
  CREATOR_TAGS,
  formatMoney,
  INITIAL_PROFILE,
  INITIAL_SUPPORTERS,
  isValidHttpsUrl,
  PROFILE_AVATAR_URL,
} from './lib/constants';
import { auth, completeRedirectSignIn } from './lib/firebase';
import { formatKes, useUsdToKesRate } from './lib/exchangeRate';
import { fetchTipJarData } from './lib/tipJarService';
import type { CreatorProfileData, SupporterEntry, SupporterFilter, ToastMessage } from './types';

function TipJarPage() {
  const [profile, setProfile] = useState<CreatorProfileData>(INITIAL_PROFILE);
  const [hasCloudProfile, setHasCloudProfile] = useState(false);
  const [supporters, setSupporters] = useState<SupporterEntry[]>(INITIAL_SUPPORTERS);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<SupporterFilter>('all');

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [ownerOpen, setOwnerOpen] = useState(false);
  const [paystackNoticeOpen, setPaystackNoticeOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(() => {
    try {
      if (window.location.hash === '#owner') return false;
      return window.localStorage.getItem('daniel_welcome_note_seen_v1') !== '1';
    } catch {
      return true;
    }
  });
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [coverFailed, setCoverFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [progressMounted, setProgressMounted] = useState(false);
  const [aboutExpandedMobile, setAboutExpandedMobile] = useState(false);
  const kesRate = useUsdToKesRate();

  const [showCompactHeader, setShowCompactHeader] = useState(false);
  const [showMobileTipBar, setShowMobileTipBar] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const avatarTapTimes = useRef<number[]>([]);
  const goalCardRef = useRef<HTMLDivElement | null>(null);
  const tipCardRef = useRef<HTMLElement | null>(null);

  const notify = useCallback((text: string, tone: 'neutral' | 'error' = 'neutral') => {
    const id = `${Date.now()}`;
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3200);
  }, []);

  const openOwnerShortcut = useCallback(() => {
    setOwnerOpen(true);
  }, []);

  const closeOwnerDrawer = useCallback(() => {
    setOwnerOpen(false);
    if (window.location.hash === '#owner') {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  }, []);

  const dismissWelcomeNote = useCallback(() => {
    setWelcomeOpen(false);
    try {
      window.localStorage.setItem('daniel_welcome_note_seen_v1', '1');
    } catch {
      // Ignore storage errors in restricted browsing modes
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
    void completeRedirectSignIn().then(({ errorCode }) => {
      if (errorCode) {
        notify(`Owner verification failed (${errorCode}).`, 'error');
      }
    });
    return unsubscribe;
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setProgressMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  // Smart scroll awareness: compact header progress, sticky mobile tip bar, back-to-top button
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 520);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    const goalObserver = new IntersectionObserver(
      ([entry]) => {
        setShowCompactHeader(!entry.isIntersecting && entry.boundingClientRect.bottom < 80);
      },
      { threshold: 0, rootMargin: '-60px 0px 0px 0px' }
    );

    const tipObserver = new IntersectionObserver(
      ([entry]) => {
        setShowMobileTipBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );

    if (goalCardRef.current) goalObserver.observe(goalCardRef.current);
    if (tipCardRef.current) tipObserver.observe(tipCardRef.current);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      goalObserver.disconnect();
      tipObserver.disconnect();
    };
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

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const aboutCard = (
    <div id="about" className="profile-card p-4 sm:p-5 scroll-mt-20">
      <h2 className="font-display text-[17px] font-bold text-ink mb-2">
        About
      </h2>
      <p
        className={`text-[14px] leading-[1.65] text-ink/85 ${
          aboutExpandedMobile ? '' : 'line-clamp-3 md:line-clamp-none'
        }`}
      >
        {profile.bio}
      </p>

      <div className={`${aboutExpandedMobile ? 'block' : 'hidden md:block'}`}>
        <p className="mt-3.5 pt-3.5 border-t border-line text-[12px] leading-relaxed text-muted flex flex-wrap gap-x-2 gap-y-1">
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

      <button
        type="button"
        onClick={() => setAboutExpandedMobile((prev) => !prev)}
        className="mt-2.5 md:hidden inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:text-accent-hover cursor-pointer min-h-[36px]"
      >
        {aboutExpandedMobile ? (
          <>
            Show less
            <ChevronUp className="w-3.5 h-3.5" />
          </>
        ) : (
          <>
            Show more
            <ChevronDown className="w-3.5 h-3.5" />
          </>
        )}
      </button>
    </div>
  );

  const mobileBarActive = showMobileTipBar && !ownerOpen && !paystackNoticeOpen && !welcomeOpen;

  return (
    <div id="top" className="min-h-[100dvh] flex flex-col">
      {/* Smart Scroll-Aware Sticky Top Bar */}
      <header className="sticky top-0 z-30 h-[56px] sm:h-[60px] bg-surface/95 backdrop-blur-md border-b border-line">
        <div className="max-w-[952px] mx-auto px-4 h-full flex items-center justify-between gap-3">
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
            <div className="min-w-0 leading-tight">
              <span className="block font-display font-bold text-[15.5px] sm:text-[16px] text-ink truncate">
                {profile.displayName}
              </span>
              {showCompactHeader && (
                <span className="block text-[11px] font-semibold text-accent tabular-nums truncate">
                  {progressPercent}% · {formatMoney(totalRaised, profile.currencySymbol)} /{' '}
                  {formatMoney(goalAmount, profile.currencySymbol)}
                </span>
              )}
            </div>
          </a>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              aria-label={copied ? 'Link copied' : 'Share page'}
              className="inline-flex items-center justify-center gap-1.5 min-w-[38px] h-[38px] sm:px-3.5 text-[13px] font-semibold text-ink bg-surface border border-line rounded-full hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-accent" /> : <Share2 className="w-4 h-4" />}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Share'}</span>
            </button>
            <button
              type="button"
              onClick={handleTipClick}
              className="inline-flex items-center gap-1.5 h-[38px] px-4 text-[13px] font-bold bg-accent text-white rounded-full hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <Coffee className="w-3.5 h-3.5" />
              Support
            </button>
          </div>
        </div>

        {/* Live goal progress hairline along bottom edge when scrolled */}
        <div
          className={`absolute bottom-0 left-0 right-0 h-[2px] bg-accent-soft transition-opacity duration-200 pointer-events-none ${
            showCompactHeader ? 'opacity-100' : 'opacity-0'
          }`}
          aria-hidden="true"
        >
          <div
            className="h-full bg-accent-bright origin-left"
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>
      </header>

      <main className="flex-1">
        {/* Full-Width Cover Banner — compact on phone, generous on desktop */}
        <section className="relative w-full h-[140px] sm:h-[210px] md:h-[260px] overflow-hidden bg-gradient-to-br from-[#467CEB] via-[#3A6BD6] to-[#24469B]">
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

        {/* Overlapping Profile Header — tight single row on phone */}
        <section className="bg-surface border-b border-line">
          <div className="max-w-[952px] mx-auto px-4 pb-4 sm:pb-5">
            <div className="flex items-end justify-between gap-3">
              <div className="flex items-end gap-3 sm:gap-4 min-w-0">
                <div
                  onClick={handleAvatarClick}
                  className="relative -mt-[42px] sm:-mt-[54px] w-[84px] h-[84px] sm:w-[115px] sm:h-[115px] rounded-full overflow-hidden bg-surface border-[3px] border-white shrink-0 select-none"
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
                    <div className="w-full h-full flex items-center justify-center bg-accent-soft font-display text-3xl sm:text-4xl font-extrabold text-accent">
                      {profile.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="min-w-0 pb-0.5 sm:pb-1">
                  <h1 className="font-display text-[21px] sm:text-[26px] font-extrabold tracking-tight text-ink leading-tight truncate">
                    {profile.displayName}
                  </h1>
                  <p className="text-[13px] sm:text-[14px] text-muted truncate mt-0.5">
                    @{profile.handle}
                  </p>
                </div>
              </div>

              <div className="shrink-0 pb-0.5 sm:pb-1">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center justify-center gap-1.5 min-w-[40px] h-[40px] sm:px-4 text-[14px] font-semibold text-ink bg-surface border border-line-strong/80 rounded-full hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label={copied ? 'Link copied' : 'Share page link'}
                >
                  {copied ? <Check className="w-4 h-4 text-accent" /> : <Share2 className="w-4 h-4" />}
                  <span className="hidden sm:inline">{copied ? 'Link copied' : 'Share'}</span>
                </button>
              </div>
            </div>

            {/* Mobile Quick-Jump Strip */}
            <nav
              aria-label="Page sections"
              className="mt-3.5 pt-3 border-t border-line flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar"
            >
              <a
                href="#progress"
                className="px-3.5 py-1.5 rounded-full bg-surface-subtle text-[12.5px] font-semibold text-ink whitespace-nowrap shrink-0"
              >
                Goal ({progressPercent}%)
              </a>
              <a
                href="#supporters"
                className="px-3.5 py-1.5 rounded-full bg-surface-subtle text-[12.5px] font-semibold text-ink whitespace-nowrap shrink-0"
              >
                Supporters ({totalSupporters})
              </a>
              <a
                href="#about"
                className="px-3.5 py-1.5 rounded-full bg-surface-subtle text-[12.5px] font-semibold text-ink whitespace-nowrap shrink-0"
              >
                About
              </a>
            </nav>
          </div>
        </section>

        {/* Smart Responsive Layout:
            Mobile:  Goal -> Tip On Paystack -> Supporters -> About
            Desktop: Sticky left sidebar (Goal + About) | Right column (Tip + Supporters) */}
        <section className="max-w-[952px] mx-auto px-3.5 sm:px-4 pt-4 sm:pt-5 pb-14 sm:pb-16">
          <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,340px)_minmax(0,1fr)] md:items-start">
            {/* Sidebar (desktop sticky) / Goal first (mobile) */}
            <aside className="order-1 md:order-none md:col-start-1 md:sticky md:top-[76px] space-y-4">
              <div ref={goalCardRef} id="progress" className="profile-card p-4 sm:p-5 scroll-mt-20">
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

                <div className="mt-3.5 pt-3 border-t border-line flex items-center justify-between text-xs text-muted tabular-nums">
                  <span>
                    {totalSupporters} {totalSupporters === 1 ? 'supporter' : 'supporters'}
                  </span>
                  <span>One-time tips</span>
                </div>
              </div>

              <div className="hidden md:block">{aboutCard}</div>
            </aside>

            {/* Right Column (desktop) / Tip + Supporters right under Goal (mobile) */}
            <div className="order-2 md:order-none md:col-start-2 space-y-4">
              <section
                ref={tipCardRef}
                className="profile-card p-4 sm:p-6"
                aria-labelledby="tip-card-heading"
              >
                <h2
                  id="tip-card-heading"
                  className="font-display text-[18px] sm:text-[19px] font-extrabold text-ink tracking-tight"
                >
                  Buy a Coffee for <span className="text-accent">{profile.displayName}</span>
                </h2>

                <button
                  type="button"
                  onClick={handleTipClick}
                  className="mt-4 w-full min-h-[48px] h-12 rounded-full bg-accent hover:bg-accent-hover active:scale-[0.99] text-white font-display font-bold text-[15px] inline-flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  Tip On Paystack
                  <ArrowUpRight className="w-4 h-4" />
                </button>

                <p className="mt-2.5 text-center text-[12px] text-muted tabular-nums">
                  Opens Paystack checkout in a new tab
                  {kesRate.rate !== null ? (
                    <>
                      {' · '}
                      <span className="whitespace-nowrap">
                        $1 ≈ {formatKes(kesRate.rate, 2)} KES
                      </span>
                    </>
                  ) : null}
                  .
                </p>
              </section>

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

            {/* About card tucked cleanly below feed on mobile so Goal + Tip + Supporters come first */}
            <div className="order-3 md:hidden">{aboutCard}</div>
          </div>
        </section>
      </main>

      {/* Clean Footer — safe-area aware padding so sticky mobile tip bar never covers Share */}
      <footer className={`border-t border-line bg-surface ${mobileBarActive ? 'pb-24 md:pb-0' : ''}`}>
        <div className="max-w-[952px] mx-auto px-4 py-5 flex items-center justify-end text-xs text-muted">
          <button
            type="button"
            onClick={handleCopyLink}
            className="hover:text-ink transition-colors cursor-pointer min-h-[36px] px-2"
          >
            {copied ? 'Link copied' : 'Share page'}
          </button>
        </div>
      </footer>

      {/* Smart Floating Mobile Tip Bar — appears only after scrolling past main Tip card */}
      <div
        className={`md:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface/95 backdrop-blur-md border-t border-line shadow-[0_-6px_24px_rgba(34,37,42,0.08)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] mobile-sticky-bar ${
          mobileBarActive
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : 'translate-y-full opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileBarActive}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
              <span className="font-extrabold text-ink tabular-nums">{progressPercent}% of goal</span>
              <span className="text-muted text-[11.5px] tabular-nums truncate">
                {formatMoney(totalRaised, profile.currencySymbol)} /{' '}
                {formatMoney(goalAmount, profile.currencySymbol)}
              </span>
            </div>
            <div className="mt-1.5 w-full h-1.5 bg-accent-soft rounded-full overflow-hidden">
              <div
                className="h-full bg-accent-bright rounded-full origin-left"
                style={{ transform: `scaleX(${progressRatio})` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleTipClick}
            className="shrink-0 min-h-[44px] px-5 rounded-full bg-accent hover:bg-accent-hover active:scale-[0.98] text-white font-display font-bold text-[14px] inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <span className="hidden min-[390px]:inline">Tip On Paystack</span>
            <span className="min-[390px]:hidden">Tip</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Subtle Scroll-to-Top Button */}
      {showBackToTop && !ownerOpen && !paystackNoticeOpen && !welcomeOpen && (
        <button
          type="button"
          onClick={handleScrollTop}
          aria-label="Scroll back to top"
          className={`fixed right-4 z-20 w-10 h-10 rounded-full bg-surface border border-line-strong text-ink shadow-md hover:bg-surface-subtle transition-all flex items-center justify-center cursor-pointer ${
            mobileBarActive ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-6' : 'bottom-5 md:bottom-6'
          }`}
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {/* Hidden Owner Studio — opened via Ctrl/Cmd+Shift+O, #owner, or triple-click on avatar */}
      <OwnerStudioDrawer
        open={ownerOpen}
        onClose={closeOwnerDrawer}
        user={user}
        authReady={authReady}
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

      <WelcomeNoteModal
        open={welcomeOpen}
        onClose={dismissWelcomeNote}
        kesRate={kesRate}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-xs font-semibold shadow-lg whitespace-nowrap ${
            mobileBarActive
              ? 'bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-6'
              : 'bottom-6'
          } ${toast.tone === 'error' ? 'bg-[#9B2C2C] text-white' : 'bg-ink text-white'}`}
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
