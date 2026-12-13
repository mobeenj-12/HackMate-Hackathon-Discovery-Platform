import {
  Hackathon,
  HackathonListResponse,
  Team,
  StudentProfile,
  Notification,
  JoinRequest
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

let authTokenGetter: (() => string | null) = () => null;

export const setAuthTokenGetter = (fn: () => string | null) => {
  authTokenGetter = fn;
};

function formatErrorDetail(detail: unknown): string | null {
  if (typeof detail === 'string') {
    return detail;
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === 'string') {
          return item;
        }
        if (
          item &&
          typeof item === 'object' &&
          'msg' in item &&
          typeof item.msg === 'string'
        ) {
          return item.msg.replace(/^Value error,\s*/i, '');
        }
        return null;
      })
      .filter((message): message is string => Boolean(message));

    if (messages.length > 0) {
      return messages.join(' ');
    }
  }

  return null;
}

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(status: number, detail: unknown) {
    super(formatErrorDetail(detail) ?? `Request failed (${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = authTokenGetter();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorDetail: unknown = `Request failed (${response.status})`;
    try {
      const errorJson = await response.json();
      if (errorJson.detail) {
        errorDetail = errorJson.detail;
      }
    } catch (_) {
      // fallback
    }
    throw new ApiError(response.status, errorDetail);
  }

  return response.json() as Promise<T>;
}

export const api = {
  // Auth & Student Profile
  getMe: () => request<StudentProfile | null>('/auth/me'),
  createProfile: (profile: Partial<StudentProfile> & { id: string; email: string }) =>
    request<StudentProfile>('/users', { method: 'POST', body: JSON.stringify(profile) }),
  updateProfile: (profile: Partial<StudentProfile>) =>
    request<StudentProfile>('/users/me', { method: 'PUT', body: JSON.stringify(profile) }),
  getPublicProfile: (userId: string) => request<StudentProfile>(`/users/${userId}`),

  // Hackathons
  getHackathons: (params: Record<string, any> = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') {
        query.append(k, String(v));
      }
    });
    const qs = query.toString();
    return request<HackathonListResponse>(`/hackathons${qs ? `?${qs}` : ''}`);
  },
  syncHackathons: () => request<{ status: string; synced_count: number }>('/hackathons/sync', { method: 'POST' }),
  getFeaturedHackathons: () => request<Hackathon[]>('/hackathons/featured'),
  getClosingSoonHackathons: () => request<Hackathon[]>('/hackathons/closing-soon'),
  getHackathonById: (id: string) => request<Hackathon>(`/hackathons/${id}`),
  submitHackathon: (data: any) =>
    request<Hackathon>('/hackathons', { method: 'POST', body: JSON.stringify(data) }),
  deleteHackathon: (id: string) =>
    request<{ status: string; message: string }>(`/hackathons/${id}`, { method: 'DELETE' }),
  reportHackathon: (id: string, data: { reason: string; details?: string }) =>
    request<{ status: string; message: string }>(`/hackathons/${id}/report`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Teams
  getTeams: (params: Record<string, any> = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        query.append(k, String(v));
      }
    });
    const qs = query.toString();
    return request<{ items: Team[]; total: number; page: number; total_pages: number }>(`/teams${qs ? `?${qs}` : ''}`);
  },
  getTeamById: (id: string) => request<Team>(`/teams/${id}`),
  createTeam: (data: { name: string; hackathon_id: string; max_team_size: number; description?: string; required_skills: string[] }) =>
    request<Team>('/teams', { method: 'POST', body: JSON.stringify(data) }),
  updateTeam: (id: string, data: Partial<Team>) =>
    request<Team>(`/teams/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  closeTeamRecruitment: (id: string) =>
    request<Team>(`/teams/${id}/close`, { method: 'POST' }),
  openTeamRecruitment: (id: string) =>
    request<Team>(`/teams/${id}/open`, { method: 'POST' }),
  transferLeadership: (id: string, newLeaderId: string) =>
    request<Team>(`/teams/${id}/transfer-leadership`, {
      method: 'POST',
      body: JSON.stringify({ new_leader_id: newLeaderId }),
    }),
  leaveTeam: (id: string) => request<{ status: string; message: string }>(`/teams/${id}/leave`, { method: 'POST' }),
  getMyTeamsAndRequests: () =>
    request<{
      teams: Team[];
      sent_requests: any[];
      received_requests: any[];
    }>('/teams/my/all'),

  // Join Requests
  sendJoinRequest: (teamId: string, message?: string) =>
    request<{ status: string; message: string; request_id: string }>(`/teams/${teamId}/join-requests`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  reviewJoinRequest: (requestId: string, status: 'ACCEPTED' | 'REJECTED') =>
    request<{ status: string; message: string }>(`/teams/join-requests/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  cancelJoinRequest: (requestId: string) =>
    request<{ status: string; message: string }>(`/teams/join-requests/${requestId}`, { method: 'DELETE' }),

  // Saved Hackathons
  getSavedHackathons: () => request<Hackathon[]>('/saved'),
  saveHackathon: (hackathonId: string) =>
    request<{ status: string; message: string }>(`/saved/${hackathonId}`, { method: 'POST' }),
  removeSavedHackathon: (hackathonId: string) =>
    request<{ status: string; message: string }>(`/saved/${hackathonId}`, { method: 'DELETE' }),

  // Notifications
  getNotifications: () => request<Notification[]>('/notifications'),
  getUnreadNotificationCount: () => request<{ unread_count: number }>('/notifications/unread-count'),
  markNotificationRead: (id: string) =>
    request<{ status: string; message: string }>(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    request<{ status: string; message: string }>('/notifications/mark-all-read', { method: 'POST' }),

  // Recommendations
  getRecommendations: () =>
    request<{ title: string; description: string; items: { hackathon: Hackathon; match_score: number; reasons: string[]; status: string }[] }>(
      '/recommendations'
    ),
};
