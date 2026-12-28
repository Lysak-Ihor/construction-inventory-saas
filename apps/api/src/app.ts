import path from 'node:path';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import type { AppConfig } from './config.js';
import type { Database } from './db.js';
import { requireIdentity, type IdentityAdapter } from './identity/index.js';

/** OAuth scopes the web app requests from the managed login. */
export const OAUTH_SCOPES = 'openid email profile aws.cognito.signin.user.admin';

export interface AppDependencies {
  config: AppConfig;
  db: Database;
  identity: IdentityAdapter | null;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Stand-in page used when the web build is not bundled (for example an API-only image). */
function placeholderPage(config: AppConfig): string {
  let signIn = '<p>Cognito is not configured.</p>';
  if (config.cognito) {
    const url = new URL(`${config.cognito.domain}/login`);
    url.searchParams.set('client_id', config.cognito.clientId);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', OAUTH_SCOPES);
    url.searchParams.set('redirect_uri', `${config.publicBaseUrl}/auth/callback`);
    signIn = `<p><a href="${escapeHtml(url.toString())}">Sign in</a></p>`;
  }
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Equipment Platform</title></head>
<body><h1>Equipment Platform</h1>${signIn}</body>
</html>`;
}

export async function buildApp({ config, db, identity }: AppDependencies): Promise<FastifyInstance> {
  const app = Fastify({
    // CloudFront → ALB → task: trust X-Forwarded-* from the proxies in front of us.
    trustProxy: true,
    logger: {
      level: config.nodeEnv === 'production' ? 'info' : 'debug',
      redact: ['req.headers.authorization', 'req.headers["x-origin-verify"]'],
    },
  });

  app.get('/api/health', async () => ({
    status: 'ok' as const,
    db: (await db.ping()) ? ('ok' as const) : ('error' as const),
  }));

  // Public settings the web app needs to start the sign-in flow. No secrets here.
  app.get('/api/config', async (_request, reply) => {
    if (!config.cognito) return reply.code(503).send({ error: 'identity_not_configured' });
    return {
      auth: {
        authority: config.cognito.issuer,
        clientId: config.cognito.clientId,
        domain: config.cognito.domain,
        scope: OAUTH_SCOPES,
      },
    };
  });

  app.get('/api/me', { preHandler: requireIdentity(identity) }, async (request) => ({
    sub: request.identity!.subject,
    email: request.identity!.email,
  }));

  if (config.publicDir) {
    await app.register(fastifyStatic, {
      root: config.publicDir,
      prefix: '/',
      index: 'index.html',
      setHeaders(reply, filePath) {
        // Vite emits content-hashed file names under assets/; everything else must revalidate.
        const immutable = filePath.includes(`${path.sep}assets${path.sep}`);
        reply.header('Cache-Control', immutable ? 'public, max-age=31536000, immutable' : 'no-cache');
      },
    });
  }

  app.setNotFoundHandler(async (request, reply) => {
    if (request.url.startsWith('/api/') || request.url === '/api') {
      return reply.code(404).send({ error: 'not_found' });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return reply.code(404).send({ error: 'not_found' });
    }
    reply.header('Cache-Control', 'no-cache');
    if (config.publicDir) {
      // SPA fallback: client-side routes are resolved by the web app.
      return reply.type('text/html').sendFile('index.html');
    }
    return reply.type('text/html').send(placeholderPage(config));
  });

  return app;
}
