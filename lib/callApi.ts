import { API_BASE_URL } from '@/lib/api';

export type CallPrivacyMode = 'BOTH' | 'AUDIO_ONLY' | 'VIDEO_ONLY' | 'DISABLED';
export type CallType = 'AUDIO' | 'VIDEO';

export interface CallStatusResponse {
  success: boolean;
  isMutualMatch: boolean;
  targetCallPrivacy: CallPrivacyMode;
  permissionId: number;
  permissionStatus: 'NONE' | 'PENDING' | 'ALLOWED' | 'DECLINED' | 'REVOKED';
  permissionCallType: string;
  isRequester: boolean;
  callerPlan: {
    hasPaidPlan: boolean;
    allowAudioCall: boolean;
    allowVideoCall: boolean;
    totalAudioMinutes: number;
    remainingAudioMinutes: number;
    totalVideoMinutes: number;
    remainingVideoMinutes: number;
    maxCallDurationMinutes: number;
  };
}

export async function fetchCallPrivacyApi(token: string): Promise<{ success: boolean; callPrivacy: CallPrivacyMode }> {
  try {
    const res = await fetch(`${API_BASE_URL}/Call/privacy`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    return { success: Boolean(data?.success), callPrivacy: (data?.callPrivacy || 'BOTH') as CallPrivacyMode };
  } catch {
    return { success: false, callPrivacy: 'BOTH' };
  }
}

export async function updateCallPrivacyApi(callPrivacy: CallPrivacyMode, token: string) {
  try {
    const res = await fetch(`${API_BASE_URL}/Call/privacy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ callPrivacy }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Network error updating call privacy.' };
  }
}

export async function fetchCallStatusApi(targetUserId: number, token: string): Promise<CallStatusResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/Call/status/${targetUserId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function requestCallPermissionApi(targetUserId: number, callType: CallType, token: string) {
  try {
    const res = await fetch(`${API_BASE_URL}/Call/request-permission`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ targetUserId, callType }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Unable to send call request.' };
  }
}

export async function respondCallPermissionApi(
  otherUserId: number,
  action: 'ALLOW' | 'DECLINE' | 'REVOKE',
  token: string
) {
  try {
    const res = await fetch(`${API_BASE_URL}/Call/respond-permission`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ otherUserId, action }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Unable to update call permission.' };
  }
}

export async function initiateCallApi(targetUserId: number, callType: CallType, token: string) {
  try {
    const res = await fetch(`${API_BASE_URL}/Call/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ targetUserId, callType }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Unable to start call.' };
  }
}

export async function fetchPendingIncomingCallApi(token: string) {
  try {
    const res = await fetch(`${API_BASE_URL}/Call/pending`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { success: false, hasIncoming: false };
    return await res.json();
  } catch {
    return { success: false, hasIncoming: false };
  }
}

export async function endCallApi(
  roomId: string,
  status: 'ENDED' | 'MISSED' | 'DECLINED' | 'FAILED',
  durationSeconds: number,
  endReason: string,
  token: string
) {
  try {
    const res = await fetch(`${API_BASE_URL}/Call/end`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ roomId, status, durationSeconds, endReason }),
    });
    return await res.json();
  } catch {
    return { success: false };
  }
}
