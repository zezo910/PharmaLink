import { apiRequest, setToken } from '../../lib/api';
import type { AuthResponse, User } from '../../types';

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  governorate: string;
}

export async function login(email: string, password: string): Promise<User> {
  const data = await apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  setToken(data.token);
  return data.user;
}

export async function register(input: RegisterInput): Promise<User> {
  const data = await apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: input });
  setToken(data.token);
  return data.user;
}

export async function logout(): Promise<void> {
  try {
    await apiRequest<void>('/auth/logout', { method: 'POST' });
  } finally {
    setToken(null);
  }
}

export async function fetchCurrentUser(): Promise<User> {
  const data = await apiRequest<{ user: User }>('/auth/me');
  return data.user;
}
