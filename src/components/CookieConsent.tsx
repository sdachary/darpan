import { useState, useEffect } from 'react';
import { X, Cookie } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../lib/apiClient';
import { hasSession } from '../lib/auth';

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('cookie-consent');
    if (!consent) {
      const timer = setTimeout(() => setVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  async function recordConsent(granted: boolean) {
    const value = granted ? 'accepted' : 'declined';
    localStorage.setItem('cookie-consent', value);
    setVisible(false);
    if (await hasSession()) {
      apiFetch('/consent', {
        method: 'POST',
        body: JSON.stringify({ feature: 'essential', granted }),
      }).catch(() => {});
    }
  }

  function accept() {
    recordConsent(true);
  }

  function decline() {
    recordConsent(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4">
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-2xl shadow-xl p-5 animate-slide-up">
        <div className="flex items-start gap-3">
          <Cookie size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-slate-900 mb-1">Essential Cookies</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              We use only essential cookies for authentication and session management.
              No tracking or analytics cookies are used.{' '}
              <Link to="/privacy" className="text-amber-600 hover:underline">Learn more</Link>
            </p>
            <div className="flex gap-2">
              <button
                onClick={accept}
                className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-700 transition-colors"
              >
                Accept
              </button>
              <button
                onClick={decline}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors"
              >
                Decline
              </button>
            </div>
          </div>
          <button onClick={decline} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
