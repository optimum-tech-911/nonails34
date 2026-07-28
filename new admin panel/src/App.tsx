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

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/reservations" element={<ReservationsPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/clients" element={<ClientsPage />} />
        <Route path="/equipe" element={<TeamPage />} />
        <Route path="/encaissement" element={<CheckoutPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/stock" element={<InventoryPage />} />
        <Route path="/rapports" element={<ReportsPage />} />
        <Route path="/parametres" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
