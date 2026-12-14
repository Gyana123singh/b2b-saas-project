import type { PermanentGateQrConfig, WebVisitor } from '@/store/campus-store';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export interface RemoteGateVisitor {
  _id?: string;
  tenantKey: string;
  gateCode: string;
  visitorId: string;
  passQrToken: string;
  name: string;
  address: string;
  phone: string;
  reason: string;
  personToMeet?: string;
  idType?: 'AADHAAR' | 'PAN' | 'DRIVING_LICENSE' | 'SELF_QR';
  idNumber?: string;
  entryTimeIst: string;
  entryTimestamp: number;
  exitTimeIst?: string;
  exitTimestamp?: number;
  durationMinutes?: number;
  status: 'INSIDE' | 'EXITED';
  verifiedExitBy?: string;
}

export function mapRemoteVisitorToWebVisitor(rv: RemoteGateVisitor): WebVisitor {
  return {
    id: rv._id || rv.visitorId,
    name: rv.name,
    address: rv.address,
    phone: rv.phone,
    idType: rv.idType || 'SELF_QR',
    idNumber: rv.idNumber || 'QR-SELF-SCAN',
    purpose: rv.reason,
    personToMeet: rv.personToMeet || 'Main Gate Reception',
    department: 'Gate QR Entry',
    entryTime: rv.entryTimeIst,
    entryTimestamp: rv.entryTimestamp,
    exitTime: rv.exitTimeIst,
    exitTimestamp: rv.exitTimestamp,
    durationMinutes: rv.durationMinutes,
    status: rv.status,
    passNumber: rv.visitorId,
    passQrToken: rv.passQrToken,
    gateCode: rv.gateCode,
    verifiedExitBy: rv.verifiedExitBy,
    appointmentType: 'WALK_IN',
    blacklistChecked: true,
  };
}

export async function fetchConsoleGateState(tenantKey: string): Promise<{
  gateConfig: PermanentGateQrConfig | null;
  visitors: WebVisitor[];
} | null> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/gate-visitors?tenantKey=${encodeURIComponent(tenantKey)}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.success || !json.data) return null;
    return {
      gateConfig: json.data.gateConfig || null,
      visitors: Array.isArray(json.data.visitors)
        ? json.data.visitors.map(mapRemoteVisitorToWebVisitor)
        : [],
    };
  } catch {
    return null;
  }
}

export async function generatePermanentGateQrApi(payload: {
  tenantKey: string;
  campusName: string;
  gateName?: string;
  createdBy?: string;
}): Promise<{ alreadyGenerated: boolean; config: PermanentGateQrConfig } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/gate-visitors/gate-qr/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.success ? json.data : null;
  } catch {
    return null;
  }
}

export async function publicCheckInVisitorApi(payload: {
  tenantKey: string;
  gateCode: string;
  name: string;
  address: string;
  phone: string;
  reason: string;
  personToMeet?: string;
  idType?: 'AADHAAR' | 'PAN' | 'DRIVING_LICENSE' | 'SELF_QR';
  idNumber?: string;
}): Promise<{ ok: boolean; visitor?: WebVisitor; error?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/gate-visitors/public/check-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json?.success) {
      return { ok: false, error: json?.error?.message || 'Check-in failed' };
    }
    return { ok: true, visitor: mapRemoteVisitorToWebVisitor(json.data) };
  } catch {
    return { ok: false, error: 'NETWORK_UNAVAILABLE' };
  }
}

export async function publicCheckOutVisitorApi(payload: {
  tenantKey?: string;
  lookup: string;
  verifiedExitBy?: string;
}): Promise<{ ok: boolean; visitor?: WebVisitor; error?: string; networkDown?: boolean }> {
  try {
    const res = await fetch(`${API_BASE_URL}/gate-visitors/public/check-out`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json?.success) {
      return { ok: false, error: json?.error?.message || 'Exit verification failed' };
    }
    return { ok: true, visitor: mapRemoteVisitorToWebVisitor(json.data) };
  } catch {
    return { ok: false, networkDown: true, error: 'NETWORK_UNAVAILABLE' };
  }
}

export async function lookupVisitorPassApi(
  lookup: string,
  tenantKey?: string
): Promise<WebVisitor | null> {
  try {
    const params = new URLSearchParams({ lookup });
    if (tenantKey) params.set('tenantKey', tenantKey);
    const res = await fetch(`${API_BASE_URL}/gate-visitors/public/pass?${params.toString()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.success || !json.data) return null;
    return mapRemoteVisitorToWebVisitor(json.data);
  } catch {
    return null;
  }
}
