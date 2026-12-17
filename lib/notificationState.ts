import { getCurrentUserId } from '@/lib/interactionStore';

export type NotifCountKey =
  | 'requestsCount'
  | 'acceptedCount'
  | 'photosCount'
  | 'visitorsCount'
  | 'contactViewsReceivedCount'
  | 'shortlistedMeCount';

export type NotifCountsMap = Record<NotifCountKey, number>;

export const NOTIF_COUNT_KEYS: NotifCountKey[] = [
  'requestsCount',
  'acceptedCount',
  'photosCount',
  'visitorsCount',
  'contactViewsReceivedCount',
  'shortlistedMeCount',
];

export const EMPTY_NOTIF_COUNTS: NotifCountsMap = {
  requestsCount: 0,
  acceptedCount: 0,
  photosCount: 0,
  visitorsCount: 0,
  contactViewsReceivedCount: 0,
  shortlistedMeCount: 0,
};

export const NOTIF_SEEN_EVENT = 'notif_seen_updated';

export function getNotifSeenStorageKey(): string {
  const uid = getCurrentUserId();
  return `nq_notif_seen_counts_${uid || 'active'}`;
}

export function formatBadgeCount(count: number): string {
  const n = Math.max(0, Number(count || 0));
  return n > 9 ? '9+' : String(n);
}

export function loadNotifSeenCounts(): NotifCountsMap {
  if (typeof window === 'undefined') return { ...EMPTY_NOTIF_COUNTS };
  try {
    const uid = getCurrentUserId();
    const key = `nq_notif_seen_counts_${uid || 'active'}`;
    let raw = localStorage.getItem(key);
    // One-time migration if seen counts were saved before userId hydrated
    if (!raw && uid > 0) {
      const legacy = localStorage.getItem('nq_notif_seen_counts_active');
      if (legacy) {
        raw = legacy;
        localStorage.setItem(key, legacy);
      }
    }
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        requestsCount: Math.max(0, Number(parsed.requestsCount || 0)),
        acceptedCount: Math.max(0, Number(parsed.acceptedCount || 0)),
        photosCount: Math.max(0, Number(parsed.photosCount || 0)),
        visitorsCount: Math.max(0, Number(parsed.visitorsCount || 0)),
        contactViewsReceivedCount: Math.max(0, Number(parsed.contactViewsReceivedCount || 0)),
        shortlistedMeCount: Math.max(0, Number(parsed.shortlistedMeCount || 0)),
      };
    }
  } catch {}
  return { ...EMPTY_NOTIF_COUNTS };
}

export function saveNotifSeenCounts(counts: NotifCountsMap, broadcast = true): NotifCountsMap {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(getNotifSeenStorageKey(), JSON.stringify(counts));
    } catch {}
    if (broadcast) {
      window.dispatchEvent(new CustomEvent(NOTIF_SEEN_EVENT, { detail: counts }));
    }
  }
  return counts;
}

/**
 * Clamps seen counts down whenever live server count drops (e.g. a pending request was accepted/declined),
 * so any future new notification immediately increments unread count accurately.
 */
export function reconcileNotifSeenCounts(live: Partial<NotifCountsMap>): NotifCountsMap {
  // Never wipe stored seen counts if userId hasn't hydrated yet
  if (typeof window === 'undefined' || getCurrentUserId() <= 0) {
    return loadNotifSeenCounts();
  }
  const current = loadNotifSeenCounts();
  let changed = false;
  const next: NotifCountsMap = { ...current };

  for (const key of NOTIF_COUNT_KEYS) {
    if (live[key] !== undefined && live[key] !== null) {
      const liveVal = Math.max(0, Number(live[key] || 0));
      if (liveVal < next[key]) {
        next[key] = liveVal;
        changed = true;
      }
    }
  }

  if (changed) {
    saveNotifSeenCounts(next, true);
  }
  return next;
}

export function markNotifKeysSeen(updates: Partial<NotifCountsMap>): NotifCountsMap {
  const current = loadNotifSeenCounts();
  let changed = false;
  const next: NotifCountsMap = { ...current };

  for (const key of NOTIF_COUNT_KEYS) {
    if (updates[key] !== undefined && updates[key] !== null) {
      const val = Math.max(0, Number(updates[key] || 0));
      // Strictly monotonic: never let a stale 0 from initial mount reset seen count downward
      const merged = Math.max(next[key], val);
      if (next[key] !== merged) {
        next[key] = merged;
        changed = true;
      }
    }
  }

  if (changed) {
    saveNotifSeenCounts(next, true);
  }
  return next;
}

export function getUnreadCount(live: number, seen: number): number {
  return Math.max(0, Number(live || 0) - Number(seen || 0));
}
