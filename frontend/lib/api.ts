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

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const base = getApiBase();
  const url = `${base}${path.startsWith('/') ? path : `/${path}`}`;
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers: Record<string, string> = isFormData
    ? { ...((options.headers as Record<string, string>) || {}) }
    : {
        'Content-Type': 'application/json',
        ...((options.headers as Record<string, string>) || {}),
      };

  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      credentials: 'include',
      headers,
      cache: 'no-store',
    });
  } catch (err) {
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
    const detail = err instanceof Error ? err.message : 'Network error';
    throw new Error(
      `Cannot reach backend API (${url}): ${detail}. Confirm the backend is live and allows ${origin || 'this origin'} in CORS_ORIGINS.`
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
