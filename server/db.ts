import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { SCHEMA_SQL } from './schema';

/** Values we pass to SQL placeholders (`?`). */
export type SqlValue = string | number | null;

export const DEFAULT_DATABASE_FILE = path.join('data', 'pharmalink.db');

let database: DatabaseSync | null = null;

/**
 * node:sqlite is built into Node.js 22.13+, so the project needs no database
 * server and no native npm package. We load it with require() so that an older
 * Node version gets a clear message instead of a cryptic import error.
 */
function loadSqlite(): typeof import('node:sqlite') {
  try {
    const require = createRequire(import.meta.url);
    return require('node:sqlite') as typeof import('node:sqlite');
  } catch {
    throw new Error(
      `PharmaLink needs Node.js 22.13 or newer (you have ${process.version}). ` +
        'Install the LTS version from https://nodejs.org and run `npm run dev` again.'
    );
  }
}

/** Opens (or creates) the database file and makes sure every table exists. */
export function initDatabase(file = process.env.DATABASE_FILE || DEFAULT_DATABASE_FILE) {
  if (database) return database;

  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  }

  const { DatabaseSync } = loadSqlite();
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA_SQL);
  database = db;
  return db;
}

export function getDb(): DatabaseSync {
  if (!database) {
    throw new Error('Database is not open. Call initDatabase() first.');
  }
  return database;
}

export function queryAll<T>(sql: string, ...params: SqlValue[]): T[] {
  return getDb().prepare(sql).all(...params) as unknown as T[];
}

export function queryOne<T>(sql: string, ...params: SqlValue[]): T | undefined {
  return getDb().prepare(sql).get(...params) as unknown as T | undefined;
}

export function run(sql: string, ...params: SqlValue[]) {
  const result = getDb().prepare(sql).run(...params);
  return { changes: Number(result.changes), lastInsertRowid: Number(result.lastInsertRowid) };
}

/** Runs several statements as one unit: either all of them are saved, or none. */
export function transaction<T>(work: () => T): T {
  const db = getDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}
