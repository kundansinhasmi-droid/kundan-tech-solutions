import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CartDrawer } from './components/CartDrawer';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { StorefrontPage } from './pages/StorefrontPage';
import { CustomerOrdersPage } from './pages/CustomerOrdersPage';
import { MerchantDashboardPage } from './pages/MerchantDashboardPage';
import { SuperAdminPage } from './pages/SuperAdminPage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/register" element={<AuthPage mode="register" />} />
              <Route path="/forgot-password" element={<AuthPage mode="forgot-password" />} />
              <Route path="/store/:slug" element={<StorefrontPage />} />
              <Route path="/orders" element={<CustomerOrdersPage />} />
              <Route path="/dashboard" element={<MerchantDashboardPage />} />
              <Route path="/admin" element={<SuperAdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <CartDrawer />
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
