import type { FastifyReply, FastifyRequest, preHandlerAsyncHookHandler } from 'fastify';
import type { CognitoConfig } from '../config.js';
import { createCognitoIdentityAdapter } from './cognito.js';
import { IdentityError, type IdentityAdapter, type VerifiedIdentity } from './types.js';

export type { IdentityAdapter, VerifiedIdentity } from './types.js';

declare module 'fastify' {
  interface FastifyRequest {
    /** Set by the `requireIdentity` pre-handler. */
    identity?: VerifiedIdentity;
  }
}

export function createIdentityAdapter(config: CognitoConfig | null): IdentityAdapter | null {
  return config ? createCognitoIdentityAdapter(config) : null;
}

function bearerToken(request: FastifyRequest): string | null {
  const header = request.headers.authorization;
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
}

/** Route pre-handler that rejects the request unless it carries a valid access token. */
export function requireIdentity(adapter: IdentityAdapter | null): preHandlerAsyncHookHandler {
  return async function (request: FastifyRequest, reply: FastifyReply) {
    if (!adapter) {
      return reply.code(503).send({ error: 'identity_not_configured' });
    }
    const token = bearerToken(request);
    if (!token) {
      return reply.code(401).header('WWW-Authenticate', 'Bearer').send({ error: 'unauthorized' });
    }
    try {
      request.identity = await adapter.verifyAccessToken(token);
    } catch (error) {
      if (error instanceof IdentityError && error.statusCode === 503) {
        request.log.warn({ err: error }, 'identity provider unavailable');
        return reply.code(503).send({ error: 'identity_unavailable' });
      }
      return reply
        .code(401)
        .header('WWW-Authenticate', 'Bearer error="invalid_token"')
        .send({ error: 'unauthorized' });
    }
  };
}
