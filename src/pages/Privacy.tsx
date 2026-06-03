import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Privacy() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 transition-colors mb-8 font-medium">
          <ArrowLeft size={16} />
          Back to App
        </Link>

        <h1 className="text-4xl font-bold text-slate-900 mb-2">Privacy Policy</h1>
        <p className="text-slate-500 mb-10">Social Blueprint AI — Last updated: June 3, 2026</p>

        <div className="space-y-10">
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">1. Information We Collect</h2>

            <h3 className="text-lg font-bold text-slate-900 mb-2">1.1 Information You Provide</h3>
            <p className="text-slate-600 leading-relaxed mb-4">
              Account details (name, email), social media content, AI-generated posts, uploaded media, and billing history.
            </p>

            <h3 className="text-lg font-bold text-slate-900 mb-2">1.2 Information Collected Automatically</h3>
            <ul className="space-y-2 text-slate-600 mb-4">
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                Usage data (pages visited, features used, session duration)
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                Device and browser information
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                IP address and approximate location
              </li>
            </ul>

            <h3 className="text-lg font-bold text-slate-900 mb-2">1.3 Payment Information</h3>
            <p className="text-slate-600 leading-relaxed">
              We collect billing information necessary to process payments. Payment processing is handled by Stripe and we do not store full payment card details.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">2. How We Use Your Information</h2>
            <ul className="space-y-2 text-slate-600">
              {[
                'To provide and maintain the Service',
                'To process transactions and send related communications',
                'To improve and personalize the Service',
                'To communicate with you about updates, security, and support',
                'To detect and prevent fraud or abuse',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">3. Third-Party Services</h2>
            <p className="text-slate-600 leading-relaxed mb-4">
              We use the following third-party services:
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-bold text-slate-900">Service</th>
                    <th className="text-left py-3 px-4 font-bold text-slate-900">Purpose</th>
                    <th className="text-left py-3 px-4 font-bold text-slate-900">Data Shared</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    ['Supabase Inc.', 'Database, authentication, storage', 'Account data, usage data'],
                    ['Cloudflare Inc.', 'CDN, DNS, DDoS protection', 'IP address, request metadata'],
                    ['Stripe', 'Payment processing', 'Payment details (PCI-DSS compliant)'],
                    ['Google (Gemini API)', 'AI content generation', 'Content prompts, generated text'],
                  ].map(([service, purpose, data]) => (
                    <tr key={service} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-medium text-slate-900">{service}</td>
                      <td className="py-3 px-4 text-slate-600">{purpose}</td>
                      <td className="py-3 px-4 text-slate-600">{data}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-slate-500 mt-3">
              Each third-party service has its own privacy policy governing the use of your data.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">4. Data Storage & Security</h2>
            <ul className="space-y-2 text-slate-600">
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                Data is stored on Supabase servers (Google Cloud, multi-region)
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                We implement encryption in transit (TLS 1.3) and at rest
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                Access controls and RLS policies restrict data access
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                Backups are performed daily with 7-day retention
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">5. Data Retention</h2>
            <p className="text-slate-600 leading-relaxed">
              We retain your data for as long as your account is active. After account deletion, data is purged within 30 days unless required for legal or compliance purposes.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">6. Your Rights (GDPR)</h2>
            <p className="text-slate-600 leading-relaxed mb-3">
              If you are in the EEA, you have the right to:
            </p>
            <ul className="space-y-2 text-slate-600 mb-3">
              {[
                'Access your personal data',
                'Correct inaccurate data',
                'Delete your data ("right to be forgotten")',
                'Restrict or object to processing',
                'Data portability',
                'Withdraw consent at any time',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                  {item}
                </li>
              ))}
            </ul>
            <p className="text-slate-600 leading-relaxed">
              To exercise these rights:{' '}
              <a href="mailto:sdachary@gmail.com" className="text-indigo-600 hover:underline">sdachary@gmail.com</a>
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">7. Cookies</h2>
            <p className="text-slate-600 leading-relaxed">
              We use essential cookies for authentication and session management. We do not use tracking cookies or third-party analytics cookies.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">8. Children's Privacy</h2>
            <p className="text-slate-600 leading-relaxed">
              The Service is not intended for users under 18. We do not knowingly collect data from children.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">9. Changes to This Policy</h2>
            <p className="text-slate-600 leading-relaxed">
              We may update this policy. Material changes will be communicated via email or in-app notification.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">10. Contact</h2>
            <p className="text-slate-600 leading-relaxed">
              Social Blueprint AI<br />
              <a href="mailto:sdachary@gmail.com" className="text-indigo-600 hover:underline">sdachary@gmail.com</a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
