import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Security() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 transition-colors mb-8 font-medium">
          <ArrowLeft size={16} />
          Back to App
        </Link>

        <h1 className="text-4xl font-bold text-slate-900 mb-2">Security Policy</h1>
        <p className="text-slate-500 mb-10">Social Blueprint AI</p>

        <div className="space-y-10">
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">Supported Versions</h2>
            <p className="text-slate-600 leading-relaxed">
              Only the latest deployed version of Social Blueprint AI receives security updates.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">Reporting a Vulnerability</h2>
            <p className="text-slate-600 leading-relaxed mb-4">
              We take security seriously. If you discover a security vulnerability, please report it privately:
            </p>
            <p className="text-slate-600 leading-relaxed mb-4">
              <strong className="text-slate-900">Email:</strong>{' '}
              <a href="mailto:social-blueprint@example.com" className="text-indigo-600 hover:underline">social-blueprint@example.com</a>
            </p>
            <p className="text-slate-600 leading-relaxed mb-4">
              <strong className="text-slate-900">Do not</strong> file a public GitHub issue or discuss the vulnerability in public forums.
            </p>

            <h3 className="text-lg font-bold text-slate-900 mb-2">What to include:</h3>
            <ul className="space-y-2 text-slate-600 mb-4">
              {[
                'Description of the vulnerability',
                'Steps to reproduce',
                'Affected versions',
                'Any potential impact',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                  {item}
                </li>
              ))}
            </ul>

            <h3 className="text-lg font-bold text-slate-900 mb-2">Response timeline:</h3>
            <ul className="space-y-2 text-slate-600">
              {[
                ['24 hours:', 'Acknowledgment of receipt'],
                ['7 days:', 'Initial assessment and remediation plan'],
                ['30 days:', 'Fix deployed (or rationale for extended timeline)'],
              ].map(([label, detail]) => (
                <li key={label} className="flex items-start gap-2">
                  <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                  <span><strong className="text-slate-900">{label}</strong> {detail}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">Security Practices</h2>
            <ul className="space-y-2 text-slate-600">
              {[
                'All traffic encrypted with TLS 1.3',
                'Authentication via Supabase with PKCE flow',
                'Row-Level Security (RLS) enforces data isolation',
                'Rate limiting on auth and API endpoints',
                'Regular dependency updates',
                'Content Security Policy headers enforced',
                'No hardcoded secrets in client-side code',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">Bug Bounty</h2>
            <p className="text-slate-600 leading-relaxed">
              We do not currently offer a bug bounty program.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
