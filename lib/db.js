import { neon } from '@neondatabase/serverless';
import { getEnv } from './env.js';

let client = null;
let clientUrl = '';

/** Returns a lazily created Neon HTTP client for the configured database. */
export function getSql() {
  const url = getEnv('DATABASE_URL');
  if (!url) {
    const error = new Error('DATABASE_URL is not configured');
    error.code = 'DB_NOT_CONFIGURED';
    throw error;
  }
  if (!client || clientUrl !== url) {
    client = neon(url);
    clientUrl = url;
  }
  return client;
}

/** Run a parameterised SQL query ($1, $2, ...). */
export function query(text, params = []) {
  return getSql().query(text, params);
}

/** Run several parameterised queries in one non-interactive transaction. */
export function transaction(build) {
  return getSql().transaction((txn) => build((text, params = []) => txn.query(text, params)));
}
