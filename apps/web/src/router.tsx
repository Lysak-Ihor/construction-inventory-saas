import { createBrowserRouter, Navigate } from 'react-router'
import { AppShell } from './components/shell/AppShell'
import { RequirePermission } from './components/shell/RequirePermission'
import { RequireSession } from './components/shell/RequireSession'
import { AssetPage } from './pages/assets/AssetPage'
import { AssetsPage } from './pages/assets/AssetsPage'
import { CreateAssetPage } from './pages/assets/CreateAssetPage'
import { EditAssetModal } from './pages/assets/EditAssetModal'
import { AvailabilityPage } from './pages/availability/AvailabilityPage'
import { CustomersPage } from './pages/customers/CustomersPage'
import { ErrorPage } from './pages/ErrorPage'
import { InvoicesPage } from './pages/invoices/InvoicesPage'
import { LoginPage } from './pages/LoginPage'
import { RequestsPage } from './pages/requests/RequestsPage'
import { ReservationsPage } from './pages/reservations/ReservationsPage'
import { SettingsPage } from './pages/settings/SettingsPage'
import { NotFoundPage } from './pages/StatePages'

export const router = createBrowserRouter([
  {
    ErrorBoundary: ErrorPage,
    children: [
      { path: 'login', Component: LoginPage },
      {
        Component: RequireSession,
        children: [
          { index: true, element: <Navigate to="/assets" replace /> },
          { path: 'dashboard', element: <Navigate to="/assets" replace /> },
          {
            element: <RequirePermission permission="assets.manage" outsideShell />,
            children: [{ path: 'assets/create', Component: CreateAssetPage }],
          },
          {
            Component: AppShell,
            children: [
              { path: 'assets', Component: AssetsPage },
              {
                path: 'assets/:assetId',
                Component: AssetPage,
                children: [{ path: 'edit', Component: EditAssetModal }],
              },
              { path: 'availability', Component: AvailabilityPage },
              { path: 'requests', Component: RequestsPage },
              { path: 'reservations', Component: ReservationsPage },
              { path: 'customers-and-jobs', Component: CustomersPage },
              {
                element: <RequirePermission permission="finance.view" />,
                children: [{ path: 'invoices', Component: InvoicesPage }],
              },
              {
                element: <RequirePermission permission="company.manage" />,
                children: [{ path: 'settings', Component: SettingsPage }],
              },
              { path: '*', Component: NotFoundPage },
            ],
          },
        ],
      },
    ],
  },
])
