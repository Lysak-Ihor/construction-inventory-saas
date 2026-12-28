import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { FetchError, JwksNotAvailableInCacheError, NonRetryableFetchError } from 'aws-jwt-verify/error';
import type { CognitoConfig } from '../config.js';
import { IdentityError, type IdentityAdapter, type VerifiedIdentity } from './types.js';

const EMAIL_CACHE_TTL_MS = 5 * 60_000;

/**
 * Cognito implementation of the identity adapter.
 *
 * Access tokens are verified locally against the pool's JWKS: signature, `iss`,
 * `exp`, `token_use = "access"` and `client_id` (access tokens carry no `aud`).
 * Access tokens do not contain the email address, so it is read once per user
 * with Cognito's GetUser call, which is authorized by the access token itself
 * (scope `aws.cognito.signin.user.admin`), and cached briefly.
 */
export function createCognitoIdentityAdapter(config: CognitoConfig): IdentityAdapter {
  const verifier = CognitoJwtVerifier.create({
    userPoolId: config.userPoolId,
    tokenUse: 'access',
    clientId: config.clientId,
  });

  const emailCache = new Map<string, { email: string | null; expiresAt: number }>();

  async function lookupEmail(subject: string, accessToken: string): Promise<string | null> {
    const cached = emailCache.get(subject);
    if (cached && cached.expiresAt > Date.now()) return cached.email;

    let email: string | null = null;
    try {
      const response = await fetch(`https://cognito-idp.${config.region}.amazonaws.com/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-amz-json-1.1',
          'X-Amz-Target': 'AWSCognitoIdentityProviderService.GetUser',
        },
        body: JSON.stringify({ AccessToken: accessToken }),
        signal: AbortSignal.timeout(3_000),
      });
      if (response.ok) {
        const body = (await response.json()) as { UserAttributes?: { Name: string; Value?: string }[] };
        email = body.UserAttributes?.find((attribute) => attribute.Name === 'email')?.Value ?? null;
      }
    } catch {
      // The token is already verified; a missing email is not a reason to reject it.
    }

    emailCache.set(subject, { email, expiresAt: Date.now() + EMAIL_CACHE_TTL_MS });
    return email;
  }

  return {
    async verifyAccessToken(token: string): Promise<VerifiedIdentity> {
      let subject: string;
      try {
        const payload = await verifier.verify(token);
        subject = payload.sub;
      } catch (error) {
        if (
          error instanceof FetchError ||
          error instanceof NonRetryableFetchError ||
          error instanceof JwksNotAvailableInCacheError
        ) {
          throw new IdentityError('Identity provider unavailable', 503);
        }
        throw new IdentityError('Invalid token', 401);
      }
      return { subject, email: await lookupEmail(subject, token) };
    },

    async warmUp() {
      try {
        await verifier.hydrate();
      } catch {
        // The JWKS is fetched again on the first verification.
      }
    },
  };
}
