const BASE_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = 'langkah-hijau.token';

function readToken(store: 'localStorage' | 'sessionStorage'): string | null {
  try {
    return window[store].getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  return readToken('localStorage') ?? readToken('sessionStorage');
}

export function setToken(token: string, remember: boolean): void {
  clearToken();
  try {
    (remember ? window.localStorage : window.sessionStorage).setItem(TOKEN_KEY, token);
  } catch {
    // Storage tidak tersedia; sesi hanya bertahan selama halaman hidup.
  }
}

export function clearToken(): void {
  for (const store of ['localStorage', 'sessionStorage'] as const) {
    try {
      window[store].removeItem(TOKEN_KEY);
    } catch {
      // Tidak ada yang perlu dibersihkan.
    }
  }
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!BASE_URL) throw new Error('VITE_API_URL belum diisi.');

  const token = getToken();
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  const body = (await response.json().catch(() => null)) as { message?: string } | null;

  if (!response.ok) {
    if (response.status === 401) {
      clearToken();
      window.dispatchEvent(new Event('langkah-hijau:unauthorized'));
    }
    throw new ApiError(body?.message ?? `Permintaan gagal (HTTP ${response.status}).`, response.status);
  }

  return body as T;
}
