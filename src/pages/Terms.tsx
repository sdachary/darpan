import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Terms() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 transition-colors mb-8 font-medium">
          <ArrowLeft size={16} />
          Back to App
        </Link>

        <h1 className="text-4xl font-bold text-slate-900 mb-2">Terms of Service</h1>
        <p className="text-slate-500 mb-10">Social Blueprint AI — Last updated: June 3, 2026</p>

        <div className="space-y-10">
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">1. Acceptance of Terms</h2>
            <p className="text-slate-600 leading-relaxed">
              By accessing or using Social Blueprint AI ("the Service"), you agree to be bound by these Terms. If you do not agree, do not use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">2. Description of Service</h2>
            <p className="text-slate-600 leading-relaxed">
              AI-powered social media content generation and management platform.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">3. User Accounts</h2>
            <ul className="space-y-2 text-slate-600">
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                You must provide accurate information when creating an account
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                You are responsible for maintaining the confidentiality of your credentials
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                You must notify us immediately of any unauthorized use
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                We reserve the right to suspend or terminate accounts for violation of these terms
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">4. Acceptable Use</h2>
            <p className="text-slate-600 leading-relaxed mb-3">You agree not to:</p>
            <ul className="space-y-2 text-slate-600">
              {[
                'Use the Service for any unlawful purpose',
                'Attempt to bypass rate limits, access controls, or security measures',
                'Interfere with the operation of the Service',
                'Use automated means (scrapers, bots) without permission',
                'Upload malicious code or content',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-red-500 mt-1.5 shrink-0">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">5. Payments & Subscriptions</h2>
            <p className="text-slate-600 leading-relaxed">
              Paid subscription tiers. Payments processed via Stripe. Free tier available with limited features.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">6. Data & Privacy</h2>
            <p className="text-slate-600 leading-relaxed">
              Your use of the Service is governed by our{' '}
              <Link to="/privacy" className="text-indigo-600 hover:underline">Privacy Policy</Link>
              , which is incorporated by reference.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">7. Intellectual Property</h2>
            <ul className="space-y-2 text-slate-600">
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                The Service and its content are owned by Social Blueprint AI and its licensors
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                You retain ownership of any data you submit
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                We claim no intellectual property rights over your data
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">8. Limitation of Liability</h2>
            <p className="text-slate-600 leading-relaxed">
              The Service is provided "as is" without warranty of any kind. Social Blueprint AI shall not be liable for any indirect, incidental, or consequential damages arising from your use of the Service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">9. Termination</h2>
            <p className="text-slate-600 leading-relaxed">
              We may terminate or suspend your access at any time, with or without cause, with or without notice. Upon termination, your right to use the Service immediately ceases.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">10. Changes to Terms</h2>
            <p className="text-slate-600 leading-relaxed">
              We reserve the right to modify these terms at any time. We will notify users of material changes via email or in-app notification. Continued use after changes constitutes acceptance.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">11. Governing Law</h2>
            <p className="text-slate-600 leading-relaxed">
              These terms shall be governed by the laws of India. Any disputes shall be resolved in the courts of [City, State].
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">12. Contact</h2>
            <p className="text-slate-600 leading-relaxed">
              For questions about these terms:{' '}
              <a href="mailto:sdachary@gmail.com" className="text-indigo-600 hover:underline">sdachary@gmail.com</a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
