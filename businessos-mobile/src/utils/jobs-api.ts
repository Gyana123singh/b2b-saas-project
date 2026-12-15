import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://api.barinatech.online/api/v1';

const JOBS_TOKEN_KEY = 'barina_jobs_mobile_jwt_v1';

export async function getJobsAuthToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(JOBS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setJobsAuthToken(token: string | null): Promise<void> {
  try {
    if (token) await AsyncStorage.setItem(JOBS_TOKEN_KEY, token);
    else await AsyncStorage.removeItem(JOBS_TOKEN_KEY);
  } catch {
    // Ignore storage failure cleanly
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getJobsAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const json = await res.json();
  if (!res.ok || !json?.success) {
    throw new Error(json?.error?.message || `Request failed (${res.status})`);
  }
  return json.data as T;
}

export const mobileJobsApi = {
  searchJobs: (query = '') => request<{ items: any[]; total: number }>(`/jobs${query}`),
  getCategories: () => request<any[]>('/jobs/categories'),
  getJobBySlug: (slug: string) => request<any>(`/jobs/${encodeURIComponent(slug)}`),
  registerSeeker: (body: any) =>
    request<any>('/job-seekers/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    request<any>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  getSeekerMe: () => request<any>('/job-seekers/me'),
  updateSeekerProfile: (body: any) =>
    request<any>('/job-seekers/profile', { method: 'PUT', body: JSON.stringify(body) }),
  uploadResume: (body: any) =>
    request<any>('/job-seekers/resumes', { method: 'POST', body: JSON.stringify(body) }),
  getSavedJobs: () => request<any[]>('/job-seekers/saved-jobs'),
  saveJob: (jobId: string) =>
    request<any>(`/job-seekers/saved-jobs/${jobId}`, { method: 'POST' }),
  unsaveJob: (jobId: string) =>
    request<any>(`/job-seekers/saved-jobs/${jobId}`, { method: 'DELETE' }),
  applyForJob: (body: any) =>
    request<any>('/applications', { method: 'POST', body: JSON.stringify(body) }),
  getMyApplications: () => request<any[]>('/applications/me'),
  getInterviews: (scope?: 'candidate') =>
    request<any[]>(`/interviews${scope ? `?scope=${scope}` : ''}`),
  getEmployerMe: () => request<any>('/employers/me'),
  getEmployerJobs: () => request<any[]>('/employers/jobs'),
  getEmployerApplications: () => request<any[]>('/employers/applications'),
  createEmployerJob: (body: any) =>
    request<any>('/employers/jobs', { method: 'POST', body: JSON.stringify(body) }),
};
