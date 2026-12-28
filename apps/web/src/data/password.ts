/**
 * Turns a password into the digest that is stored. This stands in for the identity provider while
 * the app runs on sessionStorage: it keeps passwords out of storage, but it is not real security.
 */
export async function digestPassword(password: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Signing in needs a secure page: open the app on localhost or over HTTPS.')
  }
  const bytes = new TextEncoder().encode(`equipment-platform:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** What the sign-up form asks for, or null when the password is good enough. */
export function passwordProblem(password: string): string | null {
  if (password.length < 12) return 'Use at least 12 characters.'
  const missing = [/[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/].some((kind) => !kind.test(password))
  return missing ? 'Include uppercase, lowercase, number, and symbol.' : null
}
