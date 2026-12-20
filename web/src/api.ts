const ACCESS = 'folio.access';
const REFRESH = 'folio.refresh';

export function getAccessToken() {
  return localStorage.getItem(ACCESS);
}

export function setSession(accessToken: string, refreshToken: string) {
  localStorage.setItem(ACCESS, accessToken);
  localStorage.setItem(REFRESH, refreshToken);
}

export function clearSession() {
  localStorage.removeItem(ACCESS);
  localStorage.removeItem(REFRESH);
}

async function parse(res: Response) {
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message =
      data?.message instanceof Array
        ? data.message.join(', ')
        : data?.message || res.statusText;
    throw new Error(message);
  }
  return data;
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
  auth = false,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (auth) {
    const token = getAccessToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(path, { ...options, headers });
  if (res.status === 401 && auth) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      headers.set('Authorization', `Bearer ${getAccessToken()}`);
      return parse(await fetch(path, { ...options, headers }));
    }
    clearSession();
  }
  return parse(res);
}

async function tryRefresh() {
  const refreshToken = localStorage.getItem(REFRESH);
  if (!refreshToken) return false;
  try {
    const data = await api<{ accessToken: string; refreshToken: string }>(
      '/v1/auth/refresh',
      { method: 'POST', body: JSON.stringify({ refreshToken }) },
    );
    setSession(data.accessToken, data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

export function titleOf(data: Record<string, unknown>, slug?: string) {
  return String(data.title ?? data.name ?? data.siteName ?? slug ?? 'Untitled');
}
