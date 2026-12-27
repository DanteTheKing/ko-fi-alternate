import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowUpRight, Check, Share2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OwnerStudioDrawer } from './components/OwnerStudioDrawer';
import { PaystackNoticeModal } from './components/PaystackNoticeModal';
import { WelcomeNoteModal } from './components/WelcomeNoteModal';
import {
  formatMoney,
  INITIAL_PROFILE,
  INITIAL_SUPPORTERS,
  isValidHttpsUrl,
  PROFILE_AVATAR_URL,
} from './lib/constants';
import { formatKes, useUsdToKesRate } from './lib/exchangeRate';
import { auth, completeRedirectSignIn } from './lib/firebase';
import { fetchTipJarData } from './lib/tipJarService';
import type { CreatorProfileData, SupporterEntry, ToastMessage } from './types';

function TipJarPage() {
  const [profile, setProfile] = useState<CreatorProfileData>(INITIAL_PROFILE);
  const [hasCloudProfile, setHasCloudProfile] = useState(false);
  const [supporters, setSupporters] = useState<SupporterEntry[]>(INITIAL_SUPPORTERS);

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

  const [avatarFailed, setAvatarFailed] = useState(false);
  const [progressMounted, setProgressMounted] = useState(false);
  const kesRate = useUsdToKesRate();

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
    <div id="top" className="min-h-[100dvh] flex items-center justify-center px-4 py-8">
      <main className="w-full max-w-[460px] profile-card p-5 sm:p-6">
        {/* Compact Creator Strip */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              onClick={handleAvatarClick}
              className="w-12 h-12 rounded-full overflow-hidden bg-surface-subtle border-2 border-white shrink-0 select-none"
              style={{ boxShadow: '0 3px 14px rgba(70, 124, 235, 0.22)' }}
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
                <div className="w-full h-full flex items-center justify-center bg-accent-soft font-display text-xl font-extrabold text-accent">
                  {profile.displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div className="min-w-0">
              <h1 className="font-display text-[19px] font-extrabold tracking-tight text-ink leading-tight truncate">
                {profile.displayName}
              </h1>
              <p className="text-[13px] text-muted truncate">@{profile.handle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            aria-label={copied ? 'Link copied' : 'Share page link'}
            className="inline-flex items-center justify-center gap-1.5 min-w-[38px] h-[38px] sm:px-3.5 text-[13px] font-semibold text-ink bg-surface border border-line rounded-full hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-accent" /> : <Share2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Share'}</span>
          </button>
        </div>

        {/* Support Goal Progress Bar */}
        <div className="mt-5 pt-4 border-t border-line">
          <div className="flex items-baseline justify-between gap-2 mb-2.5">
            <span className="font-display text-[15px] font-bold text-ink">Support</span>
            <span className="text-[13px] font-semibold text-muted tabular-nums">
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

          <div className="mt-2.5 flex items-baseline justify-between gap-2 text-[13px] tabular-nums">
            <span className="text-ink">
              <span className="font-extrabold">{progressPercent}%</span>{' '}
              <span className="text-muted">of goal</span>
            </span>
            <span className="text-xs text-muted">
              {totalSupporters} {totalSupporters === 1 ? 'supporter' : 'supporters'} ·{' '}
              {remainingAmount > 0
                ? `${formatMoney(remainingAmount, profile.currencySymbol)} left`
                : 'Goal reached'}
            </span>
          </div>
        </div>

        {/* Tip Action */}
        <div className="mt-5">
          <button
            type="button"
            onClick={handleTipClick}
            className="w-full min-h-[48px] h-12 rounded-full bg-accent hover:bg-accent-hover active:scale-[0.99] text-white font-display font-bold text-[15px] inline-flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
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
        </div>
      </main>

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
