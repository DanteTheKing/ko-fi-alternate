import type { User } from 'firebase/auth';
import { LogOut, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  formatMoney,
  MAX_BIO,
  MAX_CURRENCY_SYMBOL,
  MAX_DATE_LABEL,
  MAX_DISPLAY_NAME,
  MAX_HANDLE,
  MAX_NOTE,
  MAX_PAYSTACK_URL,
  MAX_SUPPORTER_NAME,
  OWNER_EMAIL,
} from '../lib/constants';
import { signInWithGoogle, signInWithGoogleRedirect, signOutOwner } from '../lib/firebase';
import {
  createSupporterEntry,
  deleteSupporterEntry,
  saveProfileSettings,
  seedBaselineTipJar,
  updateSupporterEntry,
} from '../lib/tipJarService';
import type { CreatorProfileData, SupporterEntry } from '../types';

interface OwnerStudioDrawerProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  profile: CreatorProfileData;
  hasCloudProfile: boolean;
  supporters: SupporterEntry[];
  totalRaised: number;
  totalSupporters: number;
  onRefresh: () => Promise<void>;
  onNotify: (text: string, tone?: 'neutral' | 'error') => void;
}

type StudioTab = 'supporters' | 'settings';

export function OwnerStudioDrawer({
  open,
  onClose,
  user,
  authReady,
  profile,
  hasCloudProfile,
  supporters,
  totalRaised,
  totalSupporters,
  onRefresh,
  onNotify,
}: OwnerStudioDrawerProps) {
  const [tab, setTab] = useState<StudioTab>('supporters');
  const [busy, setBusy] = useState(false);
  const [inlineError, setInlineError] = useState('');

  // Supporter form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingSortOrder, setEditingSortOrder] = useState<number | undefined>(undefined);
  const [supName, setSupName] = useState('');
  const [supAnonymous, setSupAnonymous] = useState(false);
  const [supAmount, setSupAmount] = useState('');
  const [supNote, setSupNote] = useState('');
  const [supDateLabel, setSupDateLabel] = useState('Today');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Settings form state
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [handle, setHandle] = useState(profile.handle);
  const [bio, setBio] = useState(profile.bio);
  const [paystackUrl, setPaystackUrl] = useState(profile.paystackUrl);
  const [goalAmount, setGoalAmount] = useState(String(profile.goalAmount));
  const [currencySymbol, setCurrencySymbol] = useState(profile.currencySymbol);
  const [earlierCount, setEarlierCount] = useState(String(profile.earlierSupportersCount));
  const [earlierTotal, setEarlierTotal] = useState(String(profile.earlierSupportersTotal));

  const handleOwnerVerify = useCallback(async () => {
    setInlineError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setInlineError('Your browser blocked the verification window. Please allow popups for this site and click again.');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setInlineError('Verification window was closed before completing.');
      } else if (code === 'auth/unauthorized-domain') {
        setInlineError(
          `Add "${window.location.hostname}" to Authorized domains in Firebase Console → Authentication → Settings.`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setInlineError('Google sign-in provider is disabled in your Firebase project settings.');
      } else {
        setInlineError(
          code
            ? `Could not verify owner (${code}). Try the full-page sign-in option below.`
            : 'Could not verify owner right now. Try the full-page sign-in option below.'
        );
      }
    } finally {
      setBusy(false);
    }
  }, []);

  const handleRedirectVerify = useCallback(async () => {
    setInlineError('');
    setBusy(true);
    try {
      await signInWithGoogleRedirect();
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      setInlineError(
        code
          ? `Could not start full-page sign-in (${code}).`
          : 'Could not start full-page sign-in right now.'
      );
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setDisplayName(profile.displayName);
    setHandle(profile.handle);
    setBio(profile.bio);
    setPaystackUrl(profile.paystackUrl);
    setGoalAmount(String(profile.goalAmount));
    setCurrencySymbol(profile.currencySymbol);
    setEarlierCount(String(profile.earlierSupportersCount));
    setEarlierTotal(String(profile.earlierSupportersTotal));
    setInlineError('');
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isVerifiedOwner =
    Boolean(user) &&
    user?.emailVerified === true &&
    user?.email?.toLowerCase() === OWNER_EMAIL.toLowerCase();

  const cloudSupporters = supporters.filter((item) => item.isCloudBacked);

  const resetSupporterForm = () => {
    setEditingId(null);
    setEditingSortOrder(undefined);
    setSupName('');
    setSupAnonymous(false);
    setSupAmount('');
    setSupNote('');
    setSupDateLabel('Today');
    setInlineError('');
  };

  const handleSignOut = async () => {
    setInlineError('');
    setBusy(true);
    try {
      await signOutOwner();
      resetSupporterForm();
      onNotify('Signed out.');
    } catch {
      onNotify('Could not sign out right now.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedCloud = async () => {
    if (!user || !isVerifiedOwner) return;
    setInlineError('');
    setBusy(true);
    try {
      await seedBaselineTipJar(user.uid, hasCloudProfile);
      await onRefresh();
      onNotify('Saved baseline $370 ledger to cloud.');
    } catch (error) {
      setInlineError(error instanceof Error ? error.message : 'Could not save baseline data.');
    } finally {
      setBusy(false);
    }
  };

  const handleEditSupporter = (entry: SupporterEntry) => {
    if (!entry.isCloudBacked) {
      setInlineError('Click “Initialize cloud ledger” above first so this entry can be edited.');
      return;
    }
    setEditingId(entry.id);
    setEditingSortOrder(entry.sortOrder);
    setSupName(entry.isAnonymous ? '' : entry.name);
    setSupAnonymous(entry.isAnonymous);
    setSupAmount(String(entry.amount));
    setSupNote(entry.note);
    setSupDateLabel(entry.dateLabel);
    setInlineError('');
    setTab('supporters');
  };

  const handleSupporterSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !isVerifiedOwner) return;
    setInlineError('');

    const parsedAmount = supAmount.trim() === '' ? 0 : Number(supAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setInlineError('Enter a valid amount of 0 or greater.');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        name: supAnonymous ? 'Supporter' : supName,
        isAnonymous: supAnonymous,
        amount: parsedAmount,
        note: supNote,
        dateLabel: supDateLabel,
        sortOrder: editingId ? editingSortOrder : Date.now(),
      };

      if (editingId) {
        await updateSupporterEntry(editingId, payload);
        onNotify('Supporter updated.');
      } else {
        if (!hasCloudProfile) {
          await saveProfileSettings(
            user.uid,
            {
              displayName: profile.displayName,
              handle: profile.handle,
              bio: profile.bio,
              paystackUrl: profile.paystackUrl,
              goalAmount: profile.goalAmount,
              currencySymbol: profile.currencySymbol,
              earlierSupportersCount: profile.earlierSupportersCount,
              earlierSupportersTotal: profile.earlierSupportersTotal,
            },
            false
          );
        }
        await createSupporterEntry(user.uid, payload);
        onNotify('New tip added.');
      }

      resetSupporterForm();
      await onRefresh();
    } catch (error) {
      const raw = error instanceof Error ? error.message : 'Unable to save supporter.';
      setInlineError(raw.startsWith('{') ? 'Could not save this entry. Check your permissions.' : raw);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSupporter = async (id: string) => {
    setInlineError('');
    setBusy(true);
    try {
      await deleteSupporterEntry(id);
      if (editingId === id) resetSupporterForm();
      setConfirmDeleteId(null);
      await onRefresh();
      onNotify('Supporter removed.');
    } catch (error) {
      const raw = error instanceof Error ? error.message : 'Unable to remove supporter.';
      setInlineError(raw.startsWith('{') ? 'Could not delete this entry.' : raw);
    } finally {
      setBusy(false);
    }
  };

  const handleSettingsSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !isVerifiedOwner) return;
    setInlineError('');

    setBusy(true);
    try {
      await saveProfileSettings(
        user.uid,
        {
          displayName,
          handle,
          bio,
          paystackUrl,
          goalAmount: Number(goalAmount),
          currencySymbol,
          earlierSupportersCount: Number(earlierCount),
          earlierSupportersTotal: Number(earlierTotal),
        },
        hasCloudProfile
      );
      await onRefresh();
      onNotify('Page settings saved.');
    } catch (error) {
      const raw = error instanceof Error ? error.message : 'Unable to save settings.';
      setInlineError(raw.startsWith('{') ? 'Could not save settings. Check your values.' : raw);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-ink/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-studio-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92dvh] sm:max-h-none sm:h-full bg-surface rounded-t-[20px] sm:rounded-none border-t sm:border-t-0 sm:border-l border-line flex flex-col shadow-2xl overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-line-strong" />
        </div>
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-line flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="owner-studio-title"
              className="font-display text-xl font-bold tracking-tight text-ink"
            >
              Creator panel
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Update Paystack link, goal, and paid supporters
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close creator panel"
            className="w-10 h-10 -mr-1.5 text-muted hover:text-ink transition-colors rounded-full hover:bg-surface-subtle flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 sm:py-6">
          {!authReady ? (
            <p className="text-sm text-muted py-10 text-center">Checking session…</p>
          ) : !user ? (
            <div className="py-12 max-w-sm mx-auto text-center space-y-4">
              <h3 className="font-display text-lg font-bold text-ink">
                {busy ? 'Opening verification…' : 'One-time owner check'}
              </h3>
              <p className="text-sm leading-relaxed text-muted">
                Because this page is public, cloud edits stay locked until this browser confirms your owner account once. After that, you stay signed in automatically whenever you return.
              </p>
              {inlineError && (
                <p className="text-sm text-[#9B2C2C] bg-[#FDF2F2] border border-[#F5C2C2] px-4 py-2.5 rounded-[10px]">
                  {inlineError}
                </p>
              )}
              <div className="pt-2 flex flex-col items-center gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleOwnerVerify()}
                  className="px-6 py-2.5 min-h-[44px] text-sm font-semibold bg-accent text-white rounded-full hover:bg-accent-hover transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {busy ? 'Waiting for browser…' : 'Confirm owner account'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRedirectVerify()}
                  className="text-xs font-semibold text-accent hover:text-accent-hover underline underline-offset-4 disabled:opacity-60 cursor-pointer min-h-[36px]"
                >
                  Use full-page sign-in instead (best on phones)
                </button>
              </div>
              <p className="text-[11px] text-muted-soft leading-relaxed">
                Tip: If you are viewing inside an embedded preview frame, open the app directly in its own tab before confirming.
              </p>
            </div>
          ) : !isVerifiedOwner ? (
            <div className="py-12 max-w-sm mx-auto text-center">
              <h3 className="font-display text-lg font-bold text-ink mb-2">
                Editing is reserved for the owner
              </h3>
              <p className="text-sm leading-relaxed text-muted mb-6">
                You are signed in as <span className="text-ink font-semibold">{user.email}</span>. Only the verified page owner can modify supporters or settings.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={handleSignOut}
                className="px-5 py-2.5 text-sm font-semibold border border-line-strong text-ink rounded-full hover:bg-surface-subtle transition-colors cursor-pointer"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-baseline justify-between gap-4 pb-5 border-b border-line">
                <div>
                  <p className="text-xs text-muted">Current total</p>
                  <p className="font-display text-2xl font-extrabold text-accent tabular-nums">
                    {formatMoney(totalRaised, profile.currencySymbol)}
                  </p>
                </div>
                <p className="text-xs text-muted tabular-nums">
                  {totalSupporters} supporters · Goal {formatMoney(profile.goalAmount, profile.currencySymbol)}
                </p>
              </div>

              {(!hasCloudProfile || cloudSupporters.length === 0) && (
                <div className="bg-accent-soft border border-accent-border rounded-[12px] p-4 flex flex-col gap-3">
                  <p className="text-sm text-ink leading-snug">
                    Your starter ledger ($370 across 12 listed supporters and your Paystack link) isn’t saved to the cloud yet.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSeedCloud}
                    className="self-start px-4 py-2 text-xs font-semibold bg-accent text-white rounded-full hover:bg-accent-hover transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? 'Saving…' : 'Initialize cloud ledger'}
                  </button>
                </div>
              )}

              <div className="inline-flex items-center p-1 bg-surface-subtle rounded-full" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'supporters'}
                  onClick={() => {
                    setTab('supporters');
                    setInlineError('');
                  }}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                    tab === 'supporters'
                      ? 'bg-surface text-accent shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Supporters
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'settings'}
                  onClick={() => {
                    setTab('settings');
                    setInlineError('');
                  }}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                    tab === 'settings'
                      ? 'bg-surface text-accent shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Page settings
                </button>
              </div>

              {inlineError && (
                <p
                  role="alert"
                  className="text-sm text-[#9B2C2C] bg-[#FDF2F2] border border-[#F5C2C2] px-4 py-2.5 rounded-[10px]"
                >
                  {inlineError}
                </p>
              )}

              {tab === 'supporters' ? (
                <div className="space-y-8">
                  <form onSubmit={handleSupporterSubmit} className="space-y-4 pb-7 border-b border-line">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-ink">
                        {editingId ? 'Edit supporter' : 'Add paid tip'}
                      </h3>
                      {editingId && (
                        <button
                          type="button"
                          onClick={resetSupporterForm}
                          className="text-xs text-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>

                    <label className="flex items-center gap-2.5 text-sm text-muted cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={supAnonymous}
                        onChange={(event) => setSupAnonymous(event.target.checked)}
                        className="accent-accent w-4 h-4 rounded"
                      />
                      Show as anonymous (“Supporter”)
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {!supAnonymous && (
                        <div>
                          <label className="block text-xs font-medium text-muted mb-1.5" htmlFor="sup-name">
                            Name
                          </label>
                          <input
                            id="sup-name"
                            type="text"
                            required
                            maxLength={MAX_SUPPORTER_NAME}
                            value={supName}
                            onChange={(event) => setSupName(event.target.value)}
                            placeholder="e.g. Maya"
                            className="w-full px-3 py-2 text-[16px] sm:text-sm bg-surface border border-line-strong rounded-[10px] text-ink placeholder:text-muted-soft focus:outline-none focus:border-accent"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-medium text-muted mb-1.5" htmlFor="sup-amount">
                          Amount ({profile.currencySymbol})
                        </label>
                        <input
                          id="sup-amount"
                          type="number"
                          step="0.01"
                          min="0"
                          value={supAmount}
                          onChange={(event) => setSupAmount(event.target.value)}
                          placeholder="0 (if unlisted)"
                          className="w-full px-3 py-2 text-[16px] sm:text-sm bg-surface border border-line-strong rounded-[10px] text-ink tabular-nums placeholder:text-muted-soft focus:outline-none focus:border-accent"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-muted mb-1.5" htmlFor="sup-date">
                          Date label
                        </label>
                        <input
                          id="sup-date"
                          type="text"
                          required
                          maxLength={MAX_DATE_LABEL}
                          value={supDateLabel}
                          onChange={(event) => setSupDateLabel(event.target.value)}
                          placeholder="Today"
                          className="w-full px-3 py-2 text-[16px] sm:text-sm bg-surface border border-line-strong rounded-[10px] text-ink placeholder:text-muted-soft focus:outline-none focus:border-accent"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-muted mb-1.5" htmlFor="sup-note">
                        Message (optional)
                      </label>
                      <textarea
                        id="sup-note"
                        rows={2}
                        maxLength={MAX_NOTE}
                        value={supNote}
                        onChange={(event) => setSupNote(event.target.value)}
                        placeholder="Short note left with the tip"
                        className="w-full px-3 py-2 text-[16px] sm:text-sm bg-surface border border-line-strong rounded-[10px] text-ink placeholder:text-muted-soft focus:outline-none focus:border-accent resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-accent text-white rounded-full hover:bg-accent-hover transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {busy ? 'Saving…' : editingId ? 'Save changes' : 'Add supporter'}
                    </button>
                  </form>

                  <div>
                    <h3 className="text-sm font-bold text-ink mb-3">
                      Recorded tips ({supporters.length})
                    </h3>
                    {supporters.length === 0 ? (
                      <p className="text-sm text-muted py-4">No individual tips logged yet.</p>
                    ) : (
                      <ul className="divide-y divide-line">
                        {supporters.map((entry) => (
                          <li key={entry.id} className="py-3.5 flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-ink truncate">
                                {entry.isAnonymous ? 'Supporter' : entry.name}
                                <span className="ml-2 font-normal text-muted tabular-nums">
                                  {entry.amount > 0
                                    ? formatMoney(entry.amount, profile.currencySymbol)
                                    : '—'}
                                </span>
                              </p>
                              {entry.note && (
                                <p className="text-xs italic text-muted mt-0.5 truncate">
                                  “{entry.note}”
                                </p>
                              )}
                              <p className="text-[11px] text-muted-soft mt-0.5">
                                {entry.dateLabel}
                                {!entry.isCloudBacked ? ' · Starter preview' : ''}
                              </p>
                            </div>

                            {entry.isCloudBacked && (
                              <div className="flex items-center gap-1 shrink-0">
                                {confirmDeleteId === entry.id ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handleDeleteSupporter(entry.id)}
                                      className="px-2 py-1 text-xs font-semibold text-[#9B2C2C] hover:underline cursor-pointer"
                                    >
                                      Remove
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2 py-1 text-xs text-muted hover:text-ink cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      aria-label={`Edit ${entry.name}`}
                                      onClick={() => handleEditSupporter(entry)}
                                      className="p-1.5 text-muted hover:text-ink transition-colors rounded-full hover:bg-surface-subtle cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`Delete ${entry.name}`}
                                      onClick={() => setConfirmDeleteId(entry.id)}
                                      className="p-1.5 text-muted hover:text-[#9B2C2C] transition-colors rounded-full hover:bg-[#FDF2F2] cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSettingsSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1.5" htmlFor="set-paystack">
                      Paystack payment link
                    </label>
                    <input
                      id="set-paystack"
                      type="url"
                      maxLength={MAX_PAYSTACK_URL}
                      value={paystackUrl}
                      onChange={(event) => setPaystackUrl(event.target.value)}
                      placeholder="https://paystack.shop/pay/your-link"
                      className="w-full px-3 py-2 text-[16px] sm:text-sm bg-surface border border-line-strong rounded-[10px] text-ink placeholder:text-muted-soft focus:outline-none focus:border-accent"
                    />
                    <p className="mt-1 text-[11px] text-muted-soft">
                      Must start with https://. Opens in a new tab when supporters click Tip.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-muted mb-1.5" htmlFor="set-goal">
                        Funding goal
                      </label>
                      <input
                        id="set-goal"
                        type="number"
                        step="1"
                        min="1"
                        required
                        value={goalAmount}
                        onChange={(event) => setGoalAmount(event.target.value)}
                        className="w-full px-3 py-2 text-[16px] sm:text-sm bg-surface border border-line-strong rounded-[10px] text-ink tabular-nums focus:outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted mb-1.5" htmlFor="set-currency">
                        Currency symbol
                      </label>
                      <input
                        id="set-currency"
                        type="text"
                        required
                        maxLength={MAX_CURRENCY_SYMBOL}
                        value={currencySymbol}
                        onChange={(event) => setCurrencySymbol(event.target.value)}
                        placeholder="$"
                        className="w-full px-3 py-2 text-[16px] sm:text-sm bg-surface border border-line-strong rounded-[10px] text-ink focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-muted mb-1.5" htmlFor="set-name">
                        Display name
                      </label>
                      <input
                        id="set-name"
                        type="text"
                        required
                        maxLength={MAX_DISPLAY_NAME}
                        value={displayName}
                        onChange={(event) => setDisplayName(event.target.value)}
                        className="w-full px-3 py-2 text-[16px] sm:text-sm bg-surface border border-line-strong rounded-[10px] text-ink focus:outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted mb-1.5" htmlFor="set-handle">
                        Handle
                      </label>
                      <input
                        id="set-handle"
                        type="text"
                        required
                        maxLength={MAX_HANDLE}
                        value={handle}
                        onChange={(event) => setHandle(event.target.value)}
                        className="w-full px-3 py-2 text-[16px] sm:text-sm bg-surface border border-line-strong rounded-[10px] text-ink focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-muted mb-1.5" htmlFor="set-bio">
                      Short intro
                    </label>
                    <textarea
                      id="set-bio"
                      rows={3}
                      maxLength={MAX_BIO}
                      value={bio}
                      onChange={(event) => setBio(event.target.value)}
                      className="w-full px-3 py-2 text-[16px] sm:text-sm bg-surface border border-line-strong rounded-[10px] text-ink focus:outline-none focus:border-accent resize-none"
                    />
                  </div>

                  <div className="pt-4 border-t border-line grid grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-muted mb-1.5" htmlFor="set-earlier-count">
                        Earlier supporters count
                      </label>
                      <input
                        id="set-earlier-count"
                        type="number"
                        step="1"
                        min="0"
                        required
                        value={earlierCount}
                        onChange={(event) => setEarlierCount(event.target.value)}
                        className="w-full px-3 py-2 text-[16px] sm:text-sm bg-surface border border-line-strong rounded-[10px] text-ink tabular-nums focus:outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted mb-1.5" htmlFor="set-earlier-total">
                        Earlier grouped amount
                      </label>
                      <input
                        id="set-earlier-total"
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={earlierTotal}
                        onChange={(event) => setEarlierTotal(event.target.value)}
                        className="w-full px-3 py-2 text-[16px] sm:text-sm bg-surface border border-line-strong rounded-[10px] text-ink tabular-nums focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full px-5 py-2.5 text-sm font-semibold bg-accent text-white rounded-full hover:bg-accent-hover transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? 'Saving…' : 'Save page settings'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {user && (
          <div className="px-5 sm:px-6 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-line flex items-center justify-between gap-4 shrink-0 bg-surface">
            <span className="text-xs text-muted truncate">{user.email}</span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={busy}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
