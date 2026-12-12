import type { Competition } from '../types/competition.js';
const envApiUrl = (import.meta as any).env?.VITE_API_URL?.replace(/\/+$/, '');
const API_BASE = envApiUrl ? `${envApiUrl}/api` : '/api';
const catalogTimeout = 12_000;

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

export function getAuthRedirect() {
  const target = new URLSearchParams(window.location.search).get('redirect');
  return target && /^\/(?![\/\\])/.test(target) && !/[\u0000-\u001f\\]/.test(target) ? target : null;
}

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

async function fetchProjectDeck(url: string, signal?: AbortSignal) {
  if (!/^\/api\/submissions\/decks\/[\da-f]{24}$/i.test(url)) throw new Error('Invalid deck link.');
  const response = await fetch(`${API_BASE}${url.slice(4)}`, {
    signal, headers: { Authorization: `Bearer ${getAuthToken()}` },
  });
  if (!response.ok) throw new Error('The deck could not be opened.');
  return response.blob();
}

// Typed Service Helpers
export const api = {
  // Auth
  register: (body: any) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: any) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  googleAuth: (body: { credential: string; role?: string }) =>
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
    return apiFetch(`/events${query ? `?${query}` : ''}`, { signal: AbortSignal.timeout(catalogTimeout) });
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
  saveGalleryDriveLink: (eventId: string, url: string) =>
    apiFetch(`/gallery/event/${eventId}/drive-link`, { method: 'PUT', body: JSON.stringify({ url }) }),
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

  getDemoUniversityRoster: () => apiFetch('/integrations/university/demo'),
  importDemoUniversityRoster: () => apiFetch('/integrations/university/demo/import', { method: 'POST' }),

  // Project submissions and evaluation
  getAnalysisConsent: () => apiFetch('/consents/me'),
  setAnalysisConsent: (policy: string, granted: boolean) =>
    apiFetch('/consents/project-analysis', { method: 'PUT', body: JSON.stringify({ policy, granted }) }),
  getScoringConsent: () => apiFetch('/consents/ai-scoring'),
  setScoringConsent: (policy: string, granted: boolean) =>
    apiFetch('/consents/ai-scoring', { method: 'PUT', body: JSON.stringify({ policy, granted }) }),
  getCompetition: (eventId: string) => apiFetch(`/events/${eventId}/competition`),
  getCompetitionManagement: (eventId: string, roundId?: string) =>
    apiFetch(`/events/${eventId}/competition/manage${roundId ? `?roundId=${encodeURIComponent(roundId)}` : ''}`),
  saveCompetition: (eventId: string, competition: Competition) =>
    apiFetch(`/events/${eventId}/competition`, { method: 'PUT', body: JSON.stringify(competition) }),
  changeCompetitionRound: (eventId: string, roundId: string, action: 'open' | 'close' | 'judge' | 'publish' | 'reopen',
    overrides?: { submissionId: string; qualifies: boolean; reason: string }[], aiApprovalToken?: string) =>
    apiFetch(`/events/${eventId}/competition/rounds/${encodeURIComponent(roundId)}/${action}`, {
      method: 'POST', body: overrides || aiApprovalToken ? JSON.stringify({ overrides, aiApprovalToken }) : undefined,
    }),
  openLiveDemoReview: (eventId: string, roundId: string, previousSubmissionId: string) =>
    apiFetch(`/events/${eventId}/competition/rounds/${encodeURIComponent(roundId)}/live-review`, {
      method: 'POST', body: JSON.stringify({ previousSubmissionId }),
    }),
  recordLiveDemoDecision: (id: string, body: { versionId: string; scores: Record<string, number>; status: 'approved' | 'rejected'; note: string; trackVerified: boolean }) =>
    apiFetch(`/submissions/${id}/live-review`, { method: 'POST', body: JSON.stringify(body) }),
  getProjectVersions: (id: string) => apiFetch(`/submissions/${id}/versions`),
  getReviewWorkspace: (id: string) => apiFetch(`/submissions/${id}/review`),
  getJudgeAssignments: (pendingOnly = false) => apiFetch(`/submissions/judge-assignments${pendingOnly ? '?pending=true' : ''}`),
  saveIndependentReview: (id: string, body: { versionId: string; roundId?: string; scores: Record<string, number>; note: string }) =>
    apiFetch(`/submissions/${id}/independent-review`, { method: 'POST', body: JSON.stringify(body) }),
  assignJudge: (id: string, email: string) =>
    apiFetch(`/submissions/${id}/assign-judge`, { method: 'POST', body: JSON.stringify({ email }) }),
  setEvaluationRounds: (id: string, count: 1 | 3 | 4) =>
    apiFetch(`/submissions/event/${id}/rounds`, { method: 'PUT', body: JSON.stringify({ count }) }),
  setRubric: (id: string, criteria: { title: string; weight: number }[]) =>
    apiFetch(`/submissions/event/${id}/rubric`, { method: 'PUT', body: JSON.stringify({ criteria }) }),
  correctEvidence: (id: string, body: { versionId: string; evidenceId: string; status: string; reason: string }) =>
    apiFetch(`/submissions/${id}/evidence-corrections`, { method: 'POST', body: JSON.stringify(body) }),
  getAssessment: (id: string) => apiFetch(`/submissions/${id}/report`),
  fileAppeal: (id: string, reason: string) =>
    apiFetch(`/submissions/${id}/appeal`, { method: 'POST', body: JSON.stringify({ reason }) }),
  resolveAppeal: (id: string, response: string) =>
    apiFetch(`/submissions/${id}/appeal`, { method: 'PUT', body: JSON.stringify({ response }) }),
  downloadProjectDeck: async (url: string, name: string) => {
    const blobUrl = URL.createObjectURL(await fetchProjectDeck(url));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = name || 'pitch-deck';
    link.click();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  },
  getProjectDeck: fetchProjectDeck,
  uploadSubmissionPpt: (formData: FormData) =>
    apiFetch('/submissions/upload-ppt', { method: 'POST', body: formData }),
  submitHackathonProject: (body: any) =>
    apiFetch('/submissions', { method: 'POST', body: JSON.stringify(body) }),
  getMySubmissionForEvent: (eventId: string, roundId?: string) =>
    apiFetch(`/submissions/my/${eventId}${roundId ? `?roundId=${encodeURIComponent(roundId)}` : ''}`),
  getMySubmissions: () => apiFetch('/submissions/my'),
  getEventSubmissions: (eventId: string) => apiFetch(`/submissions/event/${eventId}`),
  rejudgeSubmission: (id: string) => apiFetch(`/submissions/${id}/rejudge`, { method: 'POST' }),
  humanReviewSubmission: (id: string, body: { status: 'approved' | 'rejected'; note: string; versionId?: string; score?: number; disagreementReason?: string; trackVerified?: boolean }) =>
    apiFetch(`/submissions/${id}/human-review`, { method: 'POST', body: JSON.stringify(body) }),
  publishHackathonResults: (eventId: string) =>
    apiFetch(`/submissions/event/${eventId}/publish-results`, { method: 'POST' }),
};
