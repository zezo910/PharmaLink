import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../http';
import { findUserByToken, type AuthUser, type Role } from './sessions';

export function readToken(req: Request): string | null {
  const header = req.header('authorization') ?? '';
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match ? match[1] : null;
}

/** Lets the request continue only with a valid session (FR-AUTH-03). */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = readToken(req);
  const user = token ? findUserByToken(token) : null;
  if (!user || !token) {
    next(new HttpError(401, 'Please sign in to continue.', 'UNAUTHENTICATED'));
    return;
  }
  res.locals.user = user;
  res.locals.token = token;
  next();
}

/** Role check on the server for every protected route (FR-AUTH-04). Use after requireAuth. */
export function requireRole(role: Role) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.user as AuthUser | undefined;
    if (!user || user.role !== role) {
      next(new HttpError(403, 'Your account is not allowed to do this.', 'FORBIDDEN'));
      return;
    }
    next();
  };
}

/** The user that requireAuth attached to this request. */
export function currentUser(res: Response): AuthUser {
  const user = res.locals.user as AuthUser | undefined;
  if (!user) throw new HttpError(401, 'Please sign in to continue.', 'UNAUTHENTICATED');
  return user;
}

/** The pharmacy of the signed-in pharmacist. */
export function currentPharmacyId(res: Response): number {
  const user = currentUser(res);
  if (user.role !== 'PHARMACIST' || user.pharmacyId === null) {
    throw new HttpError(403, 'This account is not linked to a pharmacy.', 'FORBIDDEN');
  }
  return user.pharmacyId;
}
