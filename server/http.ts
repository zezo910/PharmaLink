import type { NextFunction, Request, Response } from 'express';

/** An error with an HTTP status. Throw it from any route and the API answers with JSON. */
export class HttpError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Answers unknown /api routes with JSON instead of the React page. */
export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: `No API route for ${req.method} ${req.originalUrl}` });
}

/** Last middleware of the API: turns every thrown error into a JSON response. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  if (isInvalidJsonError(err)) {
    res.status(400).json({ error: 'The request body is not valid JSON.' });
    return;
  }
  console.error('[api] Unexpected error:', err);
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
}

function isInvalidJsonError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    (err as { type?: unknown }).type === 'entity.parse.failed'
  );
}

// ---------------------------------------------------------------------------
// Small input validators. They throw HttpError(400) with a message the UI can
// show directly to the user.
// ---------------------------------------------------------------------------

export function readBody(req: Request): Record<string, unknown> {
  const body: unknown = req.body;
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return {};
  }
  return body as Record<string, unknown>;
}

interface StringRules {
  label?: string;
  min?: number;
  max?: number;
  trim?: boolean;
}

export function readString(
  body: Record<string, unknown>,
  field: string,
  rules: StringRules = {}
): string {
  const label = rules.label ?? field;
  const raw = body[field];
  if (typeof raw !== 'string') {
    throw new HttpError(400, `${label} is required.`);
  }
  const value = rules.trim === false ? raw : raw.trim();
  if (value.length < (rules.min ?? 1)) {
    throw new HttpError(
      400,
      rules.min && rules.min > 1
        ? `${label} must be at least ${rules.min} characters.`
        : `${label} is required.`
    );
  }
  if (rules.max !== undefined && value.length > rules.max) {
    throw new HttpError(400, `${label} must be at most ${rules.max} characters.`);
  }
  return value;
}

export function readOptionalString(
  body: Record<string, unknown>,
  field: string,
  rules: StringRules = {}
): string | null {
  const raw = body[field];
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return null;
  }
  return readString(body, field, rules);
}

export function readInteger(
  value: unknown,
  label: string,
  range: { min?: number; max?: number } = {}
): number {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof number !== 'number' || !Number.isInteger(number)) {
    throw new HttpError(400, `${label} must be a whole number.`);
  }
  if (range.min !== undefined && number < range.min) {
    throw new HttpError(400, `${label} must be at least ${range.min}.`);
  }
  if (range.max !== undefined && number > range.max) {
    throw new HttpError(400, `${label} must be at most ${range.max}.`);
  }
  return number;
}

/** Reads a numeric id from the URL, e.g. /medicines/:id. */
export function readId(value: unknown, label = 'id'): number {
  return readInteger(value, label, { min: 1 });
}
