import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { createDatabase } from './db.js';
import { createIdentityAdapter } from './identity/index.js';

const config = loadConfig();
const db = createDatabase(config.db);
const identity = createIdentityAdapter(config.cognito);
const app = await buildApp({ config, db, identity });

if (!config.cognito) app.log.warn('Cognito is not configured: /api/me will return 503');
if (!config.db) app.log.warn('Database is not configured: /api/health will report db "error"');
if (!config.publicDir) app.log.warn('No web build found: serving the placeholder page');

await identity?.warmUp();

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  app.log.info({ signal }, 'shutting down');
  await app.close();
  await db.close();
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

await app.listen({ port: config.port, host: config.host });
