import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { OverviewPage } from './pages/OverviewPage'
import { ReservationsPage } from './pages/ReservationsPage'
import { MessagesPage } from './pages/MessagesPage'
import { ClientsPage } from './pages/ClientsPage'
import { TeamPage } from './pages/TeamPage'
import { ServicesPage } from './pages/ServicesPage'
import { InventoryPage } from './pages/InventoryPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { ReportsPage } from './pages/ReportsPage'
import { SettingsPage } from './pages/SettingsPage'
import { UsersPage } from './pages/UsersPage'

/**
 * Mounted by the host app under /admin/*, so these paths are relative to that
 * splat. Link targets inside the panel carry the /admin prefix explicitly.
 */
export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<OverviewPage />} />
        <Route path="reservations" element={<ReservationsPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="equipe" element={<TeamPage />} />
        <Route path="encaissement" element={<CheckoutPage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="stock" element={<InventoryPage />} />
        <Route path="rapports" element={<ReportsPage />} />
        <Route path="utilisateurs" element={<UsersPage />} />
        <Route path="parametres" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  )
}
