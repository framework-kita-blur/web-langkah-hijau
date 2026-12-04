/**
 * SERVICE autentikasi.
 * Login lewat Express, lalu token disimpan untuk request API berikutnya.
 * Hanya role "Web" yang boleh masuk portal manajemen (UC-004).
 */
import type { User } from '@/data/mock';
import { api, clearToken, getToken, setToken } from '@/lib/api';

type ApiUser = {
  user_id: string;
  name: string;
  email: string;
  role: 'Web' | 'Mobile';
};

type LoginResponse = {
  token: string;
  user: ApiUser;
};

type MeResponse = {
  data: ApiUser;
};

function toUser(user: ApiUser): User {
  return {
    id: user.user_id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function signIn(email: string, password: string, remember = false): Promise<User> {
  clearToken();
  const result = await api<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  if (result.user.role !== 'Web') {
    throw new Error('Akun ini tidak punya akses ke portal manajemen.');
  }

  setToken(result.token, remember);
  return toUser(result.user);
}

export async function signOut(): Promise<void> {
  clearToken();
}

/** Dipakai untuk memulihkan sesi saat halaman dimuat ulang. */
export async function getCurrentUser(): Promise<User | null> {
  if (!getToken()) return null;

  try {
    const result = await api<MeResponse>('/api/auth/me');
    if (result.data.role !== 'Web') {
      clearToken();
      return null;
    }
    return toUser(result.data);
  } catch {
    clearToken();
    return null;
  }
}
