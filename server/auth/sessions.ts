import { randomBytes } from 'node:crypto';
import { nowIso, queryOne, run } from '../db';

/** Sessions expire after 24 hours (NFR-07). */
const SESSION_HOURS = 24;

export type Role = 'CUSTOMER' | 'PHARMACIST';

/** The signed-in user, as the server sees it. */
export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  pharmacyId: number | null;
}

interface UserRow {
  id: number;
  full_name: string;
  email: string;
  role: Role;
  pharmacy_id: number | null;
}

function toAuthUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    pharmacyId: row.pharmacy_id,
  };
}

/** Creates a random session token for the user. The browser sends it back in the Authorization header. */
export function createSession(userId: number): string {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000).toISOString();
  run(
    'INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
    token,
    userId,
    nowIso(),
    expiresAt
  );
  return token;
}

export function findUserByToken(token: string): AuthUser | null {
  const row = queryOne<UserRow & { expires_at: string }>(
    `SELECT u.id, u.full_name, u.email, u.role, u.pharmacy_id, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token = ?`,
    token
  );
  if (!row) return null;
  if (row.expires_at <= nowIso()) {
    deleteSession(token);
    return null;
  }
  return toAuthUser(row);
}

export function deleteSession(token: string) {
  run('DELETE FROM sessions WHERE token = ?', token);
}

/** What the API sends to the browser about a user: never the password hash. */
export function getPublicUser(userId: number) {
  const row = queryOne<UserRow & { pharmacy_name: string | null; pharmacy_area: string | null }>(
    `SELECT u.id, u.full_name, u.email, u.role, u.pharmacy_id,
            p.name AS pharmacy_name, p.area AS pharmacy_area
       FROM users u
       LEFT JOIN pharmacies p ON p.id = u.pharmacy_id
      WHERE u.id = ?`,
    userId
  );
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    pharmacy:
      row.pharmacy_id !== null && row.pharmacy_name !== null
        ? { id: row.pharmacy_id, name: row.pharmacy_name, area: row.pharmacy_area ?? '' }
        : null,
  };
}
