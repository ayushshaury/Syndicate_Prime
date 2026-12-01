const AUTH_TOKEN_KEY = 'sp_session_token';

function getStoredToken(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors in restricted browsing modes
  }
}

export function getApiBase(): string {
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (!parsed.pathname || parsed.pathname === '/') {
        return `${parsed.origin}/api`;
      }
    } catch {
      // Relative path like /api
    }
    return raw;
  }

  if (
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return '/api';
  }

  return 'http://localhost:5000/api';
}

export const API_BASE = getApiBase();

/**
 * Fires a lightweight health check to wake sleeping cloud backends (e.g. Render free tier).
 */
export function wakeBackend(): void {
  const base = getApiBase();
  fetch(`${base}/health`, {
    method: 'GET',
    mode: 'cors',
    cache: 'no-store',
  }).catch(() => {});
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const base = getApiBase();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${base}${normalizedPath}`;
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers: Record<string, string> = isFormData
    ? { ...((options.headers as Record<string, string>) || {}) }
    : {
        'Content-Type': 'application/json',
        ...((options.headers as Record<string, string>) || {}),
      };

  const token = getStoredToken();
  if (token && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const executeFetch = () =>
    fetch(url, {
      ...options,
      credentials: 'include',
      headers,
      cache: 'no-store',
    });

  let res: Response;
  try {
    res = await executeFetch();
  } catch (err) {
    // Retry once briefly if backend just woke from cold sleep
    await new Promise((r) => setTimeout(r, 1200));
    try {
      res = await executeFetch();
    } catch (retryErr) {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      if (
        typeof window !== 'undefined' &&
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1' &&
        base.includes('localhost')
      ) {
        throw new Error(
          `Cannot reach API at ${base}. Set NEXT_PUBLIC_API_BASE_URL in your frontend deployment settings and redeploy.`
        );
      }
      const rawErr = retryErr instanceof Error ? retryErr : err;
      const detail = rawErr instanceof Error ? rawErr.message : 'Network error';
      throw new Error(
        `Cannot reach backend API (${url}): ${detail}. Confirm the backend is live and allows ${origin || 'this origin'} in CORS_ORIGINS.`
      );
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && normalizedPath === '/auth/me') {
      setStoredToken(null);
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  if (
    (normalizedPath === '/admin/auth/login' ||
      normalizedPath === '/auth/login' ||
      normalizedPath === '/auth/signup') &&
    typeof data?.token === 'string'
  ) {
    setStoredToken(data.token);
  } else if (normalizedPath === '/auth/logout') {
    setStoredToken(null);
  }

  return data as T;
}
