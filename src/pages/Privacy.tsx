import { ArrowLeft, Shield, Database, Eye, Trash2, Mail, Cookie, FileText, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ContentBlock { heading?: string; text?: string; items?: string[]; dpo?: boolean; table?: boolean; headers?: string[]; rows?: string[][] }

const sections = [
  {
    icon: Database,
    title: '1. Information We Collect',
    content: [
      { heading: '1.1 Information You Provide', text: 'Account details (email, name), social media profile URLs and handles, AI-generated content, uploaded media, and billing history.' },
      { heading: '1.2 Information Collected Automatically', text: 'Usage data (pages visited, features used, session duration), device and browser information, IP address and approximate location.' },
      { heading: '1.3 Payment Information', text: 'Billing information necessary to process payments. Payment processing is handled by Stripe and we do not store full payment card details.' },
    ],
  },
  {
    icon: Eye,
    title: '2. Purpose of Data Processing',
    content: [
      { text: 'We process your personal data only for specified, explicit, and legitimate purposes under Section 5 of the DPDP Act 2023:' },
      { items: ['To provide and maintain the Service', 'To process transactions and send related communications', 'To improve and personalize the Service using AI analysis', 'To communicate updates, security notices, and support', 'To detect and prevent fraud or abuse'] },
    ],
  },
  {
    icon: Shield,
    title: '3. Lawful Basis & Consent',
    content: [
      { text: 'Under the Digital Personal Data Protection (DPDP) Act 2023, we process your data based on:' },
      { items: ['Consent — for AI analysis, content generation, and marketing communications', 'Contractual necessity — for account management and payments', 'Legal obligation — for compliance with Indian law'] },
      { text: 'You may withdraw consent at any time via your account settings. Withdrawal does not affect the lawfulness of processing before withdrawal.' },
    ],
  },
  {
    icon: FileText,
    title: '4. Third-Party Data Processors',
    content: [
      { text: 'We engage the following data processors under Section 8 of the DPDP Act:' },
      { table: true, headers: ['Processor', 'Purpose', 'Data Shared', 'Location'], rows: [
        ['Cloudflare Inc.', 'CDN, DNS, D1 database, KV storage', 'IP address, request metadata', 'Global (edge network)'],
        ['Stripe', 'Payment processing', 'Payment details (PCI-DSS)', 'USA'],
        ['Google (Gemini API)', 'AI content generation', 'Content prompts, generated text', 'USA'],
      ]},
      { text: 'Each processor is contractually obligated to comply with DPDP requirements. Data is not transferred outside India unless necessary for service delivery, with appropriate safeguards under Section 16.' },
    ],
  },
  {
    icon: Database,
    title: '5. Data Storage & Security',
    content: [
      { items: [
        'Data is stored on Cloudflare D1 (global edge network)',
        'Encryption in transit (TLS 1.3) and at rest',
        'Access controls with authenticated API requests',
        'Backups performed daily with 7-day retention',
        'Security audits and vulnerability management',
      ]},
    ],
  },
  {
    icon: Trash2,
    title: '6. Data Retention & Erasure',
    content: [
      { text: 'We retain your personal data only as long as necessary for the purposes for which it was collected.' },
      { items: [
        'Account data: retained while account is active',
        'Profiles and audits: retained until account deletion',
        'Consent records: retained for audit purposes (5 years)',
        'Backup data: automatically purged after 7 days',
      ]},
      { text: 'You have the right to request erasure of your personal data under Section 12 of the DPDP Act. Submit a deletion request via your account settings. Data will be permanently erased within 30 days.' },
    ],
  },
  {
    icon: Users,
    title: '7. Your Rights Under DPDP Act 2023',
    content: [
      { items: [
        'Right to know — what data is collected and how it is used',
        'Right to access — obtain a copy of your personal data',
        'Right to correction — update inaccurate or incomplete data',
        'Right to erasure — request deletion of your data',
        'Right to grievance redressal — lodge complaints with the DPO',
        'Right to nominate — appoint a nominee to manage your data after incapacity',
      ]},
      { text: 'To exercise these rights, visit your Account Settings or contact our Data Protection Officer.' },
    ],
  },
  {
    icon: Cookie,
    title: '8. Cookies & Tracking',
    content: [
      { text: 'We use only essential cookies required for authentication and session management. No tracking cookies, third-party analytics cookies, or advertising cookies are used.' },
      { items: [
        'Session cookie — temporary, deleted when you close your browser',
        'Authentication cookie — required to maintain your logged-in state',
      ]},
      { text: 'You can control cookies through your browser settings. Disabling essential cookies will prevent the Service from functioning.' },
    ],
  },
  {
    icon: Mail,
    title: '9. Grievance Redressal',
    content: [
      { text: 'If you have any grievances regarding the processing of your personal data, you may contact our Data Protection Officer:' },
      { dpo: true },
      { text: 'We will acknowledge your complaint within 24 hours and resolve it within 30 days as required under Section 13 of the DPDP Act.' },
      { text: 'If you are not satisfied with our response, you may file a complaint with the Data Protection Board of India.' },
    ],
  },
  {
    icon: FileText,
    title: '10. Changes to This Policy',
    content: [
      { text: 'We may update this Privacy Policy to reflect changes in our practices or legal obligations. Material changes will be communicated via email or in-app notification at least 7 days before they take effect.' },
      { text: 'Last updated: July 2, 2026.' },
    ],
  },
];

export default function Privacy() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 transition-colors mb-8 font-medium">
          <ArrowLeft size={16} />
          Back to App
        </Link>

        <h1 className="text-4xl font-bold text-slate-900 mb-2">Privacy Policy</h1>
        <p className="text-slate-500 mb-10">Darpan — Last updated: July 2, 2026</p>

        <div className="space-y-10">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-3">
                <section.icon size={24} className="text-indigo-600" />
                {section.title}
              </h2>
              {section.content.map((block: ContentBlock, i: number) => (
                <div key={i}>
                  {block.heading && <h3 className="text-lg font-bold text-slate-900 mb-2 mt-4">{block.heading}</h3>}
                  {block.text && <p className="text-slate-600 leading-relaxed mb-3">{block.text}</p>}
                  {block.items && (
                    <ul className="space-y-2 text-slate-600 mb-3">
                      {block.items.map((item: string) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                  {block.table && (
                    <div className="overflow-x-auto mb-3">
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200">
                             {(block.headers ?? []).map((h: string) => (
                              <th key={h} className="text-left py-3 px-4 font-bold text-slate-900">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                           {(block.rows ?? []).map((row: string[]) => (
                            <tr key={row[0]} className="hover:bg-slate-50">
                              {row.map((cell: string) => (
                                <td key={cell} className="py-3 px-4 text-slate-600">{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {block.dpo && (
                    <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 mb-3">
                      <p className="text-slate-700 font-medium">Data Protection Officer</p>
                      <p className="text-slate-600">Email: <a href="mailto:dpo@darpan.app" className="text-indigo-600 hover:underline">dpo@darpan.app</a></p>
                      <p className="text-slate-600">Response Time: Within 72 hours</p>
                      <p className="text-slate-600">Bengaluru, Karnataka, India</p>
                    </div>
                  )}
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
