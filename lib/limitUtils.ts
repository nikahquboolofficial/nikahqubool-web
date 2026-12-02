export interface FeedQuotaState {
  isLocked: boolean;
  unlockedBatches: number;
  unlockedProfileLimit: number;
  dailyBatchSize: number;
  unlockAtMs: number | null;
}

export const DAILY_FREE_PROFILE_LIMIT = 20;
export const ROLLING_LOCK_DURATION_MS = 24 * 60 * 60 * 1000; // Exact 24-hour rolling cooldown

const UNLIMITED_QUOTA: FeedQuotaState = {
  isLocked: false,
  unlockedBatches: 9999,
  unlockedProfileLimit: 999999,
  dailyBatchSize: DAILY_FREE_PROFILE_LIMIT,
  unlockAtMs: null,
};

function getCurrentUserStorageScope(): string {
  if (typeof window === 'undefined') return 'anon';
  try {
    const raw = localStorage.getItem('user_details');
    if (raw) {
      const parsed = JSON.parse(raw);
      const id = parsed?.userId || parsed?.UserId || parsed?.id;
      if (id) return String(id);
    }
  } catch {}
  return 'anon';
}

function getQuotaStorageKey(tab: string): string {
  return `nq_feed_quota_v2_${getCurrentUserStorageScope()}_${tab || 'best-matches'}`;
}

export function getStoredFeedQuota(
  isPaid: boolean,
  tab: string = 'best-matches'
): FeedQuotaState {
  if (isPaid) return UNLIMITED_QUOTA;
  if (typeof window === 'undefined') {
    return {
      isLocked: false,
      unlockedBatches: 1,
      unlockedProfileLimit: DAILY_FREE_PROFILE_LIMIT,
      dailyBatchSize: DAILY_FREE_PROFILE_LIMIT,
      unlockAtMs: null,
    };
  }

  try {
    const raw = localStorage.getItem(getQuotaStorageKey(tab));
    if (raw) {
      const parsed = JSON.parse(raw) as FeedQuotaState;
      const now = Date.now();
      const batches = Math.max(1, Number(parsed.unlockedBatches) || 1);
      const batchSize = Math.max(1, Number(parsed.dailyBatchSize) || DAILY_FREE_PROFILE_LIMIT);
      const unlockAtMs = typeof parsed.unlockAtMs === 'number' ? parsed.unlockAtMs : null;

      if (unlockAtMs !== null && now >= unlockAtMs) {
        // 24h rolling window elapsed -> next batch of 20 is now unlocked!
        const nextBatches = batches + 1;
        const unlockedState: FeedQuotaState = {
          isLocked: false,
          unlockedBatches: nextBatches,
          unlockedProfileLimit: nextBatches * batchSize,
          dailyBatchSize: batchSize,
          unlockAtMs: null,
        };
        localStorage.setItem(getQuotaStorageKey(tab), JSON.stringify(unlockedState));
        return unlockedState;
      }

      const stillLocked = Boolean(parsed.isLocked && unlockAtMs !== null && unlockAtMs > now);
      return {
        isLocked: stillLocked,
        unlockedBatches: batches,
        unlockedProfileLimit: batches * batchSize,
        dailyBatchSize: batchSize,
        unlockAtMs: stillLocked ? unlockAtMs : null,
      };
    }
  } catch {}

  return {
    isLocked: false,
    unlockedBatches: 1,
    unlockedProfileLimit: DAILY_FREE_PROFILE_LIMIT,
    dailyBatchSize: DAILY_FREE_PROFILE_LIMIT,
    unlockAtMs: null,
  };
}

function persistFeedQuota(tab: string, state: FeedQuotaState) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getQuotaStorageKey(tab), JSON.stringify(state));
  } catch {}
}

/**
 * Resolves exact 24-hour rolling quota state.
 * - Uses server-authoritative fields (`isFeedLocked`, `unlockedBatches`, `unlockAtUtc`, `remainingLockSeconds`) whenever present.
 * - Falls back seamlessly to a true 24-hour rolling localStorage lock (never midnight 12 AM reset) if an older API build responds.
 */
export function resolveFeedQuotaFromServer(
  apiData: any,
  totalLoadedProfiles: number,
  currentPageNumber: number,
  isPaid: boolean,
  tab: string = 'best-matches'
): FeedQuotaState {
  if (isPaid) return UNLIMITED_QUOTA;

  const isQuotaTab = tab === 'best-matches' || tab === 'online';
  if (!isQuotaTab) return UNLIMITED_QUOTA;

  const now = Date.now();
  const hasServerQuota =
    apiData &&
    (apiData.isFeedLocked !== undefined ||
      apiData.IsFeedLocked !== undefined ||
      apiData.unlockedBatches !== undefined ||
      apiData.UnlockedBatches !== undefined ||
      apiData.unlockAtUtc !== undefined ||
      apiData.UnlockAtUtc !== undefined);

  if (hasServerQuota) {
    const batchSize =
      Number(apiData.dailyBatchSize ?? apiData.DailyBatchSize) || DAILY_FREE_PROFILE_LIMIT;
    const unlockedBatches = Math.max(
      1,
      Number(apiData.unlockedBatches ?? apiData.UnlockedBatches) || 1
    );
    const unlockedProfileLimit =
      Number(apiData.unlockedProfileLimit ?? apiData.UnlockedProfileLimit) ||
      unlockedBatches * batchSize;

    const remSecRaw = apiData.remainingLockSeconds ?? apiData.RemainingLockSeconds;
    const remSec = typeof remSecRaw === 'number' ? remSecRaw : Number(remSecRaw || 0);
    const unlockAtIso = apiData.unlockAtUtc ?? apiData.UnlockAtUtc ?? null;

    let unlockAtMs: number | null = null;
    if (remSec > 0) {
      // Derived from server remaining seconds so client clock skew never breaks the timer
      unlockAtMs = now + remSec * 1000;
    } else if (unlockAtIso) {
      const parsedMs = new Date(unlockAtIso).getTime();
      if (!Number.isNaN(parsedMs) && parsedMs > now) {
        unlockAtMs = parsedMs;
      }
    }

    const serverLocked = Boolean(apiData.isFeedLocked ?? apiData.IsFeedLocked);
    const isLocked = serverLocked && unlockAtMs !== null && unlockAtMs > now;

    const resolved: FeedQuotaState = {
      isLocked,
      unlockedBatches,
      unlockedProfileLimit,
      dailyBatchSize: batchSize,
      unlockAtMs: isLocked ? unlockAtMs : null,
    };

    persistFeedQuota(tab, resolved);
    return resolved;
  }

  // Fallback for pre-deploy API compatibility: strict 24-hour rolling cooldown from lock time
  const existing = getStoredFeedQuota(false, tab);
  const limit = existing.unlockedBatches * existing.dailyBatchSize;

  if (existing.isLocked && existing.unlockAtMs && existing.unlockAtMs > now) {
    return existing;
  }

  if (totalLoadedProfiles >= limit && currentPageNumber >= existing.unlockedBatches) {
    const nextState: FeedQuotaState = {
      isLocked: true,
      unlockedBatches: existing.unlockedBatches,
      unlockedProfileLimit: limit,
      dailyBatchSize: existing.dailyBatchSize,
      unlockAtMs: now + ROLLING_LOCK_DURATION_MS,
    };
    persistFeedQuota(tab, nextState);
    return nextState;
  }

  return existing;
}

export function clearStoredQuotaOnUnlock(tab: string = 'best-matches'): FeedQuotaState {
  const current = getStoredFeedQuota(false, tab);
  const nextBatches = current.isLocked ? current.unlockedBatches + 1 : current.unlockedBatches;
  const unlocked: FeedQuotaState = {
    isLocked: false,
    unlockedBatches: nextBatches,
    unlockedProfileLimit: nextBatches * current.dailyBatchSize,
    dailyBatchSize: current.dailyBatchSize,
    unlockAtMs: null,
  };
  persistFeedQuota(tab, unlocked);
  return unlocked;
}

export function formatTimeRemaining(ms: number): string {
  if (ms <= 0) return '00h 00m 00s';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (num: number) => String(num).padStart(2, '0');
  return `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
}

export function formatUnlockTimeLabel(unlockAtMs: number | null): string {
  if (!unlockAtMs) return 'after 24 hours';
  try {
    const unlockDate = new Date(unlockAtMs);
    const now = new Date();
    const todayKey = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const unlockKey = unlockDate.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const timeStr = unlockDate.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    if (unlockKey === todayKey) return `Today at ${timeStr}`;
    return `Tomorrow at ${timeStr}`;
  } catch {
    return 'after 24 hours';
  }
}

// Backward-compatible helper used by InterestLimitModal
export function getRemainingTimeUntilMidnight(): number {
  const now = new Date();
  const kolkataTimeStr = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  const kolkataNow = new Date(kolkataTimeStr);
  const nextMidnight = new Date(kolkataNow);
  nextMidnight.setHours(24, 0, 0, 0);
  return Math.max(0, nextMidnight.getTime() - kolkataNow.getTime());
}
