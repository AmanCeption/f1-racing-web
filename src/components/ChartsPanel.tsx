import React from 'react';
import { RaceSummary } from '../engine/types';
export const ChartsPanel: React.FC<{ race: RaceSummary }> = ({ race }) => {
  const snaps = race.history.map((s) => ({ lap: s.lap, pos: s.standings.find((x) => x.teamId === 'player_team')?.position ?? 20, tyre: s.standings.find((x) => x.teamId === 'player_team')?.tyre ?? 'medium' }));
  if (!snaps.length) return null;
  const maxPos = Math.max(12, ...snaps.map((s) => s.pos));
  const pts = snaps.map((s, idx) => `${((idx / Math.max(1, snaps.length - 1)) * 360 + 20).toFixed(1)},${(((s.pos - 1) / Math.max(1, maxPos - 1)) * 110 + 15).toFixed(1)}`).join(' ');
  return (
    <div className="glass-card rounded-xl p-4 space-y-3 border border-slate-700/60">
      <div className="font-display text-xs uppercase text-neonCyan">Position & Stint Telemetry</div>
      <svg viewBox="0 0 400 140" className="w-full h-32 bg-slate-950/70 rounded-lg border border-slate-800">
        <polyline fill="none" stroke="#00e5ff" strokeWidth="2.5" points={pts} />
      </svg>
      <div className="flex h-4 w-full rounded overflow-hidden border border-slate-800">
        {snaps.map((s) => <div key={s.lap} className={`flex-1 ${s.tyre === 'soft' ? 'bg-red-500' : s.tyre === 'medium' ? 'bg-yellow-400' : s.tyre === 'hard' ? 'bg-slate-200' : s.tyre === 'intermediate' ? 'bg-emerald-500' : 'bg-blue-500'}`} />)}
      </div>
    </div>
  );
};
