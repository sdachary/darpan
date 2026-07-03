import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Landing from './pages/Landing';
import Login from './pages/Login';
import CookieConsent from './components/CookieConsent';
import PageLoading from './components/PageLoading';
import { isAuthenticated } from './lib/auth';

const Audit = React.lazy(() => import('./pages/Audit'));
const Strategy = React.lazy(() => import('./pages/Strategy'));
const GridPlanner = React.lazy(() => import('./pages/GridPlanner'));
const BrandKit = React.lazy(() => import('./pages/BrandKit'));
const Pricing = React.lazy(() => import('./pages/Pricing'));
const Reports = React.lazy(() => import('./pages/Reports'));
const Settings = React.lazy(() => import('./pages/Settings'));
const Terms = React.lazy(() => import('./pages/Terms'));
const Privacy = React.lazy(() => import('./pages/Privacy'));
const Guide = React.lazy(() => import('./pages/Guide'));
const Security = React.lazy(() => import('./pages/Security'));
const Dpo = React.lazy(() => import('./pages/Dpo'));

const L = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<PageLoading />}>{children}</Suspense>
);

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
        <Route path="/terms" element={<L><Terms /></L>} />
        <Route path="/privacy" element={<L><Privacy /></L>} />
        <Route path="/guide" element={<L><Guide /></L>} />
        <Route path="/security" element={<L><Security /></L>} />
        <Route path="/dpo" element={<L><Dpo /></L>} />
        {!isAuth ? (
          <>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : (
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="audit" element={<L><Audit /></L>} />
            <Route path="strategy" element={<L><Strategy /></L>} />
            <Route path="grid" element={<L><GridPlanner /></L>} />
            <Route path="brand-kit" element={<L><BrandKit /></L>} />
            <Route path="pricing" element={<L><Pricing /></L>} />
            <Route path="reports" element={<L><Reports /></L>} />
            <Route path="settings" element={<L><Settings /></L>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        )}
      </Routes>
    </BrowserRouter>
  );
}
