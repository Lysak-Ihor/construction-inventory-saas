import { readFileSync } from 'node:fs';
import pg from 'pg';
import type { DbConfig } from './config.js';

export interface Database {
  /** Runs `SELECT 1`; resolves to false instead of throwing. */
  ping(): Promise<boolean>;
  close(): Promise<void>;
}

export function createDatabase(config: DbConfig | null): Database {
  if (!config) {
    return { ping: async () => false, close: async () => {} };
  }

  const pool = new pg.Pool({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    password: config.password,
    ssl: config.ssl === false
      ? false
      : {
          rejectUnauthorized: true,
          ...(config.ssl.caPath ? { ca: readFileSync(config.ssl.caPath, 'utf8') } : {}),
        },
    max: 5,
    connectionTimeoutMillis: 3_000,
    idleTimeoutMillis: 30_000,
    // Times are stored and compared in UTC (D10).
    options: '-c TimeZone=UTC',
  });

  // An idle client error must not crash the process.
  pool.on('error', () => {});

  return {
    async ping() {
      try {
        await pool.query('SELECT 1');
        return true;
      } catch {
        return false;
      }
    },
    close: () => pool.end(),
  };
}
