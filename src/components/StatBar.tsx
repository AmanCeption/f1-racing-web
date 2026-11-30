import React from 'react';
export const StatBar: React.FC<{ label: string; value: number; max?: number; accentColor?: string }> = ({ label, value, max = 100, accentColor = '#00e5ff' }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-xs uppercase tracking-wider">
      <span className="text-slate-300 font-semibold">{label}</span>
      <span className="font-display text-white font-bold">{value}</span>
    </div>
    <div className="h-2 w-full rounded-full bg-slate-800/90 overflow-hidden border border-slate-700/60">
      <div className="h-full rounded-full transition-all duration-300" style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%`, backgroundColor: accentColor }} />
    </div>
  </div>
);
