import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute, { PublicOnlyRoute } from './components/ProtectedRoute';
import Layout from './components/Layout';
import CookieNotice from './components/CookieNotice';
import { ToastProvider } from './components/Toast';
import { APP_HOME } from './config/app';
import { isSupabaseConfigured } from './lib/supabase';
import Landing from './pages/landing/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Invoices from './pages/Invoices';
import InvoiceNew from './pages/InvoiceNew';
import InvoiceEdit from './pages/InvoiceEdit';
import InvoiceDetail from './pages/InvoiceDetail';
import Reminders from './pages/Reminders';
import Clients from './pages/Clients';
import Settings from './pages/Settings';
import GmailCallback from './pages/GmailCallback';
import NotFound from './pages/NotFound';
import SetupNeeded from './pages/SetupNeeded';
import Privacy from './pages/legal/Privacy';
import Terms from './pages/legal/Terms';
import Cookies from './pages/legal/Cookies';

export default function App() {
  if (!isSupabaseConfigured) return <SetupNeeded />;

  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public */}
            <Route path="/" element={<Landing />} />
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
            </Route>
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/cookies" element={<Cookies />} />

            {/* Private: needs a signed-in user */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path={APP_HOME.slice(1)} element={<Dashboard />} />
                <Route path="invoices" element={<Invoices />} />
                <Route path="invoices/new" element={<InvoiceNew />} />
                <Route path="invoices/:id" element={<InvoiceDetail />} />
                <Route path="invoices/:id/edit" element={<InvoiceEdit />} />
                <Route path="reminders" element={<Reminders />} />
                <Route path="clients" element={<Clients />} />
                <Route path="settings" element={<Settings />} />
                <Route path="auth/gmail/callback" element={<GmailCallback />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
          <CookieNotice />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
