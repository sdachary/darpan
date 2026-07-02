import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Audit from './pages/Audit';
import Strategy from './pages/Strategy';
import GridPlanner from './pages/GridPlanner';
import BrandKit from './pages/BrandKit';
import Pricing from './pages/Pricing';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import Guide from './pages/Guide';
import Security from './pages/Security';
import Dpo from './pages/Dpo';
import CookieConsent from './components/CookieConsent';
import { isAuthenticated } from './lib/auth';

export default function App() {
  const [isAuth, setIsAuth] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    setIsAuth(isAuthenticated());
  }, []);

  if (isAuth === null) return null;

  return (
    <BrowserRouter>
      <CookieConsent />
      <Routes>
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/guide" element={<Guide />} />
        <Route path="/security" element={<Security />} />
        <Route path="/dpo" element={<Dpo />} />
        {!isAuth ? (
          <>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : (
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="audit" element={<Audit />} />
            <Route path="strategy" element={<Strategy />} />
            <Route path="grid" element={<GridPlanner />} />
            <Route path="brand-kit" element={<BrandKit />} />
            <Route path="pricing" element={<Pricing />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        )}
      </Routes>
    </BrowserRouter>
  );
}
