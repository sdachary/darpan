import React from 'react';
import { Mail, Lock, ArrowRight, Loader2, Eye, EyeOff, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { login, register, forgotPassword, requestMagicLink } from '../lib/auth';

export default function Login() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = React.useState(true);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [isForgot, setIsForgot] = React.useState(false);
  const [forgotEmail, setForgotEmail] = React.useState('');
  const [forgotSent, setForgotSent] = React.useState(false);
  const [linkSent, setLinkSent] = React.useState(false);
  const [website, setWebsite] = React.useState('');
  const formRef = React.useRef<HTMLFormElement>(null);
  const verifyStatus = new URLSearchParams(window.location.search).get('verified');
  const verifyError = new URLSearchParams(window.location.search).get('verify');

  // Passwordless sign-in: the emailed link lands on a page that redeems the
  // token with a POST, so link prefetch cannot consume it (darpan#51).
  const handleMagicLink = async () => {
    setError('');
    const email = (formRef.current?.elements.namedItem('email') as HTMLInputElement)?.value ?? '';
    if (!email) { setError('Enter your email address first'); return; }
    setLoading(true);
    try {
      await requestMagicLink(email, website);
      setLinkSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      await forgotPassword(forgotEmail, (formData.get('website') as string) || '');
      setForgotSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const name = formData.get('name') as string;

    try {
      if (isLogin) {
        await login(email, password, website);
      } else {
        await register(email, password, website, name);
      }
      navigate('/');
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
            <img src="/brand-mark.png" alt="Darpan" width={64} height={64} className="rounded-2xl shadow-lg shadow-amber-200" />
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {isForgot ? 'Reset Password' : isLogin ? 'Welcome Back' : 'Create Account'}
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                {isForgot
                  ? 'Enter your email to receive a reset link'
                  : isLogin 
                    ? 'Enter your details to access your dashboard' 
                    : 'Start your 7-day free trial today'}
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl font-medium animate-in fade-in slide-in-from-top-2">
              {error}
            </div>
          )}

          {isForgot ? (
            <form onSubmit={handleForgot} className="space-y-4">
              <input
                type="text"
                name="website"
                value={website}
                onChange={e => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute -left-[9999px] w-px h-px opacity-0"
              />
              {forgotSent ? (
                <div className="p-4 bg-green-50 border border-green-100 text-green-600 text-sm rounded-xl font-medium">
                  If an account exists for that address, a reset link is on its way. <button type="button" onClick={() => { setIsForgot(false); setForgotSent(false); }} className="font-bold underline ml-1">Back to login</button>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <label htmlFor="forgot-email" className="text-sm font-bold text-slate-700">Email Address</label>
                    <input id="forgot-email" type="email" value={forgotEmail} onChange={e => setForgotEmail(e.target.value)} required placeholder="name@company.com" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 transition-all font-medium" />
                  </div>
                  <button type="submit" disabled={loading} className="w-full py-4 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 shadow-lg shadow-amber-100 transition-all disabled:opacity-70">
                    {loading ? 'Sending...' : 'Send Reset Link'}
                  </button>
                  <button type="button" onClick={() => { setIsForgot(false); setError(''); }} className="w-full text-sm text-slate-500 hover:text-slate-700 font-medium">Back to login</button>
                </>
              )}
            </form>
          ) : (
          <>
          {verifyStatus === '1' && (
            <p role="status" className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">Email verified — you can sign in.</p>
          )}
          {verifyError === 'invalid' && (
            <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">That verification link is invalid or expired. Request a new one below.</p>
          )}
          <form onSubmit={handleSubmit} ref={formRef} className="space-y-4">
            <input
              type="text"
              name="website"
              value={website}
              onChange={e => setWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="absolute -left-[9999px] w-px h-px opacity-0"
            />
            {!isLogin && (
              <div className="space-y-2">
                <label htmlFor="signup-name" className="text-sm font-bold text-slate-700">Full name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    id="signup-name"
                    type="text"
                    name="name"
                    required
                    autoComplete="name"
                    placeholder="Your name"
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="login-email" className="text-sm font-bold text-slate-700">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  id="login-email"
                  type="email" 
                  name="email"
                  required
                  placeholder="name@company.com"
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label htmlFor="login-password" className="text-sm font-bold text-slate-700">Password</label>
                {isLogin && (
                  <button type="button" onClick={() => { setIsForgot(true); setError(''); }} className="text-xs font-bold text-amber-600 hover:text-amber-700">
                    Forgot?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  placeholder="••••••••"
                  className="w-full pl-11 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 transition-all font-medium"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-amber-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-amber-700 shadow-lg shadow-amber-100 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Please wait...
                </>
              ) : (
                <>
                  {isLogin ? 'Sign In' : 'Get Started'}
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>

          {isLogin && !isForgot && (
            <p className="text-center text-sm text-slate-500 mt-4">
              <button
                type="button"
                onClick={handleMagicLink}
                disabled={loading}
                className="font-bold text-amber-600 hover:text-amber-700 disabled:opacity-60"
              >
                {linkSent ? 'Sign-in link sent — check your inbox' : 'Email me a sign-in link'}
              </button>
            </p>
          )}

          {!isForgot && (
          <p className="text-center text-sm text-slate-500 mt-8">
            {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="font-bold text-amber-600 hover:text-amber-700"
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
          )}
          </>)}
        </div>
      </motion.div>
    </main>
  );
}
