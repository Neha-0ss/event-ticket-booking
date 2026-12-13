let authToken = null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  authToken = token;
}

// Called when the server rejects our token (for example it expired), so the app can log out.
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// Empty in local development (the Vite proxy forwards /api). In production, set VITE_API_URL
// to the backend address, for example https://tickethub-api.onrender.com
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

// Starts the backend early. A free host may be asleep, and waking it takes about a minute.
export function wakeServer() {
  fetch(`${API_BASE}/api/health`).catch(() => {});
}

async function request(method, path, body) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  let response;
  try {
       response = await fetch(`${API_BASE}/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Please check your connection.', 0);
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && authToken && unauthorizedHandler) unauthorizedHandler();
    throw new ApiError(data.message || 'Something went wrong. Please try again.', response.status);
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body = {}) => request('POST', path, body),
  put: (path, body = {}) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
};