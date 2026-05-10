const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:3001/api" : "/api");
const TOKEN_KEY = "auth_token";

type QueryValue = string | number | boolean | null | undefined;
type QueryParams = Record<string, QueryValue>;

function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

function setStoredToken(token: string | null): void {
  if (!token) {
    localStorage.removeItem(TOKEN_KEY);
    return;
  }
  localStorage.setItem(TOKEN_KEY, token);
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  params?: QueryParams,
): Promise<T> {
  const token = getStoredToken();
  const url = new URL(`${API_BASE_URL}${path}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const headers = new Headers(options.headers || {});
  if (
    !headers.has("Content-Type") &&
    options.body &&
    !(options.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(url.toString(), { ...options, headers });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload?.success === false) {
    const message = payload?.error || `Request failed (${response.status})`;
    throw new Error(message);
  }

  return (payload?.data ?? payload) as T;
}

export const setAuthToken = (token: string | null) => {
  setStoredToken(token);
};

export const clearAuthToken = () => {
  setStoredToken(null);
};

export const getAuthToken = (): string | null => {
  return getStoredToken();
};

export const authApi = {
  register: (payload: Record<string, unknown>) =>
    request<{ message: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (email: string, password: string) =>
    request<{
      user: { id: string; email: string; role: string };
      token: string;
    }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: async () => {
    setStoredToken(null);
    return { success: true };
  },
  getCurrentUser: async () => {
    const user = await request<Record<string, unknown>>("/auth/me");
    return { user };
  },
};

export const profilesApi = {
  get: () => request<Record<string, unknown>>("/users/profile"),
  getById: (userId: string) =>
    request<Record<string, unknown>>(`/users/profile/${userId}`),
  getAll: () => request<Record<string, unknown>[]>("/vendors"),
  update: (updates: Record<string, unknown>) =>
    request<Record<string, unknown>>("/users/profile", {
      method: "PUT",
      body: JSON.stringify(updates),
    }),
  updateById: (userId: string, updates: Record<string, unknown>) =>
    request<Record<string, unknown>>(`/users/profile/${userId}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    }),
  delete: (userId: string) =>
    request<void>(`/vendors/${userId}`, {
      method: "DELETE",
    }),
  getRoles: () => request<string[]>("/users/roles"),
  checkPermission: (resource: string, action: string) =>
    request<boolean>("/users/check-permission", {
      method: "POST",
      body: JSON.stringify({ resource, action }),
    }),
};

export const vendorRequestsApi = {
  getAll: (status?: string) =>
    request<Record<string, unknown>[]>("/vendor-requests", {}, { status }),
  getById: (id: string) =>
    request<Record<string, unknown>>(`/vendor-requests/${id}`),
};

export const vendorsApi = {
  getAll: (status?: string) =>
    request<Record<string, unknown>[]>("/vendors", {}, { status }),
  getActive: () => request<Record<string, unknown>[]>("/vendors/active"),
  approve: (requestId: string) =>
    request<Record<string, unknown>>(`/vendors/${requestId}/approve`, {
      method: "POST",
    }),
  decline: (requestId: string, reason: string) =>
    request<Record<string, unknown>>(`/vendors/${requestId}/decline`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
};

export const paymentsApi = {
  getAll: (params?: QueryParams) =>
    request<Record<string, unknown>[]>("/payments", {}, params),
  getByVendor: (vendorId: string) =>
    request<Record<string, unknown>[]>(`/payments/vendor/${vendorId}`),
  create: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>("/payments", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: Record<string, unknown>) =>
    request<Record<string, unknown>>(`/payments/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  approve: (id: string) =>
    request<Record<string, unknown>>(`/payments/${id}/approve`, {
      method: "POST",
    }),
  delete: (id: string) =>
    request<void>(`/payments/${id}`, { method: "DELETE" }),
};

export const announcementsApi = {
  getAll: (limit?: number) =>
    request<Record<string, unknown>[]>("/announcements", {}, { limit }),
  create: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>("/announcements", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: Record<string, unknown>) =>
    request<Record<string, unknown>>(`/announcements/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  delete: (id: string) =>
    request<void>(`/announcements/${id}`, { method: "DELETE" }),
};

export const notificationsApi = {
  get: () => request<Record<string, unknown>[]>("/notifications"),
  markAsRead: (id: string) =>
    request<Record<string, unknown>>(`/notifications/${id}/read`, {
      method: "PUT",
    }),
  markAllAsRead: () =>
    request<Record<string, unknown>>("/notifications/read-all", {
      method: "PUT",
    }),
  delete: (id: string) =>
    request<void>(`/notifications/${id}`, { method: "DELETE" }),
};

export const stallsApi = {
  getAll: (status?: string) =>
    request<Record<string, unknown>[]>("/stalls", {}, { status }),
  getById: (id: string) => request<Record<string, unknown>>(`/stalls/${id}`),
  getByVendor: (vendorId: string) =>
    request<Record<string, unknown>[]>("/stalls", {}, { vendorId }),
  create: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>("/stalls", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: Record<string, unknown>) =>
    request<Record<string, unknown>>(`/stalls/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  delete: (id: string) => request<void>(`/stalls/${id}`, { method: "DELETE" }),
};

export const userValidIdsApi = {
  getAll: () => request<Record<string, unknown>[]>("/users/valid-ids"),
  getById: async (id: string) => {
    const all = await request<Record<string, unknown>[]>("/users/valid-ids");
    return all.find((x) => String(x.id) === id) || null;
  },
  upload: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>("/users/valid-id", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  delete: (id: string) =>
    request<void>(`/users/valid-id/${id}`, { method: "DELETE" }),
};

export const emailNotificationsApi = {
  send: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>("/email/send", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  runAutomation: (automationType: string) =>
    request<Record<string, unknown>>("/email/automation", {
      method: "POST",
      body: JSON.stringify({ automationType }),
    }),
};
