import { BarChart3, CheckCircle2, AlertCircle, Zap, Calendar, Video, Layout, Palette } from 'lucide-react';
import type { AuditData } from '../pages/Audit';

const BADGE = { emerald: 'bg-emerald-50 border-emerald-100 text-emerald-700', rose: 'bg-rose-50 border-rose-100 text-rose-700', amber: 'bg-amber-50 border-amber-100 text-amber-700' } as const;
const DOT = { emerald: 'bg-emerald-500', rose: 'bg-rose-500', amber: 'bg-amber-500' } as const;

export default function ReportContent({ data }: { data: AuditData }) {
  const sections = [
    { label: 'Strengths', color: 'emerald' as const, items: data.audit.strengths, icon: <CheckCircle2 size={18} /> },
    { label: 'Weaknesses', color: 'rose' as const, items: data.audit.weaknesses, icon: <AlertCircle size={18} /> },
    { label: 'Opportunities', color: 'amber' as const, items: data.audit.opportunities, icon: <Zap size={18} /> },
  ];

  return (
    <div className="space-y-12">
      <section id="audit" className="space-y-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-100 rounded-lg text-amber-600"><BarChart3 size={24} /></div>
          <h2 className="text-2xl font-bold text-slate-900">Profile Audit</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white p-8 rounded-2xl shadow-sm border border-slate-200 space-y-6">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Positioning Analysis</h3>
              <p className="text-slate-700 leading-relaxed">{data.audit.positioning}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Content Pillars</h3>
                <div className="flex flex-wrap gap-2">
                  {data.audit.contentPillars.map((p, i) => (
                    <span key={i} className="px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-xs font-bold">{p}</span>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Best Format</h3>
                <p className="text-slate-900 font-bold">{data.audit.bestFormat}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 space-y-6">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Bio Optimization</h3>
            <div className="space-y-4">
              {(['professional', 'authority', 'conversion'] as const).map(k => (
                <div key={k} className="space-y-1">
                  <span className="text-[10px] font-bold text-amber-600 uppercase">{k}</span>
                  <p className="text-xs text-slate-700 italic p-3 bg-slate-50 rounded-xl border border-slate-100">"{data.bioOptimizations[k]}"</p>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {sections.map(s => (
            <div key={s.label} className={`${BADGE[s.color]} p-6 rounded-2xl border space-y-3`}>
              <h3 className={`text-sm font-bold flex items-center gap-2`}>{s.icon} {s.label}</h3>
              <ul className="space-y-2">
                {s.items.map((item, i) => (
                  <li key={i} className="text-xs text-slate-700 flex items-start gap-2">
                    <div className={`w-1 h-1 rounded-full ${DOT[s.color]} mt-1.5 shrink-0`} />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="strategy" className="space-y-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-100 rounded-lg text-amber-600"><Zap size={24} /></div>
          <h2 className="text-2xl font-bold text-slate-900">Content Strategy</h2>
        </div>
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
            <Calendar className="text-amber-600" size={20} />
            30-Day Posting Calendar
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4">
            {data.strategy.calendar30Day.map(day => (
              <div key={day.day} className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-400">DAY {day.day}</span>
                  <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase ${
                    day.type.toLowerCase().includes('reel') ? 'bg-pink-100 text-pink-600' :
                    day.type.toLowerCase().includes('carousel') ? 'bg-blue-100 text-blue-600' :
                    'bg-slate-200 text-slate-600'
                  }`}>{day.type}</span>
                </div>
                <p className="text-[10px] font-medium text-slate-700 line-clamp-3">{day.topic}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 space-y-6">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2"><Video className="text-pink-600" size={20} /> Reel Concepts</h3>
            <div className="space-y-4">
              {data.strategy.reelConcepts.map((reel, i) => (
                <div key={i} className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                  <h4 className="text-sm font-bold text-slate-900">{reel.title}</h4>
                  <p className="text-xs text-amber-600 font-bold">Hook: {reel.hook}</p>
                  <p className="text-[10px] text-slate-500">{reel.visual}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 space-y-6">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2"><Layout className="text-blue-600" size={20} /> Carousel Frameworks</h3>
            <div className="space-y-3">
              {data.strategy.carouselFrameworks.map((cf, i) => (
                <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 flex items-center gap-3">
                  <div className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-400">{i+1}</div>
                  {cf}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="grid" className="space-y-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-pink-100 rounded-lg text-pink-600"><Layout size={24} /></div>
          <h2 className="text-2xl font-bold text-slate-900">Instagram Grid Visual Plan</h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {data.gridPlans.map((plan, pi) => (
            <div key={pi} className="space-y-4">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest text-center">{plan.name}</h3>
              <div className="grid grid-cols-3 gap-1 bg-slate-200 p-1 rounded-xl">
                {plan.posts.map((post, i) => (
                  <div key={i} className="aspect-square bg-white rounded-sm overflow-hidden relative" style={{ backgroundColor: post.colorStyle }}>
                    <div className="flex flex-col items-center justify-center h-full p-2 text-center">
                      <span className="text-[8px] font-bold uppercase opacity-30 mb-1">{post.type}</span>
                      <p className="text-[9px] font-bold leading-tight">{post.headline}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="brand-kit" className="space-y-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600"><Palette size={24} /></div>
          <h2 className="text-2xl font-bold text-slate-900">Brand Kit Generator</h2>
        </div>
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="space-y-8">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Brand Positioning</h3>
              <p className="text-slate-700 text-sm leading-relaxed">{data.brandKit.positioning}</p>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2"><h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Mission</h3><p className="text-xs text-slate-600">{data.brandKit.mission}</p></div>
              <div className="space-y-2"><h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Vision</h3><p className="text-xs text-slate-600">{data.brandKit.vision}</p></div>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Tone of Voice</h3>
              <p className="text-sm font-bold text-slate-900">{data.brandKit.tone}</p>
            </div>
          </div>
          <div className="space-y-8">
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Color Palette</h3>
              <div className="flex gap-4">
                {data.brandKit.colors.map((color, i) => (
                  <div key={i} className="space-y-2">
                    <div className="w-16 h-16 rounded-2xl shadow-inner border border-black/5" style={{ backgroundColor: color }} />
                    <p className="text-[10px] font-bold text-slate-400 text-center uppercase tracking-tighter">{color}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Typography</h3>
              {data.brandKit.fonts.map((font, i) => (
                <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-lg font-bold text-slate-900" style={{ fontFamily: font }}>{font}</p>
                  <p className="text-[10px] text-slate-400">The quick brown fox jumps over the lazy dog</p>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Visual Direction</h3>
              <p className="text-xs text-slate-600 italic leading-relaxed">"{data.brandKit.visualDirection}"</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Hashtag Bank</h3>
            <div className="flex flex-wrap gap-2">
              {data.brandKit.hashtags.map((tag, i) => (
                <span key={i} className="text-xs text-amber-600 font-medium">#{tag.replace('#', '')}</span>
              ))}
            </div>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Brand Keywords</h3>
            <div className="flex flex-wrap gap-2">
              {data.brandKit.keywords.map((word, i) => (
                <span key={i} className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold uppercase tracking-wider">{word}</span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
