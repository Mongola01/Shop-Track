import { type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Spinner from './components/ui/Spinner';

import { ThemeProvider } from './context/ThemeContext';

// Auth pages
import Login from './pages/auth/Login';
import Setup from './pages/auth/Setup';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// App pages
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Sales from './pages/Sales';
import Alerts from './pages/Alerts';
import Users from './pages/Users';
import Restocks from './pages/Restocks';

function ProtectedRoute({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) {
  const { user, isLoading, isAdmin } = useAuth();

  if (isLoading) return (
    <div className="min-h-dvh flex items-center justify-center">
      <Spinner size={32} className="text-blue-400" />
    </div>
  );

  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
              <Route path="/setup" element={<PublicRoute><Setup /></PublicRoute>} />
              <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
              <Route path="/reset-password" element={<ResetPassword />} />

              {/* Protected routes */}
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/products"  element={<ProtectedRoute><Products /></ProtectedRoute>} />
              <Route path="/sales"     element={<ProtectedRoute><Sales /></ProtectedRoute>} />
              <Route path="/alerts"    element={<ProtectedRoute><Alerts /></ProtectedRoute>} />
              <Route path="/restocks"  element={<ProtectedRoute><Restocks /></ProtectedRoute>} />
              <Route path="/users"     element={<ProtectedRoute adminOnly><Users /></ProtectedRoute>} />

              {/* Default */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
