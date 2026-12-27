import { useEffect, useState } from 'react';

const CACHE_KEY = 'daniel_usd_kes_rate_v1';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

interface CachedRate {
  rate: number;
  fetchedAt: number;
}

export interface UsdKesRateState {
  rate: number | null;
  loading: boolean;
  fetchedAt: number | null;
}

function readCachedRate(): CachedRate | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedRate>;
    if (
      typeof parsed.rate === 'number' &&
      Number.isFinite(parsed.rate) &&
      parsed.rate > 50 &&
      parsed.rate < 500 &&
      typeof parsed.fetchedAt === 'number' &&
      Number.isFinite(parsed.fetchedAt)
    ) {
      return { rate: parsed.rate, fetchedAt: parsed.fetchedAt };
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedRate(entry: CachedRate): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

async function fetchPrimaryRate(signal: AbortSignal): Promise<number> {
  const response = await fetch('https://open.er-api.com/v6/latest/USD', { signal });
  if (!response.ok) throw new Error('Primary rate request failed');
  const data = (await response.json()) as { rates?: { KES?: unknown } };
  const rate = data?.rates?.KES;
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
    throw new Error('Invalid KES rate from primary API');
  }
  return rate;
}

async function fetchBackupRate(signal: AbortSignal): Promise<number> {
  const response = await fetch(
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
    { signal }
  );
  if (!response.ok) throw new Error('Backup rate request failed');
  const data = (await response.json()) as { usd?: { kes?: unknown } };
  const rate = data?.usd?.kes;
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
    throw new Error('Invalid KES rate from backup API');
  }
  return rate;
}

async function fetchLiveUsdToKes(signal: AbortSignal): Promise<number> {
  try {
    return await fetchPrimaryRate(signal);
  } catch (error) {
    if (signal.aborted) throw error;
    return await fetchBackupRate(signal);
  }
}

export function useUsdToKesRate(): UsdKesRateState {
  const [state, setState] = useState<UsdKesRateState>(() => {
    const cached = readCachedRate();
    if (cached) {
      return { rate: cached.rate, fetchedAt: cached.fetchedAt, loading: false };
    }
    return { rate: null, fetchedAt: null, loading: true };
  });

  useEffect(() => {
    const cached = readCachedRate();
    if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      setState({ rate: cached.rate, fetchedAt: cached.fetchedAt, loading: false });
      return;
    }

    const controller = new AbortController();
    let active = true;

    void fetchLiveUsdToKes(controller.signal)
      .then((rate) => {
        if (!active) return;
        const fetchedAt = Date.now();
        writeCachedRate({ rate, fetchedAt });
        setState({ rate, fetchedAt, loading: false });
      })
      .catch(() => {
        if (!active) return;
        // Keep stale cached rate if available; otherwise finish loading cleanly
        setState((prev) => ({ ...prev, loading: false }));
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return state;
}

export function formatKes(amount: number, decimals = 0): string {
  return amount.toLocaleString('en-KE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
