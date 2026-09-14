import React from 'react';
import { Upload, AlertCircle, Zap, Loader2, Download, Link as LinkIcon, FileText, Camera, ThumbsUp, Briefcase, Video as YoutubeIcon, AtSign, MessageCircle, Ghost } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useSearchParams } from 'react-router-dom';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { apiFetch } from '../lib/apiClient';
import ReportContent from '../components/ReportContent';

export interface AuditData {
  audit: { positioning: string; contentPillars: string[]; postingFrequency: string; engagementAnalysis: string; bestFormat: string; captionStyle: string; ctaQuality: string; hashtagStrategy: string; visualConsistency: string; strengths: string[]; weaknesses: string[]; opportunities: string[] };
  bioOptimizations: { professional: string; authority: string; conversion: string };
  strategy: { contentIdeas: string[]; reelConcepts: { title: string; hook: string; visual: string }[]; carouselFrameworks: string[]; hookTemplates: string[]; ctaSuggestions: string[]; calendar30Day: { day: number; topic: string; type: string }[] };
  adaptation: { platform: string; strategy: string; format: string }[];
  gridPlans: { name: string; posts: { type: string; headline: string; visualTheme: string; colorStyle: string; layout: string }[] }[];
  brandKit: { positioning: string; mission: string; vision: string; tone: string; colors: string[]; fonts: string[]; visualDirection: string; moodboard: string; hashtags: string[]; keywords: string[] };
}

async function analyzeProfile(platform: string, handle: string, stats: Record<string, unknown>): Promise<AuditData> {
  return apiFetch('/api/v1/ai/analyze', { method: 'POST', body: JSON.stringify({ platform, handle, stats }) });
}

async function generatePDF(elementId: string, filename: string) {
  const element = document.getElementById(elementId);
  if (!element) return;
  const canvas = await html2canvas(element, { scale: 2, useCORS: true, logging: false, backgroundColor: '#f8fafc' });
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width / 2, canvas.height / 2] });
  pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2, canvas.height / 2);
  pdf.save(`${filename}.pdf`);
}

const PLATFORMS = [
  { name: 'Instagram', icon: Camera, color: 'text-pink-600' },
  { name: 'Facebook', icon: ThumbsUp, color: 'text-blue-600' },
  { name: 'LinkedIn', icon: Briefcase, color: 'text-blue-700' },
  { name: 'YouTube', icon: YoutubeIcon, color: 'text-red-600' },
  { name: 'TikTok', icon: Ghost, color: 'text-slate-800' },
  { name: 'Reddit', icon: MessageCircle, color: 'text-orange-600' },
  { name: 'X', icon: AtSign, color: 'text-slate-900' },
  { name: 'Snapchat', icon: Ghost, color: 'text-yellow-500' },
];

export default function Audit() {
  const [searchParams] = useSearchParams();
  const profileId = searchParams.get('id');

  const [step, setStep] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [formData, setFormData] = React.useState({
    platform: 'Instagram',
    profileUrl: '',
    dataMethod: 'manual', // 'manual', 'csv', 'oauth'
    handle: '',
    bio: '',
    followers: '',
    following: '',
    totalPosts: '',
    engagementRate: '',
    lastCaptions: '',
    avgLikes: '',
    avgComments: '',
    reelViews: '',
  });
  const [auditResult, setAuditResult] = React.useState<AuditData>({} as AuditData);

  React.useEffect(() => {
    if (profileId) {
      setLoading(true);
      apiFetch(`/api/v1/audits/${profileId}`)
        .then(data => {
          if (data && data.data) {
            setAuditResult(JSON.parse(data.data));
            setStep(2);
          }
          setLoading(false);
        })
        .catch(err => {
          console.error('Failed to load audit:', err);
          setLoading(false);
        });
    }
  }, [profileId]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      alert('CSV Uploaded: ' + file.name + '. Data will be parsed and filled.');
      // In a real app, parse CSV here
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      const profileData = await       apiFetch('/api/v1/profiles', {
        method: 'POST',
        body: JSON.stringify({
          platform: formData.platform,
          handle: formData.handle,
          profile_url: formData.profileUrl,
          followers: parseInt(formData.followers) || 0,
          following: parseInt(formData.following) || 0,
          total_posts: parseInt(formData.totalPosts) || 0,
          engagement_rate: parseFloat(formData.engagementRate) || 0,
        })
      });
      
      const result = await analyzeProfile(formData.platform, formData.handle, formData);
      if (!result || Object.keys(result).length === 0) {
        throw new Error('AI Analysis failed. Please check your API key and try again.');
      }
      setAuditResult(result);

      await apiFetch('/api/v1/audits', {
        method: 'POST',
        body: JSON.stringify({
          profileId: profileData.id,
          data: result
        })
      });

      setStep(2);
    } catch (error: unknown) {
      console.error('Analysis failed:', error);
      setError(error instanceof Error ? error.message : 'An unexpected error occurred during analysis.');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setTimeout(async () => {
      await generatePDF('audit-report', 'social-media-audit');
      setExporting(false);
    }, 500);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="text-center md:text-left space-y-2">
          <h1 className="text-3xl font-bold text-slate-900">Social Media Manager AI</h1>
          <p className="text-slate-500">Your AI-powered growth strategist and brand consultant.</p>
        </div>
        {step === 2 && (
          <button 
            onClick={handleExport}
            disabled={exporting}
            className="bg-amber-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-amber-700 disabled:opacity-50 transition-all shadow-lg shadow-amber-100"
          >
            {exporting ? <Loader2 className="animate-spin" size={20} /> : <Download size={20} />}
            {exporting ? 'Exporting...' : 'Export PDF'}
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.div 
            key="form"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200"
          >
            <form onSubmit={handleAnalyze} className="space-y-8">
              {/* Platform Selection */}
              <div className="space-y-4">
                <span className="text-sm font-bold text-slate-700 uppercase tracking-wider block">1. Select Platform</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {PLATFORMS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setFormData({ ...formData, platform: p.name })}
                      className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                        formData.platform === p.name 
                          ? 'border-amber-600 bg-amber-50/50' 
                          : 'border-slate-100 hover:border-slate-200'
                      }`}
                    >
                      <p.icon className={p.color} size={24} />
                      <span className="text-xs font-bold text-slate-700">{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Profile URL */}
              <div className="space-y-4">
                <label htmlFor="audit-url" className="text-sm font-bold text-slate-700 uppercase tracking-wider">2. Profile URL</label>
                <div className="relative">
                  <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input 
                    id="audit-url"
                    type="url"
                    required
                    placeholder={`https://www.${formData.platform.toLowerCase()}.com/username`}
                    className="w-full p-4 pl-12 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                    value={formData.profileUrl}
                    onChange={(e) => setFormData({...formData, profileUrl: e.target.value})}
                  />
                </div>
              </div>

              {/* Data Method */}
              <div className="space-y-4">
                <span className="text-sm font-bold text-slate-700 uppercase tracking-wider block">3. Choose Data Method</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, dataMethod: 'oauth' })}
                    className={`p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${
                      formData.dataMethod === 'oauth' 
                        ? 'border-amber-600 bg-amber-50/50' 
                        : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <Zap className="text-amber-500" size={20} />
                    <div className="text-left">
                      <p className="text-sm font-bold text-slate-900">OAuth Login</p>
                      <p className="text-[10px] text-slate-500">Fast & Secure (API)</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, dataMethod: 'csv' })}
                    className={`p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${
                      formData.dataMethod === 'csv' 
                        ? 'border-amber-600 bg-amber-50/50' 
                        : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <Upload className="text-amber-600" size={20} />
                    <div className="text-left">
                      <p className="text-sm font-bold text-slate-900">Upload CSV</p>
                      <p className="text-[10px] text-slate-500">Insights Export</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, dataMethod: 'manual' })}
                    className={`p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${
                      formData.dataMethod === 'manual' 
                        ? 'border-amber-600 bg-amber-50/50' 
                        : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <FileText className="text-emerald-600" size={20} />
                    <div className="text-left">
                      <p className="text-sm font-bold text-slate-900">Manual Entry</p>
                      <p className="text-[10px] text-slate-500">Fill form fields</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Conditional Forms */}
              <AnimatePresence mode="wait">
                {formData.dataMethod === 'manual' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100"
                  >
                    <div className="space-y-2">
                      <label htmlFor="audit-handle" className="text-sm font-bold text-slate-700">Handle / Username</label>
                      <input 
                        id="audit-handle"
                        type="text"
                        required
                        placeholder="username"
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                        value={formData.handle}
                        onChange={(e) => setFormData({...formData, handle: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="audit-followers" className="text-sm font-bold text-slate-700">Followers</label>
                      <input 
                        id="audit-followers"
                        type="number"
                        required
                        placeholder="e.g. 12500"
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                        value={formData.followers}
                        onChange={(e) => setFormData({...formData, followers: e.target.value})}
                      />
                    </div>
                    <div className="md:col-span-2 space-y-2">
                      <label htmlFor="audit-bio" className="text-sm font-bold text-slate-700">Current Bio</label>
                      <textarea 
                        id="audit-bio"
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none transition-all h-24 resize-none"
                        value={formData.bio}
                        onChange={(e) => setFormData({...formData, bio: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="audit-likes" className="text-sm font-bold text-slate-700">Avg. Likes</label>
                      <input 
                        id="audit-likes"
                        type="number"
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                        value={formData.avgLikes}
                        onChange={(e) => setFormData({...formData, avgLikes: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="audit-comments" className="text-sm font-bold text-slate-700">Avg. Comments</label>
                      <input 
                        id="audit-comments"
                        type="number"
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                        value={formData.avgComments}
                        onChange={(e) => setFormData({...formData, avgComments: e.target.value})}
                      />
                    </div>
                  </motion.div>
                )}

                {formData.dataMethod === 'csv' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="pt-4 border-t border-slate-100"
                  >
                    <div className="p-8 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-4 bg-slate-50">
                      <Upload className="text-slate-400" size={48} />
                      <div className="text-center">
                        <p className="font-bold text-slate-900">Drop your {formData.platform} Insights CSV here</p>
                        <p className="text-sm text-slate-500">or click to browse files</p>
                      </div>
                      <input type="file" accept=".csv" className="hidden" id="csv-upload" onChange={handleFileUpload} />
                      <label htmlFor="csv-upload" className="px-6 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold cursor-pointer hover:bg-slate-100 transition-all">
                        Select File
                      </label>
                    </div>
                  </motion.div>
                )}

                {formData.dataMethod === 'oauth' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="pt-4 border-t border-slate-100"
                  >
                    <div className="p-8 bg-slate-900 rounded-2xl flex flex-col items-center justify-center gap-6 text-white">
                      <div className="flex items-center gap-4">
                        {React.createElement(PLATFORMS.find(p => p.name === formData.platform)?.icon || Camera, { size: 40 })}
                        <div className="h-8 w-[1px] bg-white/20" />
                        <Zap className="text-amber-400" size={40} />
                      </div>
                      <div className="text-center space-y-2">
                        <h3 className="text-xl font-bold">Connect your {formData.platform} Account</h3>
                        <p className="text-slate-400 text-sm max-w-md">We'll use official APIs to fetch your latest performance data securely. No password required.</p>
                      </div>
                      <button type="button" className="px-8 py-3 bg-white text-slate-900 rounded-xl font-bold hover:bg-slate-100 transition-all flex items-center gap-2">
                        Login with {formData.platform}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="pt-6">
                {error && (
                  <div className="mb-4 p-4 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-3 text-rose-600 text-sm font-medium">
                    <AlertCircle size={18} />
                    {error}
                  </div>
                )}
                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-amber-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-amber-700 disabled:opacity-50 transition-all shadow-lg shadow-amber-100"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      AI Analyst is working...
                    </>
                  ) : (
                    <>
                      <Zap size={20} />
                      Run Full AI Analysis
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="results"
            id="audit-report"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-12"
          >
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide sticky top-0 bg-slate-50 z-10 py-4">
              {['Audit', 'Strategy', 'Grid', 'Brand Kit'].map((tab) => (
                <button key={tab} className="px-6 py-2 bg-white border border-slate-200 rounded-full text-sm font-bold text-slate-600 hover:bg-slate-100 whitespace-nowrap shadow-sm"
                  onClick={() => document.getElementById(tab.toLowerCase().replace(' ', '-'))?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                >{tab}</button>
              ))}
            </div>
            <ReportContent data={auditResult} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
