import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface CognitoConfig {
  region: string;
  userPoolId: string;
  clientId: string;
  /** https://cognito-idp.<region>.amazonaws.com/<userPoolId> */
  issuer: string;
  /** Managed login base URL, e.g. https://<prefix>.auth.<region>.amazoncognito.com */
  domain: string;
}

export interface DbConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  /** `false` disables TLS (local only); otherwise the CA bundle used to verify RDS. */
  ssl: false | { caPath?: string; rejectUnauthorized: true };
}

export interface AppConfig {
  port: number;
  host: string;
  nodeEnv: string;
  publicBaseUrl: string;
  cognito: CognitoConfig | null;
  db: DbConfig | null;
  /** Directory with the built web app; served as static files with an SPA fallback. */
  publicDir: string | null;
}

function optional(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function loadCognito(region: string): CognitoConfig | null {
  const userPoolId = optional('COGNITO_USER_POOL_ID');
  const clientId = optional('COGNITO_CLIENT_ID');
  const domain = optional('COGNITO_DOMAIN');
  if (!userPoolId || !clientId || !domain) return null;
  return {
    region,
    userPoolId,
    clientId,
    issuer: optional('COGNITO_ISSUER') ?? `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`,
    domain: domain.replace(/\/+$/, ''),
  };
}

function loadDb(): DbConfig | null {
  const host = optional('DB_HOST');
  // Until task-02 creates `app_user`, the smoke check connects with the RDS master user.
  const user = optional('DB_ADMIN_USERNAME');
  const password = optional('DB_ADMIN_PASSWORD');
  if (!host || !user || !password) return null;

  let ssl: DbConfig['ssl'] = { rejectUnauthorized: true };
  if (optional('DB_SSL') === 'disable') {
    ssl = false;
  } else {
    const caPath = optional('DB_SSL_CA_PATH');
    if (caPath) ssl = { caPath, rejectUnauthorized: true };
  }

  return {
    host,
    port: Number(optional('DB_PORT') ?? 5432),
    database: optional('DB_NAME') ?? 'postgres',
    user,
    password,
    ssl,
  };
}

function findPublicDir(): string | null {
  const configured = optional('PUBLIC_DIR');
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidate = configured ?? path.resolve(here, 'public');
  return existsSync(path.join(candidate, 'index.html')) ? candidate : null;
}

export function loadConfig(): AppConfig {
  const region = optional('AWS_REGION') ?? 'eu-central-1';
  return {
    port: Number(optional('PORT') ?? 8080),
    host: optional('HOST') ?? '0.0.0.0',
    nodeEnv: optional('NODE_ENV') ?? 'development',
    publicBaseUrl: (optional('PUBLIC_BASE_URL') ?? 'http://localhost:5173').replace(/\/+$/, ''),
    cognito: loadCognito(region),
    db: loadDb(),
    publicDir: findPublicDir(),
  };
}
