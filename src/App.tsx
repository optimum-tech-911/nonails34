import { Suspense, lazy, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthPage } from './components/AuthPage';
import { ClientSpace } from './components/ClientSpace';
import { AuthProvider, useAuth } from './components/AuthProvider';
import {
  BookingPage, ContactPage, GalleryPage, HomePage, PricingPage,
  PublicSiteLayout, ReviewsPage, ServicesPage,
} from './components/PublicPages';

// The workspace carries its own router tree and ~1600 lines of CSS. Splitting
// it out keeps all of that off the bundle ordinary visitors download.
const AdminWorkspace = lazy(() => import('./admin/AdminWorkspace'));

function ProtectedRoute({ area, children }: { area: 'admin' | 'client'; children: ReactNode }) {
  const { session, profile, loading } = useAuth()

  if (loading) return <div className="route-loader" role="status">Chargement de votre espace…</div>
  if (!session || !profile) return <Navigate to="/login" replace />

  const allowed = area === 'admin'
    ? profile.role === 'admin'
    : profile.role === 'client'

  if (!allowed) return <Navigate to={profile.role === 'admin' ? '/admin' : '/client'} replace />
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />

      <Route
        path="/admin/*"
        element={
          <ProtectedRoute area="admin">
            <Suspense fallback={<div className="route-loader">Chargement de l’administration…</div>}>
              <AdminWorkspace />
            </Suspense>
          </ProtectedRoute>
        }
      />

      <Route
        path="/client/*"
        element={
          <ProtectedRoute area="client">
            <ClientSpace />
          </ProtectedRoute>
        }
      />

      <Route element={<PublicSiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/galerie" element={<GalleryPage />} />
        <Route path="/tarifs" element={<PricingPage />} />
        <Route path="/avis" element={<ReviewsPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/reservation" element={<BookingPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
