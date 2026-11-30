import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { DriverCard } from '../components/DriverCard';

export const MarketView: React.FC = () => {
  const state = useGameStore();
  const [sub, setSub] = useState<'drivers' | 'staff'>('drivers');
  const [q, setQ] = useState('');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button onClick={() => setSub('drivers')} className={`px-4 py-2 rounded-xl font-display text-xs font-bold uppercase border ${sub === 'drivers' ? 'bg-neonRed text-white border-neonRed' : 'bg-slate-900 text-slate-400 border-slate-800'}`}>Drivers</button>
          <button onClick={() => setSub('staff')} className={`px-4 py-2 rounded-xl font-display text-xs font-bold uppercase border ${sub === 'staff' ? 'bg-neonCyan text-slate-950 border-neonCyan' : 'bg-slate-900 text-slate-400 border-slate-800'}`}>Staff</button>
        </div>
        <input type="text" placeholder="Filter..." value={q} onChange={(e) => setQ(e.target.value)} className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm text-white" />
      </div>

      {sub === 'drivers' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {state.driversMarket.filter((d) => d.name.toLowerCase().includes(q.toLowerCase())).slice(0, 24).map((drv) => {
            const signed = state.signedDriverIds.includes(drv.id);
            return <DriverCard key={drv.id} driver={drv} signed={signed} onSign={!signed && drv.teamId === null ? () => { const r = state.signDriver(drv.id); if (!r.ok && r.reason) alert(r.reason); } : undefined} onBid={!signed ? () => { const r = state.bidAgainstAIForDriver(drv.id); if (!r.ok && r.reason) alert(r.reason); } : undefined} onRelease={signed ? () => state.releaseOrSellDriver(drv.id) : undefined} />;
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {state.staffMarket.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()) || s.role.includes(q.toLowerCase())).slice(0, 24).map((stf) => {
            const hired = state.hiredStaffByRole[stf.role] === stf.id;
            return (
              <div key={stf.id} className="glass-card rounded-xl p-4 border border-slate-700/60 flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-white">{stf.name} <span className="text-xs text-neonCyan font-display">SKL {stf.skill}</span></div>
                  <div className="text-xs text-slate-300 uppercase">{stf.role.replace(/_/g, ' ')} · {stf.specialty}</div>
                  <div className="text-xs text-emerald-400">${(stf.salary / 1_000_000).toFixed(1)}M · {stf.performance_bonus}x</div>
                </div>
                {hired ? <button onClick={() => state.fireStaff(stf.role)} className="px-3 py-1.5 rounded-lg bg-rose-950 text-rose-200 border border-rose-700 text-xs font-bold uppercase">Release</button>
                  : <button onClick={() => { const r = state.hireStaff(stf.id); if (!r.ok && r.reason) alert(r.reason); }} className="px-3 py-1.5 rounded-lg bg-neonCyan/20 text-neonCyan border border-neonCyan/40 text-xs font-bold uppercase">Hire</button>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
