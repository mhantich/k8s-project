// Small fetch wrapper that talks to the backend.
//
// - The access token lives in memory only (not localStorage), so scripts can't steal it.
// - The refresh token is an HTTP-only cookie, handled by the browser.
// - On a 401 the client refreshes once and retries the request.

const API_URL = import.meta.env.VITE_API_URL || "/api";

let accessToken = null;
let onAuthFailure = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

// AuthContext registers a callback to log the user out when refresh fails.
export const setAuthFailureHandler = (fn) => {
  onAuthFailure = fn;
};

export class ApiError extends Error {
  constructor(message, status, errors = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors; // [{ field, message }]
  }
}

const parseJson = (res) => res.json().catch(() => null);

// Single-flight: refresh tokens are rotated (one-time use), so two parallel
// refresh calls would make the server think a token was stolen.
// Sharing one in-flight promise prevents that (including React StrictMode's double effects).
let refreshPromise = null;

export const refreshSession = () => {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then(async (res) => {
        const body = await parseJson(res);
        if (!res.ok) {
          throw new ApiError(body?.message || "Session expired", res.status);
        }
        accessToken = body.data.accessToken;
        return body.data; // { user, accessToken }
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

async function request(path, { method = "GET", body, auth = true, retry = true } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    credentials: "include",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && auth && retry) {
    try {
      await refreshSession();
    } catch {
      accessToken = null;
      onAuthFailure?.();
      throw new ApiError("Your session has expired. Please log in again.", 401);
    }
    return request(path, { method, body, auth, retry: false });
  }

  const data = await parseJson(res);
  if (!res.ok) {
    throw new ApiError(data?.message || "Something went wrong", res.status, data?.errors);
  }
  return data;
}

export const api = {
  // auth
  register: (payload) => request("/auth/register", { method: "POST", body: payload, auth: false }),
  login: (payload) => request("/auth/login", { method: "POST", body: payload, auth: false }),
  logout: () => request("/auth/logout", { method: "POST", auth: false }),

  // todos
  getTodos: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") query.set(key, value);
    });
    const qs = query.toString();
    return request(`/todos${qs ? `?${qs}` : ""}`);
  },
  createTodo: (payload) => request("/todos", { method: "POST", body: payload }),
  updateTodo: (id, payload) => request(`/todos/${id}`, { method: "PATCH", body: payload }),
  deleteTodo: (id) => request(`/todos/${id}`, { method: "DELETE" }),
};
