import { Router } from 'express';
import { isGovernorate } from '../../shared/governorates';
import { nowIso, queryOne, run } from '../db';
import { HttpError, readBody, readOptionalString, readString } from '../http';
import { currentUser, requireAuth } from './middleware';
import { hashPassword, verifyPassword } from './passwords';
import { createSession, deleteSession, getPublicUser } from './sessions';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Register, log in, log out and "who am I" (FR-AUTH-01, FR-AUTH-03, UC-04). */
export function authRouter() {
  const router = Router();

  router.post('/auth/register', (req, res) => {
    const body = readBody(req);
    const fullName = readString(body, 'fullName', { label: 'Full name', min: 2, max: 80 });
    const email = readString(body, 'email', { label: 'Email', max: 120 }).toLowerCase();
    const password = readString(body, 'password', { label: 'Password', min: 8, max: 128, trim: false });
    const phone = readOptionalString(body, 'phone', { label: 'Phone', max: 20 });
    const governorate = readString(body, 'governorate', { label: 'Governorate', max: 40 });

    if (!EMAIL_PATTERN.test(email)) {
      throw new HttpError(400, 'Enter a valid email address.');
    }
    if (!isGovernorate(governorate)) {
      throw new HttpError(400, 'Choose your governorate from the list.');
    }
    if (queryOne('SELECT id FROM users WHERE email = ?', email)) {
      throw new HttpError(409, 'An account with this email already exists. Sign in instead.');
    }

    // Public registration creates customers only. Pharmacist accounts are
    // linked to a verified pharmacy, so they are created by the team (seeded).
    const { lastInsertRowid: userId } = run(
      `INSERT INTO users (full_name, email, phone, governorate, password_hash, role, pharmacy_id, created_at)
       VALUES (?, ?, ?, ?, ?, 'CUSTOMER', NULL, ?)`,
      fullName,
      email,
      phone,
      governorate,
      hashPassword(password),
      nowIso()
    );

    const token = createSession(userId);
    res.status(201).json({ token, user: getPublicUser(userId) });
  });

  router.post('/auth/login', (req, res) => {
    const body = readBody(req);
    const email = readString(body, 'email', { label: 'Email', max: 120 }).toLowerCase();
    const password = readString(body, 'password', { label: 'Password', max: 128, trim: false });

    const user = queryOne<{ id: number; password_hash: string }>(
      'SELECT id, password_hash FROM users WHERE email = ?',
      email
    );
    // Same message for "no such email" and "wrong password", so emails cannot be guessed.
    if (!user || !verifyPassword(password, user.password_hash)) {
      throw new HttpError(401, 'Email or password is incorrect.', 'BAD_CREDENTIALS');
    }

    const token = createSession(user.id);
    res.json({ token, user: getPublicUser(user.id) });
  });

  router.post('/auth/logout', requireAuth, (_req, res) => {
    deleteSession(String(res.locals.token));
    res.status(204).end();
  });

  router.get('/auth/me', requireAuth, (_req, res) => {
    res.json({ user: getPublicUser(currentUser(res).id) });
  });

  return router;
}
