import { apiClient } from './api-client';
import { useAuthStore } from '@/store/auth-store';

export function hasRealBackendJwt(): boolean {
  const token = useAuthStore.getState().tokens?.accessToken;
  return Boolean(
    typeof token === 'string' &&
      token.split('.').length === 3 &&
      !token.startsWith('demo-') &&
      token !== 'demo-mock-access-token' &&
      token !== 'super-admin-env-session' &&
      token !== 'mock'
  );
}

export const hrmsApi = {
  async syncPunch(payload: {
    staffId: string;
    date: string;
    timeHHMM: string;
    action: 'IN' | 'OUT' | 'BREAK_START' | 'BREAK_END';
    source: 'MANUAL' | 'SELFIE_KIOSK' | 'GPS_GEOFENCE' | 'BIOMETRIC_DEVICE' | 'REGULARIZATION';
    lat?: number;
    lng?: number;
    deviceId?: string;
    idempotencyKey: string;
  }) {
    if (!hasRealBackendJwt()) return { synced: false, offlineDemo: true };
    const res = await apiClient.post('/hrms/attendance/punch', payload);
    return { synced: true, data: res.data?.data };
  },

  async syncBulkAttendance(payload: {
    date: string;
    records: Array<{ staffId: string; status: string; notes?: string }>;
  }) {
    if (!hasRealBackendJwt()) return { synced: false, offlineDemo: true };
    const res = await apiClient.post('/hrms/attendance/mark-bulk', payload);
    return { synced: true, data: res.data?.data };
  },

  async submitRegularization(payload: {
    staffId: string;
    date: string;
    requestType: 'MISSED_PUNCH' | 'WRONG_STATUS' | 'LATE_WAIVER' | 'SHIFT_CHANGE';
    requestedInTime?: string;
    requestedOutTime?: string;
    requestedStatus?: string;
    reason: string;
  }) {
    if (!hasRealBackendJwt()) return { synced: false, offlineDemo: true };
    const res = await apiClient.post('/hrms/regularizations', payload);
    return { synced: true, data: res.data?.data };
  },

  async generatePayrollRun(payload: {
    monthYear: string;
    monthMode?: string;
    idempotencyKey: string;
  }) {
    if (!hasRealBackendJwt()) return { synced: false, offlineDemo: true };
    const res = await apiClient.post('/hrms/payroll/runs', payload);
    return { synced: true, data: res.data?.data };
  },

  async transitionPayrollRun(runId: string, targetStage: string, notes?: string) {
    if (!hasRealBackendJwt()) return { synced: false, offlineDemo: true };
    const res = await apiClient.post(`/hrms/payroll/runs/${runId}/transition`, {
      targetStage,
      notes,
    });
    return { synced: true, data: res.data?.data };
  },

  async fetchAnalyticsOverview(monthYear: string) {
    if (!hasRealBackendJwt()) return { synced: false, offlineDemo: true };
    const res = await apiClient.get('/hrms/analytics/overview', { params: { monthYear } });
    return { synced: true, data: res.data?.data };
  },

  async fetchEssPayslips() {
    if (!hasRealBackendJwt()) return { synced: false, offlineDemo: true };
    const res = await apiClient.get('/ess/payslips');
    return { synced: true, data: res.data?.data };
  },

  async reconcilePaymentLine(
    lineId: string,
    payload: { paymentStatus: 'SETTLED' | 'FAILED' | 'REVERSED'; bankUtr?: string; notes?: string }
  ) {
    if (!hasRealBackendJwt()) return { synced: false, offlineDemo: true };
    const res = await apiClient.patch(`/hrms/payments/${lineId}/reconcile`, payload);
    return { synced: true, data: res.data?.data };
  },

  async registerBiometricDevice(payload: {
    deviceCode: string;
    vendorAdapter: 'ESSL_BIOTIME' | 'ZKTECO_PUSH' | 'PAGARBOOK_LENS' | 'PAGARBOOK_ID' | 'GENERIC_WEBHOOK';
    branchId?: string;
    locationName: string;
    apiKeyHash: string;
  }) {
    if (!hasRealBackendJwt()) return { synced: false, offlineDemo: true };
    const res = await apiClient.post('/hrms/devices', payload);
    return { synced: true, data: res.data?.data };
  },

  async fetchForm24Q(year: string) {
    if (!hasRealBackendJwt()) return { synced: false, offlineDemo: true };
    const res = await apiClient.get('/hrms/reports/form24q', { params: { year } });
    return { synced: true, data: res.data?.data };
  },
};
