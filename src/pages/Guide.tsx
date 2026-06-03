import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="px-1.5 py-0.5 bg-slate-100 text-slate-800 rounded-md text-sm font-mono">
      {children}
    </code>
  );
}

function CodeBlock({ children }: { children: React.ReactNode }) {
  return (
    <pre className="bg-slate-900 text-slate-100 rounded-2xl p-5 overflow-x-auto text-sm font-mono leading-relaxed">
      <code>{children}</code>
    </pre>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-slate-200">
            {headers.map(h => (
              <th key={h} className="text-left py-3 px-4 font-bold text-slate-900">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, i) => (
            <tr key={i} className="hover:bg-slate-50">
              {row.map((cell, j) => (
                <td key={j} className="py-3 px-4 text-slate-600">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Guide() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 transition-colors mb-8 font-medium">
          <ArrowLeft size={16} />
          Back to App
        </Link>

        <h1 className="text-4xl font-bold text-slate-900 mb-2">User Guide</h1>
        <p className="text-slate-500 mb-10">
          AI-powered social media content generation and management platform. Create, schedule, and analyze posts across your social accounts with intelligent AI assistance.
        </p>

        <div className="space-y-12">
          {/* Getting Started */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Getting Started</h2>

            <h3 className="text-lg font-bold text-slate-900 mb-2">Sign In</h3>
            <ol className="space-y-2 text-slate-600 list-decimal list-inside mb-6">
              <li>Navigate to the app URL and click <strong>Sign In</strong></li>
              <li>Use your email or Google account to authenticate</li>
              <li>Once signed in, you'll land on the <strong>Dashboard</strong></li>
            </ol>

            <h3 className="text-lg font-bold text-slate-900 mb-2">Connect Social Accounts</h3>
            <ol className="space-y-2 text-slate-600 list-decimal list-inside">
              <li>From the Dashboard, go to <strong>Settings → Connected Accounts</strong></li>
              <li>Click <strong>Connect</strong> next to the platform you want to link</li>
              <li>Authorize the connection in the pop-up window</li>
              <li>Repeat for each account you want to manage</li>
            </ol>
          </section>

          {/* Key Features */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Key Features</h2>

            <h3 className="text-lg font-bold text-slate-900 mb-2">AI Content Generation</h3>
            <ul className="space-y-2 text-slate-600 mb-6">
              <li className="flex items-start gap-2"><span className="text-indigo-600 mt-1.5 shrink-0">•</span><strong>Post Generation</strong> — Describe what you want to post and AI creates 3-5 variants</li>
              <li className="flex items-start gap-2"><span className="text-indigo-600 mt-1.5 shrink-0">•</span><strong>Brand Kit</strong> — Store your brand voice, tone, colors, and key phrases — AI uses these to stay on-brand</li>
              <li className="flex items-start gap-2"><span className="text-indigo-600 mt-1.5 shrink-0">•</span><strong>Strategy Engine</strong> — Get content recommendations based on your audience and goals</li>
            </ul>

            <h3 className="text-lg font-bold text-slate-900 mb-2">Content Planning</h3>
            <ul className="space-y-2 text-slate-600 mb-6">
              <li className="flex items-start gap-2"><span className="text-indigo-600 mt-1.5 shrink-0">•</span><strong>Grid Planner</strong> — Visual calendar of your posts — drag & drop to rearrange</li>
              <li className="flex items-start gap-2"><span className="text-indigo-600 mt-1.5 shrink-0">•</span><strong>Scheduling</strong> — Set date and time for each post; auto-publishes when the time comes</li>
              <li className="flex items-start gap-2"><span className="text-indigo-600 mt-1.5 shrink-0">•</span><strong>Bulk Import</strong> — Upload a CSV of post ideas and AI expands them into full posts</li>
            </ul>

            <h3 className="text-lg font-bold text-slate-900 mb-2">Analytics</h3>
            <ul className="space-y-2 text-slate-600">
              <li className="flex items-start gap-2"><span className="text-indigo-600 mt-1.5 shrink-0">•</span><strong>Engagement Metrics</strong> — Track likes, comments, shares, and reach per post</li>
              <li className="flex items-start gap-2"><span className="text-indigo-600 mt-1.5 shrink-0">•</span><strong>Reports</strong> — Weekly/monthly PDF summaries of account performance</li>
              <li className="flex items-start gap-2"><span className="text-indigo-600 mt-1.5 shrink-0">•</span><strong>Best Time Analysis</strong> — AI suggests optimal posting times based on your historical data</li>
            </ul>
          </section>

          {/* Common Tasks */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Common Tasks</h2>

            <h3 className="text-lg font-bold text-slate-900 mb-2">Generate a Post</h3>
            <ol className="space-y-2 text-slate-600 list-decimal list-inside mb-6">
              <li>Click <strong>New Post</strong> from the Dashboard</li>
              <li>Select the social account(s) to post to</li>
              <li>Enter a brief description or prompt (e.g., &quot;Announce our new product launch&quot;)</li>
              <li>Click <strong>Generate</strong> — AI produces 3-5 variants</li>
              <li>Edit the preferred variant or use as-is</li>
              <li>Click <strong>Schedule</strong> and pick a date/time, or <strong>Publish Now</strong></li>
            </ol>

            <h3 className="text-lg font-bold text-slate-900 mb-2">Create a Brand Kit</h3>
            <ol className="space-y-2 text-slate-600 list-decimal list-inside mb-6">
              <li>Navigate to <strong>Brand Kit</strong> in the sidebar</li>
              <li>Click <strong>New Brand Kit</strong></li>
              <li>Enter your brand name, industry, and target audience</li>
              <li>Add brand voice attributes (e.g., professional, witty, educational)</li>
              <li>Upload your logo and set brand colors</li>
              <li>Save — all future AI outputs will follow this brand guide</li>
            </ol>

            <h3 className="text-lg font-bold text-slate-900 mb-2">Run an Audit</h3>
            <ol className="space-y-2 text-slate-600 list-decimal list-inside mb-6">
              <li>Go to <strong>Audit</strong> in the sidebar</li>
              <li>Select the social account to audit</li>
              <li>Click <strong>Run Audit</strong> — AI analyzes your recent 50 posts</li>
              <li>Review the scorecard: engagement rate, posting consistency, sentiment analysis</li>
              <li>Apply the suggested improvements directly from the recommendations panel</li>
            </ol>

            <h3 className="text-lg font-bold text-slate-900 mb-2">Schedule Posts for a Week</h3>
            <ol className="space-y-2 text-slate-600 list-decimal list-inside mb-6">
              <li>Open <strong>Grid Planner</strong> from the sidebar</li>
              <li>Click any time slot or drag a draft post onto the calendar</li>
              <li>Set the post content (generate via AI or write manually)</li>
              <li>Choose the target account and time</li>
              <li>Click <strong>Schedule</strong> — the post will auto-publish at the selected time</li>
              <li>Use the <strong>Auto-Fill Week</strong> button to let AI fill empty slots based on your best posting times</li>
            </ol>

            <h3 className="text-lg font-bold text-slate-900 mb-2">View Analytics Report</h3>
            <ol className="space-y-2 text-slate-600 list-decimal list-inside">
              <li>Navigate to <strong>Reports</strong> from the sidebar</li>
              <li>Select the date range (7, 30, or 90 days)</li>
              <li>Choose the accounts to include</li>
              <li>Click <strong>Generate Report</strong></li>
              <li>View the dashboard — download as PDF if needed</li>
            </ol>
          </section>

          {/* Troubleshooting */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Troubleshooting</h2>
            <Table
              headers={['Issue', 'Solution']}
              rows={[
                ["Post won't publish", 'Check the social account is still connected (Settings → Connected Accounts). Reconnect if needed.'],
                ['AI generation is slow', 'Complex prompts take longer. Try shorter descriptions first.'],
                ['Analytics show no data', 'New accounts need at least 7 days of posting history.'],
                ['Grid Planner not loading', 'Clear browser cache and refresh. Check your internet connection.'],
                ['Drafts disappearing', 'Drafts are saved locally — clear your localStorage only if you intend to lose them.'],
              ]}
            />
          </section>

          {/* Support */}
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Support</h2>
            <ul className="space-y-2 text-slate-600">
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                <strong>Email:</strong> <a href="mailto:sdachary@gmail.com" className="text-indigo-600 hover:underline">sdachary@gmail.com</a>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                <strong>Response time:</strong> Within 24 hours on business days
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600 mt-1.5 shrink-0">•</span>
                <strong>Bug reports:</strong> Include your account email, browser version, and steps to reproduce
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
