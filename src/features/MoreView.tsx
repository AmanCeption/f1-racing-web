import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { DifficultyLevel } from '../engine/types';

export const MoreView: React.FC = () => {
  const state = useGameStore();
  const [jsonText, setJsonText] = useState('');
  const [msg, setMsg] = useState('');

  return (
    <div className="space-y-4">
      <section className="glass-card rounded-xl p-4 border border-slate-700/60 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-bold text-white uppercase">Daily & Weekly Rewards (Streak: {state.dailyStreak}d)</h2>
          <p className="text-xs text-slate-300">Base $500k + 10 RP, up to 3.5x streak + Day 7 bonus (+$5M, +50 RP, +3 Rep).</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { const r = state.claimDailyReward(); setMsg(`Day ${r.streak}: +$${(r.money / 1_000_000).toFixed(2)}M, +${r.rp} RP`); }} className="px-3.5 py-2 rounded-lg bg-neonRed text-white text-xs font-bold uppercase">Claim Daily</button>
          <button onClick={() => { const r = state.claimWeeklyReward(); setMsg(r.ok ? `+${r.rp} Weekly RP` : 'Already claimed this round'); }} className="px-3.5 py-2 rounded-lg bg-slate-800 text-neonCyan border border-neonCyan/40 text-xs font-bold uppercase">Weekly +50 RP</button>
        </div>
      </section>

      <section className="glass-card rounded-xl p-4 space-y-2 border border-slate-700/60">
        <h3 className="font-display text-sm font-bold text-white uppercase">P1 / P2 / P3 Prediction</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          {(['p1DriverId', 'p2DriverId', 'p3DriverId'] as const).map((f, i) => (
            <select key={f} value={state.prediction[f]} onChange={(e) => state.setPrediction(f === 'p1DriverId' ? e.target.value : state.prediction.p1DriverId, f === 'p2DriverId' ? e.target.value : state.prediction.p2DriverId, f === 'p3DriverId' ? e.target.value : state.prediction.p3DriverId)} className="rounded-lg bg-slate-900 border border-slate-700 p-2 text-white">
              <option value="">Pick P{i + 1}</option>
              {state.driversMarket.slice(0, 12).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card rounded-xl p-4 space-y-1.5 border border-slate-700/60 text-xs">
          <h3 className="font-display uppercase text-neonCyan">Drivers Standings</h3>
          {state.driverStandings.slice(0, 12).map((r, i) => <div key={r.driverId} className="flex justify-between py-1 border-b border-slate-800"><span>{i + 1}. {r.driverName}</span><span className="font-display text-neonCyan">{r.points}</span></div>)}
        </div>
        <div className="glass-card rounded-xl p-4 space-y-1.5 border border-slate-700/60 text-xs">
          <h3 className="font-display uppercase text-amber-300">Constructors Standings</h3>
          {state.constructorStandings.map((r, i) => <div key={r.teamId} className="flex justify-between py-1 border-b border-slate-800"><span>{i + 1}. {r.teamName}</span><span className="font-display text-amber-300">{r.points}</span></div>)}
        </div>
      </section>

      <section className="glass-card rounded-xl p-4 space-y-3 border border-slate-700/60">
        <h3 className="font-display text-sm font-bold text-white uppercase">Saves, Settings & Export/Import</h3>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3].map((sl) => <button key={sl} onClick={() => void state.switchSaveSlot(sl)} className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold uppercase border ${state.slotId === sl ? 'bg-neonRed text-white border-neonRed' : 'bg-slate-900 text-slate-400 border-slate-800'}`}>Slot {sl}</button>)}
          <button onClick={() => state.setSettings({ locale: state.locale === 'en' ? 'hi' : 'en' })} className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-neonCyan uppercase">Lang: {state.locale.toUpperCase()}</button>
          <button onClick={() => { const lvls: DifficultyLevel[] = ['rookie', 'pro', 'legend']; state.setSettings({ difficulty: lvls[(lvls.indexOf(state.difficulty) + 1) % 3] }); }} className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-amber-300 uppercase">Diff: {state.difficulty.toUpperCase()}</button>
          <button onClick={() => { setJsonText(state.exportSaveJson()); setMsg('Exported JSON'); }} className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-emerald-400 uppercase">Export</button>
          <button onClick={() => void state.resetCareer()} className="px-3 py-1.5 rounded-lg bg-rose-950 text-rose-200 border border-rose-700 text-xs font-bold uppercase">Reset</button>
        </div>
        <textarea rows={3} value={jsonText} onChange={(e) => setJsonText(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2 text-xs font-mono text-slate-200" />
        <div className="flex justify-between items-center">
          <button onClick={async () => { const r = await state.importSaveJson(jsonText); setMsg(r.ok ? 'Imported!' : r.error ?? 'Error'); }} className="px-3 py-1.5 rounded-lg bg-neonCyan/20 text-neonCyan border border-neonCyan/40 text-xs font-bold uppercase">Import</button>
          {msg && <span className="text-xs text-emerald-400">{msg}</span>}
        </div>
      </section>
    </div>
  );
};
