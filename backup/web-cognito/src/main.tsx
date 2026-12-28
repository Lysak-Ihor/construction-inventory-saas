import { createRouter, RouterProvider } from '@tanstack/react-router'
import { WebStorageStateStore } from 'oidc-client-ts'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AuthProvider, useAuth, type AuthProviderProps } from 'react-oidc-context'
import { CALLBACK_PATH, loadConfig, type AppConfig } from './config'
import './index.css'
import { routeTree } from './routeTree.gen'

const router = createRouter({
  routeTree,
  // Filled in by <App /> once the config and auth state are known.
  context: { auth: undefined!, config: undefined! },
  defaultPreload: 'intent',
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

function App({ config }: { config: AppConfig }) {
  const auth = useAuth()
  if (auth.isLoading) {
    return <p className="page">Loading…</p>
  }
  return <RouterProvider router={router} context={{ auth, config }} />
}

function authSettings(config: AppConfig): AuthProviderProps {
  return {
    authority: config.auth.authority,
    client_id: config.auth.clientId,
    redirect_uri: `${window.location.origin}${CALLBACK_PATH}`,
    post_logout_redirect_uri: `${window.location.origin}/`,
    response_type: 'code',
    scope: config.auth.scope,
    userStore: new WebStorageStateStore({ store: window.sessionStorage }),
    automaticSilentRenew: true,
    // Remove ?code=…&state=… from the URL; /auth/callback then sends the user on.
    onSigninCallback: () => {
      window.history.replaceState({}, document.title, window.location.pathname)
    },
  }
}

const root = createRoot(document.getElementById('root')!)

loadConfig()
  .then((config) => {
    root.render(
      <StrictMode>
        <AuthProvider {...authSettings(config)}>
          <App config={config} />
        </AuthProvider>
      </StrictMode>,
    )
  })
  .catch((error: unknown) => {
    root.render(<p className="page error">{error instanceof Error ? error.message : String(error)}</p>)
  })
