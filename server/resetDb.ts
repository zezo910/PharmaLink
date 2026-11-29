import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_DATABASE_FILE } from './db';

/** Deletes the SQLite file. The next `npm run dev` recreates it with fresh demo data. */
const file = path.resolve(process.env.DATABASE_FILE || DEFAULT_DATABASE_FILE);

for (const suffix of ['', '-wal', '-shm', '-journal']) {
  const target = `${file}${suffix}`;
  if (fs.existsSync(target)) {
    fs.rmSync(target);
    console.log(`Deleted ${path.relative(process.cwd(), target)}`);
  }
}
console.log('Database reset. Run `npm run dev` to recreate it with the demo data.');
