import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { NewReportPage } from './pages/reports/NewReportPage'
import { HomePage } from './pages/dashboard/HomePage'
import { MyReportsPage } from './pages/reports/MyReportsPage'
import { ReportDetailPage } from './pages/reports/ReportDetailPage'
import { MapPage } from './pages/reports/MapPage'
import { ProfilePage } from './pages/dashboard/ProfilePage'
import { WelcomePage } from './pages/dashboard/WelcomePage'
import { PublicMapLayout } from './layouts/PublicMapLayout'
import { JurisdictionProvider } from './context/JurisdictionContext'
import { PortalLayout } from './layouts/PortalLayout'

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <>{children}</> : <Navigate to="/ingresar" replace />
}

function AppRoutes() {
  const { isAuthenticated } = useAuth()
  return (
    <Routes>
      <Route path="/" element={<Navigate to={isAuthenticated ? '/inicio' : '/bienvenida'} replace />} />
      <Route path="/bienvenida" element={isAuthenticated ? <Navigate to="/inicio" replace /> : <WelcomePage />} />
      <Route element={<PublicMapLayout />}><Route path="/mapa-publico" element={<MapPage />} /></Route>
      <Route path="/ingresar" element={isAuthenticated ? <Navigate to="/inicio" replace /> : <LoginPage />} />
      <Route path="/registro" element={isAuthenticated ? <Navigate to="/inicio" replace /> : <RegisterPage />} />
      <Route element={<ProtectedRoute><PortalLayout /></ProtectedRoute>}>
        <Route path="/inicio" element={<HomePage />} />
        <Route path="/reportar" element={<NewReportPage />} />
        <Route path="/mapa" element={<MapPage />} />
        <Route path="/mis-reportes" element={<MyReportsPage />} />
        <Route path="/mis-reportes/:id" element={<ReportDetailPage />} />
        <Route path="/perfil" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <JurisdictionProvider>
          <AppRoutes />
        </JurisdictionProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
