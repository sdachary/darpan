// Copyright 2026 S Deepak Achary
// Licensed under the Apache License, Version 2.0
import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Landing from './pages/Landing';
import Login from './pages/Login';
import CookieConsent from './components/CookieConsent';
import { hasSession } from './lib/auth';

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
const MagicLink = React.lazy(() => import('./pages/MagicLink'));
const VerifyEmail = React.lazy(() => import('./pages/VerifyEmail'));
const NotFound = React.lazy(() => import('./pages/NotFound'));

const L = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<RouteSkeleton />}>{children}</Suspense>
);

/** Layout-shaped placeholder so a lazy route never flashes a bare spinner. */
function RouteSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="min-h-[60vh] max-w-7xl mx-auto p-4 lg:p-8 space-y-6">
      <span className="sr-only">Loading</span>
      <div className="h-8 w-56 rounded-lg bg-slate-200 animate-pulse" />
      <div className="h-4 w-80 max-w-full rounded bg-slate-100 animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-slate-100 animate-pulse" />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
    </div>
  );
}

export default function App() {
  const [isAuth, setIsAuth] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    const checkAuth = async () => {
      setIsAuth(await hasSession());
    };
    checkAuth();
  }, []);

  if (isAuth === null) return <RouteSkeleton />;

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
        {/* Reset stays reachable in both auth states — the emailed link is
            opened in the same session, and the signed-in wildcard below would
            bounce the user to the dashboard before they can set a password. */}
        <Route path="/reset-password" element={<L><ResetPassword /></L>} />
        {/* Same for the emailed one-time links: they land on a page that
            redeems the token with a POST on an explicit user action, so link
            prefetch cannot consume it (darpan#51). */}
        <Route path="/magic-link" element={<L><MagicLink /></L>} />
        <Route path="/verify-email" element={<L><VerifyEmail /></L>} />
        {!isAuth ? (
          <>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/pricing" element={<L><Pricing /></L>} />
            <Route path="*" element={<L><NotFound /></L>} />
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
