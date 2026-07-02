import { ArrowLeft, Mail, Clock, Scale, MapPin, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dpo() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 transition-colors mb-8 font-medium">
          <ArrowLeft size={16} />
          Back to App
        </Link>

        <h1 className="text-4xl font-bold text-slate-900 mb-2">Data Protection Officer</h1>
        <p className="text-slate-500 mb-10">DPDP Act 2023 Compliance</p>

        <div className="grid gap-6 mb-10">
          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <Shield size={32} className="text-indigo-600 shrink-0 mt-1" />
              <div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">Grievance Redressal</h2>
                <p className="text-slate-600 leading-relaxed">
                  Under Section 13 of the Digital Personal Data Protection (DPDP) Act 2023, we have
                  appointed a Data Protection Officer to address any grievances related to the
                  processing of your personal data.
                </p>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <Mail size={20} className="text-indigo-600" />
                <h3 className="font-bold text-slate-900">Email</h3>
              </div>
              <a href="mailto:dpo@darpan.app" className="text-indigo-600 hover:underline font-medium">
                dpo@darpan.app
              </a>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <Clock size={20} className="text-indigo-600" />
                <h3 className="font-bold text-slate-900">Response Time</h3>
              </div>
              <p className="text-slate-700">Acknowledgment: 24 hours</p>
              <p className="text-slate-700">Resolution: Within 30 days</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <MapPin size={20} className="text-indigo-600" />
                <h3 className="font-bold text-slate-900">Location</h3>
              </div>
              <p className="text-slate-700">Bengaluru, Karnataka</p>
              <p className="text-slate-700">India</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <Scale size={20} className="text-indigo-600" />
                <h3 className="font-bold text-slate-900">Jurisdiction</h3>
              </div>
              <p className="text-slate-700">DPDP Act 2023</p>
              <p className="text-slate-700">Data Protection Board of India</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-xl font-bold text-slate-900 mb-4">How to File a Grievance</h2>
          <ol className="space-y-3 text-slate-600">
            <li className="flex items-start gap-3">
              <span className="bg-indigo-600 text-white rounded-full w-6 h-6 flex items-center justify-center shrink-0 mt-0.5 text-sm font-bold">1</span>
              <span>Submit your grievance via email to <strong>dpo@darpan.app</strong> with the subject line "DPDP Grievance"</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="bg-indigo-600 text-white rounded-full w-6 h-6 flex items-center justify-center shrink-0 mt-0.5 text-sm font-bold">2</span>
              <span>Include your registered email address and a detailed description of the issue</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="bg-indigo-600 text-white rounded-full w-6 h-6 flex items-center justify-center shrink-0 mt-0.5 text-sm font-bold">3</span>
              <span>We will acknowledge receipt within 24 hours and resolve the grievance within 30 days</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="bg-indigo-600 text-white rounded-full w-6 h-6 flex items-center justify-center shrink-0 mt-0.5 text-sm font-bold">4</span>
              <span>If unsatisfied with the resolution, you may appeal to the Data Protection Board of India</span>
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
