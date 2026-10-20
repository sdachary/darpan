import React from 'react';
import { Trash2, Download, Cookie, AlertTriangle, CheckCircle, XCircle, Loader2, Undo2, Clock } from 'lucide-react';
// Loader2 is still used by the export/cancel actions.

const CONSENT_LABELS: Record<string, string> = {
  essential: 'Essential cookies',
  analytics: 'Usage analytics',
  'ai-training': 'AI model training',
  marketing: 'Product emails',
};

const formatConsentName = (feature: string) =>
  CONSENT_LABELS[feature] ?? feature.replace(/-/g, ' ');
import { motion } from 'motion/react';
import { apiFetch } from '../lib/apiClient';

interface ConsentRecord { feature: string; granted: boolean; granted_at?: string; revoked_at?: string }

export default function Settings() {
  const [consents, setConsents] = React.useState<ConsentRecord[]>([]);
  const [consentLoading, setConsentLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [deleteStatus, setDeleteStatus] = React.useState<{ active: boolean; requested_at?: string; scheduled_at?: string } | null>(null);
  const [message, setMessage] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  React.useEffect(() => {
    Promise.all([
      apiFetch('/consent'),
      apiFetch('/account/delete/status'),
    ]).then(([consentData, statusData]) => {
      setConsents(consentData as ConsentRecord[]);
      setDeleteStatus(statusData as { active: boolean; requested_at?: string; scheduled_at?: string } | null);
      setConsentLoading(false);
    }).catch((err) => { console.error('Failed to load consent/delete status:', err); setConsentLoading(false); });
  }, []);

  function toggleConsent(feature: string, current: boolean) {
    apiFetch('/consent', {
      method: 'POST',
      body: JSON.stringify({ feature, granted: !current }),
    }).then(() => {
      setConsents(prev =>
        prev.map(c => (c.feature === feature ? { ...c, granted: !current, revoked_at: current ? new Date().toISOString() : undefined } : c))
      );
    });
  }

  async function handleExport() {
    setExporting(true);
    setMessage(null);
    try {
      const data = await apiFetch('/account/export', { method: 'POST' });
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `darpan-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage({ type: 'success', text: 'Your data has been downloaded.' });
    } catch {
      setMessage({ type: 'error', text: 'Failed to export data. Please try again.' });
    } finally {
      setExporting(false);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    setMessage(null);
    try {
      const result = await apiFetch('/account/delete', { method: 'POST' }) as { message: string };
      setMessage({ type: 'success', text: result.message || 'Deletion request submitted.' });
      setDeleteStatus({ active: true, requested_at: new Date().toISOString(), scheduled_at: '' });
      setShowDeleteConfirm(false);
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to submit deletion request.' });
    } finally {
      setDeleting(false);
    }
  }

  async function cancelDeletion() {
    setCancelling(true);
    setMessage(null);
    try {
      await apiFetch('/account/delete/cancel', { method: 'POST' });
      setMessage({ type: 'success', text: 'Deletion request cancelled. Your account is safe.' });
      setDeleteStatus({ active: false });
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to cancel deletion.' });
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500 mt-1">Manage your account, data, and privacy preferences.</p>
      </div>

      {message && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-4 rounded-xl flex items-center gap-3 text-sm font-medium ${
            message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {message.type === 'success' ? <CheckCircle size={20} /> : <XCircle size={20} />}
          {message.text}
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
              <Cookie size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Consent Preferences</h2>
              <p className="text-sm text-slate-500">Manage your data processing consents</p>
            </div>
          </div>

          {consentLoading ? (
            <div className="space-y-3" aria-busy="true" aria-live="polite">
              <span className="sr-only">Loading consent preferences</span>
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between py-3 px-4 bg-slate-50 rounded-xl animate-pulse">
                  <div className="space-y-2">
                    <div className="h-3.5 w-32 rounded bg-slate-200" />
                    <div className="h-2.5 w-24 rounded bg-slate-200" />
                  </div>
                  <div className="h-6 w-20 rounded-lg bg-slate-200" />
                </div>
              ))}
            </div>
          ) : consents.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">No consent preferences recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {consents.map((c) => (
                <div key={c.feature} className="flex items-center justify-between py-3 px-4 bg-slate-50 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{formatConsentName(c.feature)}</p>
                    <p className="text-xs text-slate-500">
                      {c.granted ? `Granted ${c.granted_at ? new Date(c.granted_at).toLocaleDateString() : ''}` : `Revoked ${c.revoked_at ? new Date(c.revoked_at).toLocaleDateString() : ''}`}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleConsent(c.feature, c.granted)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      c.granted ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                    }`}
                  >
                    {c.granted ? 'Granted' : 'Revoked'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
              <Download size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Download My Data</h2>
              <p className="text-sm text-slate-500">Export all your personal data in JSON format</p>
            </div>
          </div>
          <p className="text-sm text-slate-600 mb-6">
            This includes your profile data, audits, and consent history. The export is generated on demand.
          </p>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="w-full py-3 bg-emerald-600 text-white rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-emerald-700 transition-colors disabled:opacity-50"
          >
            {exporting ? <Loader2 size={20} className="animate-spin" /> : <Download size={20} />}
            {exporting ? 'Exporting...' : 'Export My Data'}
          </button>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className={`bg-white p-6 rounded-2xl shadow-sm border ${deleteStatus?.active ? 'border-amber-200' : 'border-red-200'}`}
      >
        <div className="flex items-center gap-3 mb-6">
          <div className={`p-2.5 ${deleteStatus?.active ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'} rounded-xl`}>
            {deleteStatus?.active ? <Clock size={22} /> : <Trash2 size={22} />}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Delete Account</h2>
            <p className="text-sm text-slate-500">Permanently erase your account and all associated data</p>
          </div>
        </div>

        {deleteStatus?.active ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4">
            <div className="flex items-start gap-3">
              <Clock size={20} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-900">Deletion pending — 30-day cooling period active</p>
                <p className="text-sm text-amber-700 mt-1">
                  Your deletion request was submitted and is in the 30-day cooling period as required by the DPDP Act, 2023.
                  Your data is safe until the period expires. You can cancel this request anytime.
                </p>
                <p className="text-xs text-amber-600 mt-2">
                  Scheduled for permanent deletion: {deleteStatus.scheduled_at ? new Date(deleteStatus.scheduled_at + 'Z').toLocaleDateString() : 'within 30 days'}
                </p>
              </div>
            </div>
            <button
              onClick={cancelDeletion}
              disabled={cancelling}
              className="mt-4 w-full py-2.5 bg-amber-600 text-white rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-amber-700 transition-colors disabled:opacity-50"
            >
              {cancelling ? <Loader2 size={20} className="animate-spin" /> : <Undo2 size={20} />}
              {cancelling ? 'Cancelling...' : 'Cancel Deletion Request'}
            </button>
          </div>
        ) : (
          <>
            <p className="text-sm text-slate-600 mb-6">
              Submitting a deletion request starts a 30-day cooling period as required by the DPDP Act, 2023.
              During this period your data remains intact and you may cancel the request. After 30 days, your account
              and all associated data are permanently erased.
            </p>
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-red-600 active:scale-[0.98] transition-all"
            >
              <Trash2 size={16} />
              Request account deletion
            </button>
          </>
        )}
      </motion.div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-6 rounded-2xl shadow-xl border border-slate-200 max-w-md mx-4"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-red-50 text-red-600 rounded-xl">
                <AlertTriangle size={22} />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Confirm Account Deletion Request</h3>
            </div>
            <p className="text-sm text-slate-600 mb-6">
              This will start a 30-day cooling period as required by the DPDP Act, 2023. Your data will remain intact
              during this period and you may cancel the request anytime. After 30 days, your account and all associated
              data will be permanently erased. Are you sure you want to proceed?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => { setShowDeleteConfirm(false); setDeleting(false); }}
                className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-medium hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleting ? <Loader2 size={20} className="animate-spin" /> : <Trash2 size={20} />}
                {deleting ? 'Deleting...' : 'Delete Forever'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
