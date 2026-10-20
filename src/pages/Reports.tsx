import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Download, ExternalLink, RefreshCw, Loader2, Clock, Trash2, Plus, AlertCircle, X } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import ReportContent from '../components/ReportContent';
import type { AuditData } from './Audit';

interface AuditReport { id: number; created_at: string; data: string; profile: { id: number; handle: string; platform: string } }
interface ScheduledScan { id: number; profile_id: number; handle: string; platform: string; frequency: string; next_run_at: string; active: number }

async function generatePDFFromData(auditData: AuditData, filename: string) {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '800px';
  container.style.background = '#f8fafc';
  container.style.padding = '32px';
  document.body.appendChild(container);

  const root = document.createElement('div');
  root.id = 'pdf-render-root';
  container.appendChild(root);

  const cleanup = () => { document.body.removeChild(container); };

  return new Promise<void>((resolve, reject) => {
    import('react-dom/client').then(({ createRoot }) => {
      const r = createRoot(root);
      r.render(<ReportContent data={auditData} />);
      setTimeout(async () => {
        try {
          const canvas = await html2canvas(root, { scale: 2, useCORS: true, logging: false, backgroundColor: '#f8fafc' });
          const imgData = canvas.toDataURL('image/png');
          const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width / 2, canvas.height / 2] });
          pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2, canvas.height / 2);
          pdf.save(`${filename}.pdf`);
          r.unmount();
          cleanup();
          resolve();
        } catch (e) { r.unmount(); cleanup(); reject(e); }
      }, 800);
    });
  });
}

export default function Reports() {
  const navigate = useNavigate();
  const [reports, setReports] = React.useState<AuditReport[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [downloading, setDownloading] = React.useState<string | null>(null);
  const [rescans, setRescans] = React.useState<Set<string>>(new Set());
  const [scans, setScans] = React.useState<ScheduledScan[]>([]);
  const [profiles, setProfiles] = React.useState<{ id: number; handle: string; platform: string }[]>([]);
  const [selProfile, setSelProfile] = React.useState('');
  const [selFreq, setSelFreq] = React.useState('weekly');
  const [error, setError] = React.useState<string | null>(null);

  const loadReports = React.useCallback(async () => {
    setLoading(true);
    try {
      const p = await apiFetch('/api/v1/profiles');
      setProfiles(p);
      const audits = await Promise.all(p.map(async (profile: { id: number; handle: string; platform: string }) => {
        const res = await apiFetch(`/api/v1/audits/${profile.id}`).catch(() => null);
        const row = res?.data;
        return row ? { ...row, id: row.id as number, data: row.data as string, profile } : null;
      }));
      setReports(audits.filter(Boolean) as AuditReport[]);
      const s = await apiFetch('/api/v1/scheduled-scans').catch(() => ({ data: [] }));
      setScans(s.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { loadReports(); }, [loadReports]);

  const addScan = async () => {
    if (!selProfile) return;
    await apiFetch('/api/v1/scheduled-scans', {
      method: 'POST',
      body: JSON.stringify({ profileId: parseInt(selProfile), frequency: selFreq }),
    });
    setSelProfile(''); setSelFreq('weekly');
    const s = await apiFetch('/api/v1/scheduled-scans');
    setScans(s.data || []);
  };

  const deleteScan = async (id: number) => {
    await apiFetch(`/api/v1/scheduled-scans/${id}`, { method: 'DELETE' });
    setScans(scans.filter(s => s.id !== id));
  };

  const handleDownload = async (profileId: number, handle: string) => {
    setDownloading(String(profileId));
    setError(null);
    try {
      const res = await apiFetch(`/api/v1/audits/${profileId}`);
      const raw = res?.data?.data;
      if (!raw) throw new Error('No audit data found');
      const auditData: AuditData = typeof raw === 'string' ? JSON.parse(raw) : raw;
      await generatePDFFromData(auditData, `social-media-audit-${handle}`);
    } catch (e) {
      console.error('Download failed:', e);
      setError("We couldn't generate that PDF. Please try again.");
    } finally {
      setDownloading(null);
    }
  };

  const handleRescan = async (profileId: number, handle: string, platform: string) => {
    setRescans(s => new Set(s).add(String(profileId)));
    setError(null);
    try {
      const result = await apiFetch('/api/v1/ai/analyze', {
        method: 'POST',
        body: JSON.stringify({ platform, handle, stats: {} }),
      });
      if (!result || Object.keys(result).length === 0) throw new Error('Analysis failed');
      await apiFetch('/api/v1/audits', {
        method: 'POST',
        body: JSON.stringify({ profileId, data: result }),
      });
      await loadReports();
    } catch (e) {
      console.error('Rescan failed:', e);
      setError("We couldn't re-scan that profile. Please try again.");
    } finally {
      setRescans(s => { const n = new Set(s); n.delete(String(profileId)); return n; });
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Analysis Reports</h1>
        <p className="text-slate-500 mt-1">Access and download your previous profile audits and strategies.</p>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-3 text-sm font-medium text-rose-700">
          <AlertCircle size={18} className="shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="p-1 rounded-lg text-rose-400 hover:text-rose-700 hover:bg-rose-100 active:scale-95 transition-all"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-bottom border-slate-200">
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Profile</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Platform</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Date</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              Array(3).fill(0).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td colSpan={4} className="px-6 py-4 h-16 bg-slate-50/50"></td>
                </tr>
              ))
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                  <div className="flex flex-col items-center gap-2">
                    <FileText size={40} className="text-slate-200" />
                    <p>No reports found. Run your first audit to see it here.</p>
                  </div>
                </td>
              </tr>
            ) : (
              reports.map((report) => (
                <tr key={report.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-amber-100 text-amber-600 rounded-lg flex items-center justify-center font-bold text-xs">
                        {report.profile.handle[0].toUpperCase()}
                      </div>
                      <span className="font-bold text-slate-900">@{report.profile.handle}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-600">{report.profile.platform}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-500">
                      {report.created_at ? new Date(report.created_at).toLocaleDateString() : '-'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-1">
                    <button
                      onClick={() => handleRescan(report.profile.id, report.profile.handle, report.profile.platform)}
                      disabled={rescans.has(String(report.profile.id))}
                      className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all disabled:opacity-50"
                      title="Re-scan"
                      aria-label="Re-scan"
                    >
                      {rescans.has(String(report.profile.id)) ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} />}
                    </button>
                    <button
                      onClick={() => handleDownload(report.profile.id, report.profile.handle)}
                      disabled={downloading === String(report.profile.id)}
                      className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all disabled:opacity-50"
                      title="Download PDF"
                      aria-label="Download PDF"
                    >
                      {downloading === String(report.profile.id) ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                    </button>
                    <button
                      onClick={() => navigate(`/audit?profileId=${report.profile.id}`)}
                      className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all"
                      title="View Online"
                      aria-label="View Online"
                    >
                      <ExternalLink size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 space-y-6">
        <div className="flex items-center gap-3">
          <Clock size={24} className="text-amber-600" />
          <h2 className="text-xl font-bold text-slate-900">Scheduled Scans</h2>
        </div>

        {profiles.length > 0 && (
          <div className="flex gap-3 items-end">
            <div className="space-y-1 flex-1">
              <label htmlFor="scan-profile" className="text-xs font-bold text-slate-400 uppercase tracking-wider">Profile</label>
              <select id="scan-profile" value={selProfile} onChange={e => setSelProfile(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                <option value="">Select profile...</option>
                {profiles.map(p => <option key={p.id} value={p.id}>@{p.handle} ({p.platform})</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="scan-frequency" className="text-xs font-bold text-slate-400 uppercase tracking-wider">Frequency</label>
              <select id="scan-frequency" value={selFreq} onChange={e => setSelFreq(e.target.value)} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <button onClick={addScan} disabled={!selProfile} aria-label="Add scheduled scan" className="p-2.5 bg-amber-600 text-white rounded-xl hover:bg-amber-700 disabled:opacity-50 transition-all"><Plus size={20} /></button>
          </div>
        )}

        {scans.length === 0 ? (
          <p className="text-sm text-slate-400">No scheduled scans yet.</p>
        ) : (
          <div className="space-y-2">
            {scans.map(s => (
              <div key={s.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-900 text-sm">@{s.handle}</span>
                  <span className="text-xs text-slate-500 bg-white px-2 py-0.5 rounded capitalize">{s.frequency}</span>
                  <span className="text-xs text-slate-400">Next: {new Date(s.next_run_at).toLocaleDateString()}</span>
                </div>
                <button onClick={() => deleteScan(s.id)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
