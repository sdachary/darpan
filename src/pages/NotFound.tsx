import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main id="main-content" className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white p-10 rounded-[2rem] shadow-xl border border-slate-200 text-center space-y-6">
        <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
          <Compass size={32} />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Error 404</p>
          <h1 className="text-2xl font-bold text-slate-900">This page doesn't exist</h1>
          <p className="text-slate-500 text-sm">
            The link may be broken, or the page may have been moved. Let's get you back on track.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 active:scale-[0.98] transition-all"
          >
            <ArrowLeft size={18} />
            Back to home
          </Link>
          <Link
            to="/guide"
            className="inline-flex items-center justify-center px-6 py-3 bg-white text-slate-700 border border-slate-200 rounded-xl font-bold hover:bg-slate-50 active:scale-[0.98] transition-all"
          >
            Read the guide
          </Link>
        </div>
      </div>
    </main>
  );
}
