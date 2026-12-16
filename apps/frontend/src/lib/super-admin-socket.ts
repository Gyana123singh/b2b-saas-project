import { io, Socket } from 'socket.io-client';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export function isLiveSuperAdminToken(token?: string | null): boolean {
  return (
    typeof token === 'string' &&
    token.split('.').length === 3 &&
    token !== 'demo-mock-access-token' &&
    token !== 'super-admin-env-session'
  );
}

export function getSuperAdminApiOrigin(): string {
  try {
    const parsed = new URL(API_BASE_URL);
    if (
      typeof window !== 'undefined' &&
      parsed.hostname === 'localhost' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
    ) {
      return 'https://api.barinatech.online';
    }
    return parsed.origin;
  } catch {
    return 'https://api.barinatech.online';
  }
}

export function connectSuperAdminSocket(accessToken?: string | null): Socket | null {
  if (!isLiveSuperAdminToken(accessToken)) {
    return null;
  }

  return io(getSuperAdminApiOrigin(), {
    path: '/socket.io',
    auth: { token: accessToken },
    transports: ['websocket', 'polling'],
  });
}
