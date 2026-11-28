import React from 'react';
import { BadgeCheck, Loader2, CheckCircle2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { verifyEmail } from '../lib/auth';

/**
 * Landing page for email verification.
 *
 * The emailed link only lands here — the token is redeemed on an explicit
 * user action (POST). A GET that consumed the token was the prefetch bug
 * (darpan#51).
 */
export default function VerifyEmail() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token');
  const [error, setError] = React.useState('');
  const [done, setDone] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const handleVerify = async () => {
    if (!token) return;
    setError('');
    setLoading(true);
    try {
      await verifyEmail(token);
      setDone(true);
      setTimeout(() => navigate('/login?verified=1', { replace: true }), 1500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main id="main-content" className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-white rounded-[2rem] shadow-xl border border-slate-200 overflow-hidden"
      >
        <div className="p-8 md:p-12">
          <div className="flex flex-col items-center text-center space-y-4 mb-8">
            <div className="w-16 h-16 bg-amber-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-amber-200">
              <BadgeCheck size={32} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Verify your email</h1>
              <p className="text-slate-500 text-sm mt-1">
                {done ? 'Email verified' : 'Confirm this address to activate your account'}
              </p>
            </div>
          </div>

          {!token && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-100 text-rose-600 text-sm rounded-xl font-medium" role="alert">
              This verification link is missing its token. Request a new one.
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-100 text-rose-600 text-sm rounded-xl font-medium" role="alert">
              {error}
            </div>
          )}

          {done ? (
            <div className="p-8 text-center">
              <div className="mx-auto mb-4 w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center">
                <CheckCircle2 size={32} className="text-green-600" />
              </div>
              <p className="text-slate-600 text-sm">Email verified. Redirecting to sign in...</p>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleVerify}
              disabled={!token || loading}
              className="w-full py-4 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 shadow-lg shadow-amber-100 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin mx-auto" size={20} />
                  <span className="sr-only">Verifying</span>
                </>
              ) : (
                'Verify email'
              )}
            </button>
          )}

          <p className="text-center text-sm text-slate-500 mt-8">
            <button onClick={() => navigate('/login')} className="font-bold text-amber-600 hover:text-amber-700">
              Back to Login
            </button>
          </p>
        </div>
      </motion.div>
    </main>
  );
}
