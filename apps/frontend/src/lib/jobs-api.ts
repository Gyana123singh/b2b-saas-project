import { apiClient } from './api-client';

export const jobsApi = {
  // Public Marketplace
  searchJobs: async (params: Record<string, any> = {}) => {
    const res = await apiClient.get('/jobs', { params });
    return res.data.data;
  },
  getFeaturedJobs: async () => {
    const res = await apiClient.get('/jobs/featured');
    return res.data.data;
  },
  getUrgentJobs: async () => {
    const res = await apiClient.get('/jobs/urgent');
    return res.data.data;
  },
  getWalkInJobs: async () => {
    const res = await apiClient.get('/jobs/walk-in');
    return res.data.data;
  },
  getCategories: async () => {
    const res = await apiClient.get('/jobs/categories');
    return res.data.data;
  },
  getLocations: async () => {
    const res = await apiClient.get('/jobs/locations');
    return res.data.data;
  },
  getCompanies: async (params: Record<string, any> = {}) => {
    const res = await apiClient.get('/jobs/companies', { params });
    return res.data.data;
  },
  getCompanyBySlug: async (slug: string) => {
    const res = await apiClient.get(`/jobs/companies/${encodeURIComponent(slug)}`);
    return res.data.data;
  },
  getJobBySlug: async (slug: string) => {
    const res = await apiClient.get(`/jobs/${encodeURIComponent(slug)}`);
    return res.data.data;
  },

  // Job Seeker
  registerSeeker: async (payload: any) => {
    const res = await apiClient.post('/job-seekers/register', payload);
    return res.data.data;
  },
  getSeekerMe: async () => {
    const res = await apiClient.get('/job-seekers/me');
    return res.data.data;
  },
  updateSeekerProfile: async (payload: any) => {
    const res = await apiClient.put('/job-seekers/profile', payload);
    return res.data.data;
  },
  uploadResume: async (payload: any) => {
    const res = await apiClient.post('/job-seekers/resumes', payload);
    return res.data.data;
  },
  deleteResume: async (id: string) => {
    const res = await apiClient.delete(`/job-seekers/resumes/${id}`);
    return res.data.data;
  },
  getSavedJobs: async () => {
    const res = await apiClient.get('/job-seekers/saved-jobs');
    return res.data.data;
  },
  saveJob: async (jobId: string) => {
    const res = await apiClient.post(`/job-seekers/saved-jobs/${jobId}`);
    return res.data.data;
  },
  unsaveJob: async (jobId: string) => {
    const res = await apiClient.delete(`/job-seekers/saved-jobs/${jobId}`);
    return res.data.data;
  },
  getSeekerApplications: async () => {
    const res = await apiClient.get('/applications/me');
    return res.data.data;
  },
  applyForJob: async (payload: any) => {
    const res = await apiClient.post('/applications', payload);
    return res.data.data;
  },
  withdrawApplication: async (appId: string) => {
    const res = await apiClient.post(`/applications/${appId}/withdraw`);
    return res.data.data;
  },

  // Employers & Recruiters
  onboardEmployer: async (payload: any) => {
    const res = await apiClient.post('/employers/onboard', payload);
    return res.data.data;
  },
  getEmployerMe: async () => {
    const res = await apiClient.get('/employers/me');
    return res.data.data;
  },
  updateEmployerProfile: async (payload: any) => {
    const res = await apiClient.put('/employers/profile', payload);
    return res.data.data;
  },
  submitEmployerVerification: async (payload: any) => {
    const res = await apiClient.post('/employers/verification', payload);
    return res.data.data;
  },
  getEmployerJobs: async (params: Record<string, any> = {}) => {
    const res = await apiClient.get('/employers/jobs', { params });
    return res.data.data;
  },
  createEmployerJob: async (payload: any) => {
    const res = await apiClient.post('/employers/jobs', payload);
    return res.data.data;
  },
  updateEmployerJob: async (id: string, payload: any) => {
    const res = await apiClient.put(`/employers/jobs/${id}`, payload);
    return res.data.data;
  },
  submitEmployerJob: async (id: string) => {
    const res = await apiClient.post(`/employers/jobs/${id}/submit`);
    return res.data.data;
  },
  closeEmployerJob: async (id: string) => {
    const res = await apiClient.post(`/employers/jobs/${id}/close`);
    return res.data.data;
  },
  pauseEmployerJob: async (id: string) => {
    const res = await apiClient.post(`/employers/jobs/${id}/pause`);
    return res.data.data;
  },
  getEmployerApplications: async (params: Record<string, any> = {}) => {
    const res = await apiClient.get('/employers/applications', { params });
    return res.data.data;
  },
  getEmployerApplicationById: async (id: string) => {
    const res = await apiClient.get(`/employers/applications/${id}`);
    return res.data.data;
  },
  updateApplicationStatus: async (id: string, payload: any) => {
    const res = await apiClient.post(`/employers/applications/${id}/status`, payload);
    return res.data.data;
  },
  getEmployerTeam: async () => {
    const res = await apiClient.get('/employers/team');
    return res.data.data;
  },
  assignRecruiter: async (payload: any) => {
    const res = await apiClient.post('/employers/team', payload);
    return res.data.data;
  },
  getEmployerPlans: async () => {
    const res = await apiClient.get('/employers/plans');
    return res.data.data;
  },
  upgradeEmployerPlan: async (tier: string) => {
    const res = await apiClient.post('/employers/subscriptions/upgrade', { tier });
    return res.data.data;
  },
  promoteEmployerJob: async (jobId: string, type: 'FEATURED' | 'URGENT') => {
    const res = await apiClient.post(`/employers/jobs/${jobId}/promote`, { type });
    return res.data.data;
  },
  getEmployerOrders: async () => {
    const res = await apiClient.get('/employers/billing/orders');
    return res.data.data;
  },
  getEmployerAnalytics: async () => {
    const res = await apiClient.get('/employers/analytics');
    return res.data.data;
  },

  // Interviews, Reports & Notifications
  getInterviews: async (scope?: 'candidate') => {
    const res = await apiClient.get('/interviews', { params: scope ? { scope } : {} });
    return res.data.data;
  },
  scheduleInterview: async (payload: any) => {
    const res = await apiClient.post('/interviews', payload);
    return res.data.data;
  },
  updateInterview: async (id: string, payload: any) => {
    const res = await apiClient.put(`/interviews/${id}`, payload);
    return res.data.data;
  },
  cancelInterview: async (id: string, reason: string) => {
    const res = await apiClient.post(`/interviews/${id}/cancel`, { reason });
    return res.data.data;
  },
  submitReport: async (payload: any) => {
    const res = await apiClient.post('/jobs-reports', payload);
    return res.data.data;
  },
  getNotifications: async () => {
    const res = await apiClient.get('/jobs-notifications');
    return res.data.data;
  },
  markNotificationRead: async (id: string) => {
    const res = await apiClient.post(`/jobs-notifications/${id}/read`);
    return res.data.data;
  },

  // Super Admin & Moderator Marketplace
  adminGetJobs: async (params: Record<string, any> = {}) => {
    const res = await apiClient.get('/super-admin/jobs', { params });
    return res.data.data;
  },
  adminApproveJob: async (id: string, notes?: string) => {
    const res = await apiClient.post(`/super-admin/jobs/${id}/approve`, { notes });
    return res.data.data;
  },
  adminRejectJob: async (id: string, reason: string) => {
    const res = await apiClient.post(`/super-admin/jobs/${id}/reject`, { reason });
    return res.data.data;
  },
  adminSuspendJob: async (id: string, reason: string) => {
    const res = await apiClient.post(`/super-admin/jobs/${id}/suspend`, { reason });
    return res.data.data;
  },
  adminFeatureJob: async (id: string, isFeatured: boolean) => {
    const res = await apiClient.post(`/super-admin/jobs/${id}/feature`, { isFeatured });
    return res.data.data;
  },
  adminGetEmployers: async () => {
    const res = await apiClient.get('/super-admin/employers');
    return res.data.data;
  },
  adminVerifyEmployer: async (id: string, status: string, notes?: string) => {
    const res = await apiClient.post(`/super-admin/employers/${id}/verify`, { status, notes });
    return res.data.data;
  },
  adminSuspendEmployer: async (id: string, suspend: boolean, reason?: string) => {
    const res = await apiClient.post(`/super-admin/employers/${id}/suspend`, { suspend, reason });
    return res.data.data;
  },
  adminGetJobSeekers: async () => {
    const res = await apiClient.get('/super-admin/job-seekers');
    return res.data.data;
  },
  adminGetRecruiters: async () => {
    const res = await apiClient.get('/super-admin/recruiters');
    return res.data.data;
  },
  adminGetCategories: async () => {
    const res = await apiClient.get('/super-admin/categories');
    return res.data.data;
  },
  adminCreateCategory: async (payload: any) => {
    const res = await apiClient.post('/super-admin/categories', payload);
    return res.data.data;
  },
  adminUpdateCategory: async (id: string, payload: any) => {
    const res = await apiClient.put(`/super-admin/categories/${id}`, payload);
    return res.data.data;
  },
  adminGetLocations: async () => {
    const res = await apiClient.get('/super-admin/locations');
    return res.data.data;
  },
  adminCreateLocation: async (payload: any) => {
    const res = await apiClient.post('/super-admin/locations', payload);
    return res.data.data;
  },
  adminGetReports: async () => {
    const res = await apiClient.get('/super-admin/marketplace/reports');
    return res.data.data;
  },
  adminResolveReport: async (id: string, status: string, resolutionNotes: string) => {
    const res = await apiClient.post(`/super-admin/marketplace/reports/${id}/resolve`, {
      status,
      resolutionNotes,
    });
    return res.data.data;
  },
  adminGetMarketplaceAnalytics: async (params: Record<string, any> = {}) => {
    const res = await apiClient.get('/super-admin/marketplace/analytics', { params });
    return res.data.data;
  },
  adminGetAuditLogs: async () => {
    const res = await apiClient.get('/super-admin/marketplace/audit-logs');
    return res.data.data;
  },
  adminGetSettings: async () => {
    const res = await apiClient.get('/super-admin/marketplace/settings');
    return res.data.data;
  },
  adminUpdateSettings: async (payload: any) => {
    const res = await apiClient.put('/super-admin/marketplace/settings', payload);
    return res.data.data;
  },
};
