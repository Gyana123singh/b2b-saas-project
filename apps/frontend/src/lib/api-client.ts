import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../store/auth-store';
import { getScopedCustomDomainFromBrowser } from './white-label';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Injects Auth Bearer Token, X-Tenant-Id, X-Branch-Id, and X-Tenant-Host
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const { tokens, activeTenant, activeBranchId } = useAuthStore.getState();
    const scopedHost = getScopedCustomDomainFromBrowser();

    if (tokens?.accessToken) {
      config.headers.Authorization = `Bearer ${tokens.accessToken}`;
    }

    if (activeTenant?.id) {
      config.headers['X-Tenant-Id'] = activeTenant.id;
    }

    if (activeBranchId) {
      config.headers['X-Branch-Id'] = activeBranchId;
    }

    if (scopedHost) {
      config.headers['X-Tenant-Host'] = scopedHost;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Automatically handles token refresh on 401
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const { tokens, refreshTokens, logout } = useAuthStore.getState();
      const isRealJwt =
        typeof tokens?.accessToken === 'string' &&
        tokens.accessToken.split('.').length === 3 &&
        !tokens.accessToken.startsWith('demo-');

      if (isRealJwt && tokens?.refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refreshToken: tokens.refreshToken,
          });

          if (res.data?.success && res.data.data) {
            refreshTokens(res.data.data);
            originalRequest.headers.Authorization = `Bearer ${res.data.data.accessToken}`;
            return apiClient(originalRequest);
          }
        } catch (refreshErr) {
          logout();
          if (typeof window !== 'undefined') {
            window.location.href = '/login';
          }
        }
      }
    }

    return Promise.reject(error);
  }
);
