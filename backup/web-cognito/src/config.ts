/** Public runtime settings served by the API, so one build works in every environment. */
export interface AppConfig {
  auth: {
    /** OIDC issuer: https://cognito-idp.<region>.amazonaws.com/<userPoolId> */
    authority: string
    clientId: string
    /** Managed login base URL, used for the logout endpoint. */
    domain: string
    scope: string
  }
}

export async function loadConfig(): Promise<AppConfig> {
  const response = await fetch('/api/config', { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`Could not load /api/config (HTTP ${response.status})`)
  return (await response.json()) as AppConfig
}

export const CALLBACK_PATH = '/auth/callback'

/** Only same-origin paths are accepted as a post-login destination. */
export function safeReturnPath(value: unknown, fallback = '/dashboard'): string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : fallback
}

/** Cognito has no OIDC end_session_endpoint; its own /logout endpoint ends the managed-login session. */
export function cognitoLogoutUrl(config: AppConfig): string {
  const url = new URL(`${config.auth.domain}/logout`)
  url.searchParams.set('client_id', config.auth.clientId)
  url.searchParams.set('logout_uri', `${window.location.origin}/`)
  return url.toString()
}
