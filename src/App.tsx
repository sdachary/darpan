// Copyright 2026 S Deepak Achary
// Licensed under the Apache License, Version 2.0
import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Landing from './pages/Landing';
import Login from './pages/Login';
import CookieConsent from './components/CookieConsent';
import { isAuthenticated, hasSession } from './lib/auth';

const Audit = React.lazy(() => import('./pages/Audit'));
const Pricing = React.lazy(() => import('./pages/Pricing'));
const Reports = React.lazy(() => import('./pages/Reports'));
const Settings = React.lazy(() => import('./pages/Settings'));
const Terms = React.lazy(() => import('./pages/Terms'));
const Privacy = React.lazy(() => import('./pages/Privacy'));
const Guide = React.lazy(() => import('./pages/Guide'));
const Security = React.lazy(() => import('./pages/Security'));
const Dpo = React.lazy(() => import('./pages/Dpo'));
const ResetPassword = React.lazy(() => import('./pages/ResetPassword'));

const L = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<div className="flex items-center justify-center min-h-[60vh]"><div className="flex flex-col items-center gap-3"><div className="w-8 h-8 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" /><p className="text-sm text-slate-500">Loading...</p></div></div>}>{children}</Suspense>
);

export default function App() {
  const [isAuth, setIsAuth] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    const checkAuth = async () => {
      const legacyToken = isAuthenticated();
      const session = legacyToken ? true : await hasSession();
      setIsAuth(session);
    };
    checkAuth();
  }, []);

  if (isAuth === null) return null;

  return (
    <BrowserRouter>
      <CookieConsent />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-amber-600 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-semibold"
      >
        Skip to content
      </a>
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
            <Route path="/reset-password" element={<L><ResetPassword /></L>} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : (
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="audit" element={<L><Audit /></L>} />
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
