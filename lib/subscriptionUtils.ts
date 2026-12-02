export interface SubscriptionStatus {
  isPaid: boolean;
  planName: string;
  isExpired: boolean;
  expiryDate: string | null;
  remainingContacts: number;
  canChat: boolean;
  canViewContact: boolean;
}

function parseBoolStrict(val: any, defaultVal: boolean): boolean {
  if (val === undefined || val === null) return defaultVal;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  const s = String(val).trim().toLowerCase();
  if (s === 'true' || s === '1' || s === 'yes') return true;
  if (s === 'false' || s === '0' || s === 'no' || s === '') return false;
  return defaultVal;
}

function isExpiryTimestampPast(rawExpiry: any): boolean {
  if (!rawExpiry) return false;
  let str = String(rawExpiry).trim();
  if (!str) return false;
  // SQL Server DATETIME2/DATETIME values from API are stored in UTC; if timezone suffix missing, treat as UTC
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(str) && !/[zZ]|[+-]\d{2}:\d{2}$/.test(str)) {
    str = `${str}Z`;
  }
  const expMs = new Date(str).getTime();
  if (Number.isNaN(expMs)) return false;
  return expMs <= Date.now();
}

function clearCachedDashboardFeeds() {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith('cached_dashboard_feed_')) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {}
}

/**
 * 👑 Synchronize Active Subscription cleanly across localStorage and trigger reactive UI updates.
 * Strictly handles BOTH Upgrades (Free -> VIP) AND Expirations/Downgrades (VIP -> Free) with zero refresh!
 */
export const syncSubscriptionToStorage = (rawActive: any) => {
  if (typeof window === 'undefined') return;
  try {
    const prevStatus = getClientSubscriptionStatus();
    const wasPaid = prevStatus.isPaid;

    // Safely unwrap if nested under .data
    const active =
      rawActive && typeof rawActive === 'object' && 'data' in rawActive
        ? rawActive.data
        : rawActive;

    // Resolve current userId for strict session scoping
    let currentUserId = 0;
    try {
      const uRaw = localStorage.getItem('user_details') || localStorage.getItem('user_session');
      if (uRaw) {
        const u = JSON.parse(uRaw);
        currentUserId = Number(u.userId || u.UserId || u.id || 0);
      }
    } catch {}

    // If API explicitly returned null / empty / no active subscription -> downgrade cleanly to Free!
    if (!active || typeof active !== 'object' || Object.keys(active).length === 0) {
      const freeSnapshot = {
        userId: currentUserId || undefined,
        isPaid: false,
        isActive: false,
        isExpired: true,
        planName: 'Free Member',
        expiryDate: null,
        remainingContacts: 0,
      };
      localStorage.setItem('active_subscription', JSON.stringify(freeSnapshot));
      syncUserObjects(false, 'Free Member', null, 0);
      if (wasPaid) clearCachedDashboardFeeds();
      dispatchSubEvents(false, wasPaid, null);
      return;
    }

    const rawExpiry =
      active.expiryDate ||
      active.ExpiryDate ||
      active.endDate ||
      active.EndDate ||
      active.planExpiryDate ||
      active.PlanExpiryDate ||
      active.ExpiresAt ||
      active.expiresAt ||
      null;

    // Strict IsActive + IsExpired + UTC ExpiryDate validation (ALL must pass!)
    const hasExplicitIsActive = active.isActive !== undefined || active.IsActive !== undefined;
    const isActiveFlag = hasExplicitIsActive
      ? parseBoolStrict(active.isActive ?? active.IsActive, false)
      : true;

    const explicitExpired = parseBoolStrict(active.isExpired ?? active.IsExpired, false);
    const timeExpired = isExpiryTimestampPast(rawExpiry);
    const isExpired = !isActiveFlag || explicitExpired || timeExpired;

    const rawName = String(
      active.planName ||
        active.PlanName ||
        active.membershipType ||
        active.MembershipType ||
        active.name ||
        active.Plan ||
        ''
    ).trim();

    const hasExplicitPaid =
      active.isPaid !== undefined ||
      active.IsPaid !== undefined ||
      active.isCurrentUserPaid !== undefined ||
      active.IsCurrentUserPaid !== undefined;
    const isPaidFlag = hasExplicitPaid
      ? parseBoolStrict(
          active.isPaid ?? active.IsPaid ?? active.isCurrentUserPaid ?? active.IsCurrentUserPaid,
          false
        )
      : false;

    const isNamedPaid = rawName.length > 0 && !rawName.toLowerCase().includes('free');
    const isCurrentlyPaid = !isExpired && isActiveFlag && (isPaidFlag || isNamedPaid);
    const finalPlanName = isCurrentlyPaid ? rawName || 'VIP Member' : 'Free Member';

    // Calculate remaining contacts views (ALWAYS 0 when expired/free)
    let remainingViews = 0;
    if (isCurrentlyPaid) {
      if (active.remainingContacts != null) remainingViews = Number(active.remainingContacts);
      else if (active.RemainingContacts != null) remainingViews = Number(active.RemainingContacts);
      else if (active.remainingContactsAllowed != null) remainingViews = Number(active.remainingContactsAllowed);
      else if (active.RemainingContactsAllowed != null) remainingViews = Number(active.RemainingContactsAllowed);
      else if (active.totalContactsAllowed != null && active.contactsUsed != null)
        remainingViews = Math.max(0, Number(active.totalContactsAllowed) - Number(active.contactsUsed));
      else if (active.TotalContactsAllowed != null && active.ContactsUsed != null)
        remainingViews = Math.max(0, Number(active.TotalContactsAllowed) - Number(active.ContactsUsed));
      else if (active.contactViewsAllowed != null) remainingViews = Number(active.contactViewsAllowed);
      else remainingViews = 50;
    }

    const snapshot = {
      ...active,
      userId: Number(active.userId || active.UserId || currentUserId || 0) || undefined,
      isActive: isCurrentlyPaid,
      isPaid: isCurrentlyPaid,
      isExpired: !isCurrentlyPaid,
      planName: finalPlanName,
      expiryDate: rawExpiry,
      remainingContacts: isCurrentlyPaid ? Math.max(0, remainingViews) : 0,
    };
    localStorage.setItem('active_subscription', JSON.stringify(snapshot));

    syncUserObjects(isCurrentlyPaid, finalPlanName, rawExpiry, isCurrentlyPaid ? Math.max(0, remainingViews) : 0);

    if (wasPaid !== isCurrentlyPaid) {
      clearCachedDashboardFeeds();
    }

    dispatchSubEvents(isCurrentlyPaid, wasPaid, rawExpiry);
  } catch (e) {
    console.error('Error syncing subscription to storage:', e);
  }
};

function syncUserObjects(
  isCurrentlyPaid: boolean,
  finalPlanName: string,
  rawExpiry: string | null,
  remainingContacts: number
) {
  const syncUserObj = (key: string) => {
    const stored = localStorage.getItem(key);
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored);
      parsed.isPaid = isCurrentlyPaid;
      parsed.IsPaid = isCurrentlyPaid;
      parsed.isCurrentUserPaid = isCurrentlyPaid;
      parsed.IsCurrentUserPaid = isCurrentlyPaid;
      parsed.isPlanExpired = !isCurrentlyPaid;
      parsed.planName = finalPlanName;
      parsed.membershipType = finalPlanName;
      parsed.planExpiryDate = rawExpiry;
      parsed.expiryDate = rawExpiry;
      parsed.remainingContacts = remainingContacts;
      localStorage.setItem(key, JSON.stringify(parsed));
    } catch {}
  };
  syncUserObj('user_details');
  syncUserObj('user_session');
  syncUserObj('cached_profile_details');
}

function dispatchSubEvents(isPaid: boolean, wasPaid: boolean, expiryDate: string | null) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('subscription_updated', {
      detail: { isPaid, wasPaid, changed: wasPaid !== isPaid, expiryDate },
    })
  );
  window.dispatchEvent(new Event('user_details_updated'));
}

export const getClientSubscriptionStatus = (): SubscriptionStatus => {
  if (typeof window === 'undefined') {
    return {
      isPaid: false,
      planName: '',
      isExpired: true,
      expiryDate: null,
      remainingContacts: 0,
      canChat: false,
      canViewContact: false,
    };
  }

  try {
    let currentUserId = 0;
    try {
      const userRaw = localStorage.getItem('user_details') || localStorage.getItem('user_session');
      if (userRaw) {
        const u = JSON.parse(userRaw);
        currentUserId = Number(u.userId || u.UserId || u.id || 0);
      }
    } catch {}

    // 1. Authoritative active_subscription snapshot first
    const activeRaw = localStorage.getItem('active_subscription');
    if (activeRaw) {
      try {
        const active = JSON.parse(activeRaw);
        const subUserId = Number(active.userId || active.UserId || 0);

        if (currentUserId > 0 && subUserId > 0 && currentUserId !== subUserId) {
          localStorage.removeItem('active_subscription');
        } else {
          const rawExpiry =
            active.expiryDate ||
            active.ExpiryDate ||
            active.endDate ||
            active.EndDate ||
            active.planExpiryDate ||
            active.PlanExpiryDate ||
            active.ExpiresAt ||
            active.expiresAt ||
            null;

          const hasExplicitIsActive = active.isActive !== undefined || active.IsActive !== undefined;
          const isActiveFlag = hasExplicitIsActive
            ? parseBoolStrict(active.isActive ?? active.IsActive, false)
            : true;
          const explicitExpired = parseBoolStrict(active.isExpired ?? active.IsExpired, false);
          const timeExpired = isExpiryTimestampPast(rawExpiry);
          const isExpired = !isActiveFlag || explicitExpired || timeExpired;

          const rawName = String(
            active.planName ||
              active.PlanName ||
              active.membershipType ||
              active.MembershipType ||
              active.name ||
              ''
          ).trim();

          const isPaidFlag = parseBoolStrict(
            active.isPaid ?? active.IsPaid ?? active.isCurrentUserPaid ?? active.IsCurrentUserPaid,
            false
          );
          const hasPaidPlanName =
            rawName.length > 0 && !rawName.toLowerCase().includes('free');

          const isPaid = !isExpired && isActiveFlag && (isPaidFlag || hasPaidPlanName);

          if (!isPaid) {
            return {
              isPaid: false,
              planName: 'Free Member',
              isExpired: true,
              expiryDate: rawExpiry,
              remainingContacts: 0,
              canChat: false,
              canViewContact: false,
            };
          }

          let remainingContacts = 0;
          if (active.remainingContacts != null) remainingContacts = Number(active.remainingContacts);
          else if (active.RemainingContacts != null) remainingContacts = Number(active.RemainingContacts);
          else if (active.remainingContactsAllowed != null) remainingContacts = Number(active.remainingContactsAllowed);
          else if (active.totalContactsAllowed != null && active.contactsUsed != null)
            remainingContacts = Math.max(0, Number(active.totalContactsAllowed) - Number(active.contactsUsed));
          else remainingContacts = 50;

          return {
            isPaid: true,
            planName: rawName || 'VIP Member',
            isExpired: false,
            expiryDate: rawExpiry,
            remainingContacts: Math.max(0, remainingContacts),
            canChat: true,
            canViewContact: remainingContacts > 0,
          };
        }
      } catch {}
    }

    // 2. Fallback to user_details / user_session (strictly checks expiryDate too!)
    const raw = localStorage.getItem('user_details') || localStorage.getItem('user_session');
    if (!raw) {
      return {
        isPaid: false,
        planName: 'Free Member',
        isExpired: true,
        expiryDate: null,
        remainingContacts: 0,
        canChat: false,
        canViewContact: false,
      };
    }

    const u = JSON.parse(raw);
    const expiry =
      u.planExpiryDate ||
      u.expiryDate ||
      u.ExpiresAt ||
      u.ExpiryDate ||
      u.endDate ||
      u.EndDate ||
      null;

    const explicitExpired = parseBoolStrict(u.isPlanExpired ?? u.IsPlanExpired ?? u.isExpired, false);
    const timeExpired = isExpiryTimestampPast(expiry);
    const isExpired = explicitExpired || timeExpired;

    const explicitPaid = parseBoolStrict(
      u.isPaid ?? u.IsPaid ?? u.isCurrentUserPaid ?? u.IsCurrentUserPaid,
      false
    );
    const planName = String(u.planName || u.membershipType || u.MembershipType || '').trim();
    const isPaid = explicitPaid && !isExpired;
    const remainingContacts = isPaid
      ? Number(u.remainingContacts ?? u.remainingContactsAllowed ?? u.RemainingContacts ?? 50)
      : 0;

    return {
      isPaid,
      planName: isPaid ? planName || 'VIP Member' : 'Free Member',
      isExpired: !isPaid,
      expiryDate: expiry,
      remainingContacts: Math.max(0, remainingContacts),
      canChat: isPaid,
      canViewContact: isPaid && remainingContacts > 0,
    };
  } catch {
    return {
      isPaid: false,
      planName: 'Free Member',
      isExpired: true,
      expiryDate: null,
      remainingContacts: 0,
      canChat: false,
      canViewContact: false,
    };
  }
};
