/**
 * 🛡️ High-Precision UTC -> Indian Standard Time (IST / Asia/Kolkata) Date Utilities
 * All backend PostgreSQL TIMESTAMPTZ values are serialized as UTC ISO-8601.
 * Every UI screen (Activity, Chat Inbox, Chat Window, Last Seen) formats explicitly in Asia/Kolkata.
 */

export const IST_TIME_ZONE = 'Asia/Kolkata';

const istDateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: IST_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const istTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

const istShortDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST_TIME_ZONE,
  day: 'numeric',
  month: 'short',
});

const istFullDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST_TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const istNumericDateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: IST_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

/**
 * Parse a backend timestamp safely; returns null if empty or invalid (never fakes "now").
 */
export const parseUtcDateNullable = (dateVal: any): Date | null => {
  if (!dateVal) return null;
  if (typeof dateVal === 'object' && dateVal instanceof Date) {
    return isNaN(dateVal.getTime()) ? null : dateVal;
  }
  try {
    let str = String(dateVal).trim();
    if (!str) return null;
    if (/^\d{10,13}$/.test(str)) {
      const num = Number(str);
      const d = new Date(num < 10000000000 ? num * 1000 : num);
      return isNaN(d.getTime()) ? null : d;
    }
    // Already has trailing Z or explicit timezone offset (+05:30, +00:00, etc.)
    if (/Z$/i.test(str) || /[+-]\d{2}:?\d{2}$/.test(str)) {
      const d = new Date(str);
      return isNaN(d.getTime()) ? null : d;
    }
    // Backend UTC timestamp without trailing 'Z' -> treat as UTC
    const isoUtc = str.replace(' ', 'T') + 'Z';
    const dUtc = new Date(isoUtc);
    if (!isNaN(dUtc.getTime())) return dUtc;

    const d = new Date(str);
    return isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
};

/**
 * Backward-compatible non-null UTC parser (used by ChatWindow / InboxList).
 */
export const parseChatUtcDate = (dateVal: any): Date => {
  return parseUtcDateNullable(dateVal) ?? new Date();
};

/**
 * Returns IST calendar date key in YYYY-MM-DD (e.g. "2026-12-03").
 */
export const getIstDateKey = (date: Date): string => {
  if (!date || isNaN(date.getTime())) return istDateKeyFormatter.format(new Date());
  return istDateKeyFormatter.format(date);
};

/**
 * Returns yesterday's IST calendar date key in YYYY-MM-DD.
 */
export const getIstYesterdayKey = (now: Date = new Date()): string => {
  const [y, m, d] = getIstDateKey(now).split('-').map(Number);
  const prevUtcNoon = new Date(Date.UTC(y, m - 1, d - 1, 12, 0, 0));
  return istDateKeyFormatter.format(prevUtcNoon);
};

/**
 * Returns formatted IST clock time like "4:07 PM" or "7:38 PM".
 */
export const formatIstTime = (dateVal: any): string => {
  const d = parseUtcDateNullable(dateVal);
  if (!d) return '';
  return istTimeFormatter.format(d).replace(/\b(am|pm)\b/gi, (m) => m.toUpperCase());
};

/**
 * Chat Window date divider label from an IST YYYY-MM-DD key (or Date/ISO string).
 */
export const formatIstChatDateLabel = (keyOrDate: string | Date): string => {
  if (!keyOrDate || keyOrDate === 'Invalid Date') return 'Today';
  const now = new Date();
  const todayKey = getIstDateKey(now);
  const yesterdayKey = getIstYesterdayKey(now);

  let targetKey: string;
  let refDate: Date;

  if (typeof keyOrDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(keyOrDate)) {
    targetKey = keyOrDate;
    const [y, m, d] = keyOrDate.split('-').map(Number);
    refDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  } else {
    const parsed = parseUtcDateNullable(keyOrDate);
    if (!parsed) return 'Today';
    targetKey = getIstDateKey(parsed);
    refDate = parsed;
  }

  if (targetKey === todayKey) return 'Today';
  if (targetKey === yesterdayKey) return 'Yesterday';
  return istFullDateFormatter.format(refDate);
};

/**
 * Chat Inbox List timestamp in IST:
 * - Today: "4:07 PM"
 * - Yesterday: "Yesterday, 7:38 PM"
 * - This year: "2 Dec, 7:38 PM"
 * - Older year: "02/12/2025"
 */
export const formatIstChatInboxTime = (dateVal: any): string => {
  const d = parseUtcDateNullable(dateVal);
  if (!d) return '';

  const now = new Date();
  const msgKey = getIstDateKey(d);
  const todayKey = getIstDateKey(now);
  const yesterdayKey = getIstYesterdayKey(now);
  const timeStr = formatIstTime(d);

  if (msgKey === todayKey) return timeStr;
  if (msgKey === yesterdayKey) return `Yesterday, ${timeStr}`;

  const msgYear = msgKey.slice(0, 4);
  const nowYear = todayKey.slice(0, 4);
  if (msgYear === nowYear) {
    return `${istShortDateFormatter.format(d)}, ${timeStr}`;
  }
  return istNumericDateFormatter.format(d);
};

/**
 * Activity Feed timestamp in IST (NEVER fakes "Just now" for null/old dates):
 * - Missing/null: ""
 * - < 60 sec: "Just now"
 * - Today & < 60 min: "7m ago · 4:00 PM"
 * - Today (>= 60 min): "Today, 1:15 PM"
 * - Yesterday: "Yesterday, 7:32 PM"
 * - This year: "1 Dec, 1:40 PM"
 * - Older year: "26 Nov 2025, 1:36 PM"
 */
export const formatIstActivityTime = (dateVal: any): string => {
  const d = parseUtcDateNullable(dateVal);
  if (!d) return '';

  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  if (diffMs >= 0 && diffMs < 60 * 1000) return 'Just now';

  const msgKey = getIstDateKey(d);
  const todayKey = getIstDateKey(now);
  const yesterdayKey = getIstYesterdayKey(now);
  const timeStr = formatIstTime(d);

  if (msgKey === todayKey) {
    const diffMin = Math.floor(Math.max(0, diffMs) / 60000);
    if (diffMin < 60) return `${Math.max(1, diffMin)}m ago · ${timeStr}`;
    return `Today, ${timeStr}`;
  }

  if (msgKey === yesterdayKey) {
    return `Yesterday, ${timeStr}`;
  }

  const msgYear = msgKey.slice(0, 4);
  const nowYear = todayKey.slice(0, 4);
  if (msgYear === nowYear) {
    return `${istShortDateFormatter.format(d)}, ${timeStr}`;
  }

  return `${istFullDateFormatter.format(d)}, ${timeStr}`;
};

/**
 * Activity Feed date section bucket in IST ("Today", "Yesterday", "Last 7 Days", "Earlier").
 */
export const getIstDateBucketLabel = (dateVal: any): 'Today' | 'Yesterday' | 'Last 7 Days' | 'Earlier' => {
  const d = parseUtcDateNullable(dateVal);
  if (!d) return 'Earlier';

  const now = new Date();
  const msgKey = getIstDateKey(d);
  if (msgKey === getIstDateKey(now)) return 'Today';
  if (msgKey === getIstYesterdayKey(now)) return 'Yesterday';

  const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays <= 7) return 'Last 7 Days';
  return 'Earlier';
};

/**
 * Last Seen status formatted explicitly in IST (Asia/Kolkata).
 */
export const formatIstLastSeen = (lastSeenDate?: string | Date | null): string => {
  const d = parseUtcDateNullable(lastSeenDate);
  if (!d) return 'Active recently';

  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 2) return 'Active just now';
  if (diffMins < 60) return `Last seen ${diffMins}m ago`;

  const msgKey = getIstDateKey(d);
  const timeStr = formatIstTime(d);
  if (msgKey === getIstDateKey(now)) return `Last seen today at ${timeStr}`;
  if (msgKey === getIstYesterdayKey(now)) return `Last seen yesterday at ${timeStr}`;

  return `Last seen ${istShortDateFormatter.format(d)}, ${timeStr}`;
};

/**
 * Formats any backend UTC timestamp as an IST calendar date (e.g. "15 Aug 2026").
 */
export const formatISTDate = (dateVal: any): string => {
  const d = parseUtcDateNullable(dateVal);
  if (!d) return '';
  return istFullDateFormatter.format(d);
};
