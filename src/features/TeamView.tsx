import React from 'react';
import { RESEARCH_TREES_DATA } from '../data/research';
import { SPONSORS_DATA } from '../data/sponsors';
import { ACHIEVEMENTS_DATA } from '../data/achievements';
import { useGameStore } from '../store/gameStore';
import { DriverCard } from '../components/DriverCard';
import { SetupMods, StrategyStyle } from '../engine/types';

export const TeamView: React.FC = () => {
  const state = useGameStore();
  const signed = state.driversMarket.filter((d) => state.signedDriverIds.includes(d.id));

  return (
    <div className="space-y-5">
      <section className="space-y-2.5">
        <h2 className="font-display text-base font-bold text-white uppercase">Drivers ({signed.length}/2)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {signed.map((d) => <DriverCard key={d.id} driver={d} signed onRelease={() => state.releaseOrSellDriver(d.id)} />)}
        </div>
      </section>

      <section className="glass-card rounded-xl p-4 space-y-3 border border-slate-700/60">
        <h3 className="font-display text-sm font-bold text-white uppercase">Setup & Default Strategy</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {(['wing_angle', 'suspension', 'tyre_pressure', 'gear_ratio'] as (keyof SetupMods)[]).map((k) => (
            <div key={k} className="bg-slate-900/70 p-2.5 rounded-lg border border-slate-800">
              <div className="flex justify-between mb-1"><span>{k.replace('_', ' ')}</span><span className="font-display text-neonCyan">{state.setup[k]}</span></div>
              <input type="range" min={-10} max={10} value={state.setup[k]} onChange={(e) => state.updateSetup({ ...state.setup, [k]: Number(e.target.value) })} className="w-full accent-neonRed" />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {(['1stop', '2stop', '3stop', 'aggressive', 'balanced', 'conservative'] as StrategyStyle[]).map((st) => (
            <button key={st} onClick={() => state.setDefaultStrategy(st)} className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase border ${state.defaultStrategy === st ? 'bg-neonCyan/20 border-neonCyan text-neonCyan' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>{st}</button>
          ))}
        </div>
      </section>

      <section className="space-y-2.5">
        <h3 className="font-display text-sm font-bold text-white uppercase">Research ({state.rp} RP)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {RESEARCH_TREES_DATA.map((tree) => {
            const nextNode = tree.nodes.find((n) => !state.unlockedResearchIds.includes(n.id));
            return (
              <div key={tree.id} className="glass-card rounded-xl p-4 space-y-2 border border-slate-700/60">
                <div className="flex justify-between"><span className="font-display text-sm font-bold text-white">{tree.label}</span><span className="text-xs text-neonCyan uppercase">{tree.stat}</span></div>
                {nextNode ? (
                  <button onClick={() => state.unlockResearchNode(tree.id, nextNode.id)} className="w-full py-1.5 rounded-lg bg-neonCyan/20 text-neonCyan border border-neonCyan/40 text-xs font-bold uppercase">
                    {nextNode.name} (+{nextNode.bonus}) · {nextNode.rpCost}RP / ${(nextNode.moneyCost / 1_000_000).toFixed(1)}M
                  </button>
                ) : <div className="text-xs text-emerald-400 font-bold uppercase">Completed</div>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-2.5">
        <h3 className="font-display text-sm font-bold text-white uppercase">Sponsors ({state.activeSponsorIds.length}/3)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SPONSORS_DATA.map((sp) => {
            const active = state.activeSponsorIds.includes(sp.id);
            return (
              <div key={sp.id} className="glass-card rounded-xl p-3.5 border border-slate-700/60 flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-white">{sp.name} <span className="text-[10px] text-neonCyan uppercase">{sp.tier}</span></div>
                  <div className="text-xs text-slate-300">{sp.targetLabel} · +${(sp.rewardMoney / 1_000_000).toFixed(1)}M / -${(sp.penaltyMoney / 1_000_000).toFixed(1)}M (Min Rep {sp.minReputation})</div>
                </div>
                {!active ? (
                  <button disabled={state.reputation < sp.minReputation} onClick={() => state.signSponsor(sp)} className="px-3 py-1.5 rounded-lg bg-emerald-600 disabled:opacity-35 text-xs font-bold text-white uppercase">Sign</button>
                ) : (
                  <button onClick={() => state.exitSponsorEarly(sp)} className="px-2.5 py-1.5 rounded-lg bg-rose-950 text-rose-200 border border-rose-700 text-[11px] font-bold uppercase">Exit</button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-2.5">
        <h3 className="font-display text-sm font-bold text-white uppercase">Achievements ({state.unlockedAchievements.length}/{ACHIEVEMENTS_DATA.length})</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ACHIEVEMENTS_DATA.map((a) => (
            <div key={a.key} className={`glass-card rounded-xl p-3 border ${state.unlockedAchievements.includes(a.key) ? 'border-emerald-500/50' : 'border-slate-800 opacity-75'}`}>
              <div className="flex justify-between text-xs font-bold"><span className="text-white">{a.name}</span><span className={state.unlockedAchievements.includes(a.key) ? 'text-emerald-400' : 'text-slate-400'}>{state.unlockedAchievements.includes(a.key) ? 'UNLOCKED' : 'LOCKED'}</span></div>
              <p className="text-xs text-slate-400">{a.conditionLabel}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
