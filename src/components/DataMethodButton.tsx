import React from 'react';

interface DataMethodButtonProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  active: boolean;
  onClick: () => void;
}

export default function DataMethodButton({ icon, title, subtitle, active, onClick }: DataMethodButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${
        active ? 'border-amber-600 bg-amber-50/50' : 'border-slate-100 hover:border-slate-200'
      }`}
    >
      {icon}
      <div className="text-left">
        <p className="text-sm font-bold text-slate-900">{title}</p>
        <p className="text-[10px] text-slate-500">{subtitle}</p>
      </div>
    </button>
  );
}