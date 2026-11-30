import React from 'react';
import { LapCarSnapshot } from '../engine/types';
import { TyreIcon } from './TyreIcon';
export const TimingTower: React.FC<{ standings: readonly LapCarSnapshot[] }> = ({ standings }) => (
  <div className="glass-card rounded-xl overflow-hidden border border-slate-700/60">
    <div className="px-3 py-2 bg-slate-900/90 border-b border-slate-800 flex justify-between text-xs font-display uppercase text-slate-300">
      <span>Timing Tower</span>
      <span>Gap · Tyre · Pit</span>
    </div>
    <div className="divide-y divide-slate-800/70 max-h-80 overflow-y-auto">
      {standings.map((row) => (
        <div key={row.carId} className={`px-3 py-2 flex items-center justify-between text-xs sm:text-sm ${row.teamId === 'player_team' ? 'bg-neonRed/15 border-l-2 border-neonRed' : ''}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-display font-bold w-6 text-slate-300">P{row.position}</span>
            <span className="font-bold text-white truncate">{row.driverName}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-xs text-slate-300 w-14 text-right">{row.dnf ? 'DNF' : row.position === 1 ? 'LDR' : `+${row.gapToLeader.toFixed(1)}s`}</span>
            <TyreIcon compound={row.tyre} age={row.tyre_age} />
            <span className="text-[11px] text-slate-400 w-6 text-right">{row.pit_stops_done}P</span>
          </div>
        </div>
      ))}
    </div>
  </div>
);
