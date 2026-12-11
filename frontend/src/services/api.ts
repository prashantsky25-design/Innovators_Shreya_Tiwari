const envApiUrl = (import.meta as any).env?.VITE_API_URL?.replace(/\/+$/, '');
const API_BASE = envApiUrl ? `${envApiUrl}/api` : '/api';

export const resolveAssetUrl = (assetPath?: string): string => {
  if (!assetPath) return '';
  if (assetPath.startsWith('http://') || assetPath.startsWith('https://') || assetPath.startsWith('data:')) {
    return assetPath;
  }
  return envApiUrl ? `${envApiUrl}${assetPath.startsWith('/') ? '' : '/'}${assetPath}` : assetPath;
};

export const getUserSlug = (user?: { name?: string; email?: string } | null): string => {
  const raw = user?.name || user?.email?.split('@')[0] || 'user';
  const firstWord = raw.trim().split(/\s+/)[0] || 'user';
  return firstWord.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'user';
};

export const getUserHomePath = (user?: { role?: string; name?: string; email?: string } | null): string => {
  const slug = getUserSlug(user);
  if (user?.role === 'admin') return `/admin/${slug}`;
  if (user?.role === 'organizer') return `/organizer/${slug}`;
  return `/participants/${slug}`;
};

export const getAuthToken = (): string | null => {
  return localStorage.getItem('eventsphere_token');
};

export const setAuthToken = (token: string): void => {
  localStorage.setItem('eventsphere_token', token);
};

export const removeAuthToken = (): void => {
  localStorage.removeItem('eventsphere_token');
};

export const apiFetch = async (endpoint: string, options: RequestInit = {}): Promise<any> => {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err: any = new Error(data.message || `Request failed with status ${response.status}`);
    err.status = response.status;
    throw err;
  }

  return data;
};

// Typed Service Helpers
export const api = {
  // Auth
  register: (body: any) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: any) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  googleAuth: (body: { credential?: string; email?: string; name?: string; avatarUrl?: string; googleId?: string; role?: string }) =>
    apiFetch('/auth/google', { method: 'POST', body: JSON.stringify(body) }),
  forgotPassword: (body: { email: string }) =>
    apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify(body) }),
  resetPassword: (body: { token: string; email: string; newPassword: string }) =>
    apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify(body) }),
  changePassword: (body: { currentPassword?: string; newPassword: string }) =>
    apiFetch('/auth/change-password', { method: 'POST', body: JSON.stringify(body) }),
  getMe: () => apiFetch('/auth/me'),
  updateProfile: (body: any) => apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(body) }),

  // Events
  getEvents: (params?: Record<string, any>) => {
    const query = new URLSearchParams(params || {}).toString();
    return apiFetch(`/events${query ? `?${query}` : ''}`);
  },
  getEvent: (identifier: string) => apiFetch(`/events/${identifier}`),
  createEvent: (body: any) => apiFetch('/events', { method: 'POST', body: JSON.stringify(body) }),
  updateEvent: (id: string, body: any) => apiFetch(`/events/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  getOrganizerEvents: () => apiFetch('/events/organizer/my-events'),
  importCatalog: () => apiFetch('/events/import-catalog', { method: 'POST' }),
  getDomains: () => apiFetch('/events/domains'),

  // Registrations & Tickets
  registerForEvent: (body: { eventId: string; customAnswers?: any }) =>
    apiFetch('/registrations', { method: 'POST', body: JSON.stringify(body) }),
  getMyRegistrations: () => apiFetch('/registrations/my-registrations'),
  getEventRegistrations: (eventId: string) => apiFetch(`/registrations/event/${eventId}`),

  // Attendance & Check-in
  scanTicket: (body: { tokenOrCode: string; eventId?: string }) =>
    apiFetch('/attendance/scan', { method: 'POST', body: JSON.stringify(body) }),
  getAttendanceHistory: () => apiFetch('/attendance/my-history'),
  getLiveAttendance: (eventId: string) => apiFetch(`/attendance/event/${eventId}/live`),

  // Certificates
  getMyCertificates: () => apiFetch('/certificates/my-certificates'),
  verifyCertificate: (certificateId: string) => apiFetch(`/certificates/verify/${certificateId}`),
  saveCertificateTemplate: (body: any) => apiFetch('/certificates/templates', { method: 'POST', body: JSON.stringify(body) }),
  getTemplates: () => apiFetch('/certificates/templates'),

  // Galleries
  getGallery: (eventId: string) => apiFetch(`/gallery/event/${eventId}`),
  uploadGalleryPhoto: (eventId: string, formData: FormData) =>
    apiFetch(`/gallery/event/${eventId}/photos`, { method: 'POST', body: formData }),
  publishGallery: (eventId: string) => apiFetch(`/gallery/event/${eventId}/publish`, { method: 'POST' }),
  publishAlbum: (eventId: string) => apiFetch(`/gallery/event/${eventId}/publish`, { method: 'POST' }),

  // Rewards & Gamification
  getRewardsDashboard: () => apiFetch('/rewards/dashboard'),
  getLeaderboard: () => apiFetch('/rewards/leaderboard'),
  claimGoodie: (body: { goodieId: string; shippingSize?: string; deliveryNote?: string }) =>
    apiFetch('/rewards/claim-goodie', { method: 'POST', body: JSON.stringify(body) }),

  // Notifications
  getNotifications: () => apiFetch('/notifications'),
  markNotificationRead: (id: string) => apiFetch(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllNotificationsRead: () => apiFetch('/notifications/read-all', { method: 'PUT' }),

  // Admin
  getAdminMetrics: () => apiFetch('/admin/metrics'),
  getAdminUsers: () => apiFetch('/admin/users'),
  updateUserRole: (id: string, role: string) => apiFetch(`/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) }),
  moderateEvent: (id: string, body: any) => apiFetch(`/admin/events/${id}/moderate`, { method: 'PUT', body: JSON.stringify(body) }),
  createDomain: (body: any) => apiFetch('/admin/domains', { method: 'POST', body: JSON.stringify(body) }),
  getAuditLogs: () => apiFetch('/admin/audit-logs'),
  getEmailLogs: () => apiFetch('/admin/email-logs'),

  // AI Agents & Human-in-the-Loop (HITL)
  getAgentDecisions: (params?: { status?: string; eventId?: string }) => {
    const query = new URLSearchParams(params as any || {}).toString();
    return apiFetch(`/agents/decisions${query ? `?${query}` : ''}`);
  },
  proposeCertificateDesign: (body: { eventId: string; sponsors?: any[]; customPrompt?: string }) =>
    apiFetch('/agents/certificate-design', { method: 'POST', body: JSON.stringify(body) }),
  proposeEventReadiness: (body: { eventId: string }) =>
    apiFetch('/agents/event-readiness', { method: 'POST', body: JSON.stringify(body) }),
  proposeBatchCertificates: (body: { eventId: string }) =>
    apiFetch('/agents/batch-certificates', { method: 'POST', body: JSON.stringify(body) }),
  resolveAgentDecision: (
    id: string,
    body: { action: 'approve' | 'modify_approve' | 'reject'; humanEdits?: any; humanFeedback?: string }
  ) => apiFetch(`/agents/decisions/${id}/resolve`, { method: 'POST', body: JSON.stringify(body) }),
  previewCertificatePdf: (body: any) =>
    apiFetch('/agents/preview-certificate', { method: 'POST', body: JSON.stringify(body) }),

  // Hackathon Submissions & Codeforces-Style AI Judge
  uploadSubmissionPpt: (formData: FormData) =>
    apiFetch('/submissions/upload-ppt', { method: 'POST', body: formData }),
  submitHackathonProject: (body: any) =>
    apiFetch('/submissions', { method: 'POST', body: JSON.stringify(body) }),
  getMySubmissionForEvent: (eventId: string) => apiFetch(`/submissions/my/${eventId}`),
  getMySubmissions: () => apiFetch('/submissions/my'),
  getEventSubmissions: (eventId: string) => apiFetch(`/submissions/event/${eventId}`),
  rejudgeSubmission: (id: string) => apiFetch(`/submissions/${id}/rejudge`, { method: 'POST' }),
  humanReviewSubmission: (id: string, body: { status: 'approved' | 'rejected'; note?: string }) =>
    apiFetch(`/submissions/${id}/human-review`, { method: 'POST', body: JSON.stringify(body) }),
  publishHackathonResults: (eventId: string) =>
    apiFetch(`/submissions/event/${eventId}/publish-results`, { method: 'POST' }),
};
