import { Link, Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

export default function Layout() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <main id="main-content" className="lg:pl-64 min-h-screen">
        <div className="max-w-7xl mx-auto p-4 lg:p-8">
          <Outlet />
        </div>
        <footer className="border-t border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
            <div>© 2026 Darpan</div>
            <div className="flex items-center gap-6">
              <Link to="/guide" className="hover:text-amber-600 transition-colors">Guide</Link>
              <Link to="/terms" className="hover:text-amber-600 transition-colors">Terms</Link>
              <Link to="/privacy" className="hover:text-amber-600 transition-colors">Privacy</Link>
              <Link to="/security" className="hover:text-amber-600 transition-colors">Security</Link>
              <Link to="/dpo" className="hover:text-amber-600 transition-colors">DPO</Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
