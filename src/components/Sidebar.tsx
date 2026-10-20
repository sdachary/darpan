import React from 'react';
import { 
  LayoutDashboard, 
  Search, 
  Target, 
  Grid3X3, 
  Palette, 
  FileText, 
  Settings,
  LogOut,
  Menu,
  X,
  Languages
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { logout } from '../lib/auth';
import { SUPPORTED_LANGUAGES } from '../i18n';

const navItems = [
  { icon: LayoutDashboard, key: 'dashboard', path: '/' },
  { icon: Search, key: 'audit', path: '/audit' },
  { icon: Target, key: 'strategy', path: '/strategy', comingSoon: true },
  { icon: Grid3X3, key: 'grid', path: '/grid', comingSoon: true },
  { icon: Palette, key: 'brandKit', path: '/brand-kit', comingSoon: true },
  { icon: FileText, key: 'reports', path: '/reports' },
  { icon: Target, key: 'pricing', path: '/pricing' },
  { icon: Settings, key: 'settings', path: '/settings' },
];

export default function Sidebar() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const [isOpen, setIsOpen] = React.useState(false);

  // Close sidebar when route changes on mobile
  React.useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <button 
          aria-label="Close menu"
          className="fixed inset-0 bg-slate-900/50 z-30 lg:hidden backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        />
      )}

      <button 
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={isOpen}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-md shadow-md border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 active:scale-95 transition-all"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      <div className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 transition-transform duration-300 lg:translate-x-0 ${!isOpen ? '-translate-x-full' : ''}`}>
        <div className="flex flex-col h-full">
          <div className="p-6">
            <h1 className="text-xl font-bold text-amber-600 flex items-center gap-2">
              <img src="/brand-mark.png" alt="" width={32} height={32} className="rounded-lg" />
              Darpan
            </h1>
          </div>

          <nav className="flex-1 px-4 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              const className = `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${isActive ? 'bg-amber-50 text-amber-600' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'} transition-colors`;
              // Routes that do not exist yet are shown disabled instead of bouncing the user to the dashboard.
              if (item.comingSoon) {
                return (
                  <span
                    key={item.path}
                    aria-disabled="true"
                    title={`${t(`nav.${item.key}`)} — coming soon`}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-slate-300 cursor-not-allowed"
                  >
                    <item.icon size={20} />
                    {t(`nav.${item.key}`)}
                  </span>
                );
              }
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={className}
                >
                  <item.icon size={20} />
                  {t(`nav.${item.key}`)}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 space-y-2">
            <div className="px-4">
              <div className="flex items-center gap-1.5">
                <Languages size={16} className="text-slate-400" />
                <select
                  value={i18n.language}
                  onChange={(e) => i18n.changeLanguage(e.target.value)}
                  className="text-xs bg-transparent border border-slate-200 rounded-md px-2 py-1 text-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-400"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button 
              onClick={logout}
              className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <LogOut size={20} />
              {t('nav.logout')}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
