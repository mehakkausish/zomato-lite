import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let loaded = false;

/**
 * Minimal .env loader for local development, scripts and tests.
 * Values already present in process.env (e.g. Vercel) always win.
 */
export function ensureEnv() {
  if (loaded) return;
  loaded = true;

  const filePath = path.join(rootDir, '.env');
  if (!fs.existsSync(filePath)) return;

  const source = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of source.split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('export ')) line = line.slice(7).trim();

    const eq = line.indexOf('=');
    if (eq <= 0) continue;

    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) process.env[key] = value;
  }
}

ensureEnv();

export function getEnv(name, fallback = '') {
  ensureEnv();
  const value = process.env[name];
  return value === undefined || value === null ? fallback : String(value);
}
