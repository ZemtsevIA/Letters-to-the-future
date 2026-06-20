const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "/api";

// ── Helpers ──────────────────────────────────────────────────────────────────

function getToken(): string | null {
  return localStorage.getItem("auth_token");
}

function saveToken(token: string): void {
  localStorage.setItem("auth_token", token);
}

function removeToken(): void {
  localStorage.removeItem("auth_token");
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  auth = true,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      message = body.message ?? body.error ?? message;
    } catch {
      // ignore parse errors
    }
    throw new Error(message);
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Letter {
  id: string;
  title: string;
  deliverAt: string;
  createdAt: string;
  isDelivered: boolean;
}

export interface LetterDetail extends Letter {
  body: string;
}

export interface CreateLetterPayload {
  title: string;
  body: string;
  deliverAt: string; // ISO date string: "YYYY-MM-DD"
}

// ── Auth ──────────────────────────────────────────────────────────────────────

/**
 * POST /api/auth/register
 * Body: { email, password }
 * Response: { token, user }
 */
export async function register(email: string, password: string): Promise<AuthResponse> {
  const data = await request<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  }, false);
  saveToken(data.token);
  return data;
}

/**
 * POST /api/auth/login
 * Body: { email, password }
 * Response: { token, user }
 */
export async function login(email: string, password: string): Promise<AuthResponse> {
  const data = await request<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  }, false);
  saveToken(data.token);
  return data;
}

/**
 * POST /api/auth/logout
 * Headers: Authorization: Bearer <token>
 * Response: 204 No Content
 */
export async function logout(): Promise<void> {
  try {
    await request<void>("/auth/logout", { method: "POST" });
  } finally {
    removeToken();
  }
}

/**
 * POST /api/auth/forgot-password
 * Body: { email }
 * Response: 204 No Content (always, to prevent email enumeration)
 */
export async function forgotPassword(email: string): Promise<void> {
  await request<void>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  }, false);
}

// ── User ──────────────────────────────────────────────────────────────────────

/**
 * GET /api/user/me
 * Headers: Authorization: Bearer <token>
 * Response: { id, email, createdAt }
 */
export async function getMe(): Promise<User> {
  return request<User>("/user/me");
}

// ── Letters ───────────────────────────────────────────────────────────────────

/**
 * POST /api/letters
 * Headers: Authorization: Bearer <token>
 * Body: { title, body, deliverAt }
 * Response: { id, title, deliverAt, createdAt, isDelivered: false }
 */
export async function createLetter(payload: CreateLetterPayload): Promise<Letter> {
  return request<Letter>("/letters", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/**
 * GET /api/letters
 * Headers: Authorization: Bearer <token>
 * Response: Letter[]  (body field excluded — list view only)
 */
export async function getLetters(): Promise<Letter[]> {
  return request<Letter[]>("/letters");
}

/**
 * GET /api/letters/read/:token
 * No auth required — public link sent via email.
 * Token is single-use or time-limited (decided by backend).
 * Returns letter with full body only if:
 *   - token is valid
 *   - delivery date has passed
 * Response: LetterDetail  OR  404/403 if not yet deliverable / invalid token
 */
export async function readLetterByToken(token: string): Promise<LetterDetail> {
  return request<LetterDetail>(`/letters/read/${encodeURIComponent(token)}`, {}, false);
}

// ── Token helpers (for App bootstrap) ────────────────────────────────────────

export { getToken, saveToken, removeToken };
