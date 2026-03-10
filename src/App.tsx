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

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    const auth = localStorage.getItem('isAuthenticated') === 'true';
    setIsAuthenticated(auth);
  }, []);

  if (isAuthenticated === null) return null;

  return (
    <BrowserRouter>
      <Routes>
        {!isAuthenticated ? (
          <>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<Navigate to="/" replace />} />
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
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        )}
      </Routes>
    </BrowserRouter>
  );
}
