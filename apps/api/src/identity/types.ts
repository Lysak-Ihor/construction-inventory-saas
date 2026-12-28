/**
 * Provider-neutral view of a signed-in user. Nothing outside `src/identity/`
 * knows which identity provider issued the token (D11, NFR-11).
 */
export interface VerifiedIdentity {
  /** Stable subject identifier from the identity provider. */
  subject: string;
  email: string | null;
}

export interface IdentityAdapter {
  /** Verifies a bearer access token; throws IdentityError when it is not acceptable. */
  verifyAccessToken(token: string): Promise<VerifiedIdentity>;
  /** Pre-loads signing keys so the first request is fast. Never throws. */
  warmUp(): Promise<void>;
}

export class IdentityError extends Error {
  /** 401: the token is missing or invalid. 503: the provider could not be reached. */
  readonly statusCode: 401 | 503;

  constructor(message: string, statusCode: 401 | 503) {
    super(message);
    this.name = 'IdentityError';
    this.statusCode = statusCode;
  }
}
