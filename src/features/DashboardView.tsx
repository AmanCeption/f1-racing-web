import React from 'react';
import { CALENDAR_DATA } from '../data/calendar';
import { CarStats } from '../engine/types';
import { Facilities, useGameStore } from '../store/gameStore';
import { StatBar } from '../components/StatBar';
import { getFacilityUpgradeCost } from '../engine/economy';

export const DashboardView: React.FC = () => {
  const state = useGameStore();
  const circuit = CALENDAR_DATA[state.roundIndex] ?? CALENDAR_DATA[0];
  const staffMod = state.getStaffModifier();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass-card rounded-xl p-3.5 border border-slate-700/60"><div className="text-xs text-slate-400 uppercase">Budget</div><div className="font-display text-lg font-extrabold text-emerald-400">${(state.budget / 1_000_000).toFixed(2)}M</div></div>
        <div className="glass-card rounded-xl p-3.5 border border-slate-700/60"><div className="text-xs text-slate-400 uppercase">Reputation</div><div className="font-display text-lg font-extrabold text-neonCyan">{state.reputation} / 100</div></div>
        <div className="glass-card rounded-xl p-3.5 border border-slate-700/60"><div className="text-xs text-slate-400 uppercase">Research Pts</div><div className="font-display text-lg font-extrabold text-amber-300">{state.rp} RP</div></div>
        <div className="glass-card rounded-xl p-3.5 border border-slate-700/60"><div className="text-xs text-slate-400 uppercase">Staff Mod</div><div className="font-display text-lg font-extrabold text-white">{staffMod.toFixed(2)}x</div></div>
      </div>

      <div className="glass-card rounded-xl p-4 border border-slate-700/60 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-display uppercase text-neonRed">Season {state.seasonNumber} · Round {circuit.round}/24</div>
          <h2 className="font-display text-xl font-bold text-white">{circuit.name}</h2>
          <p className="text-xs text-slate-300">{circuit.laps} Laps · Overtake {circuit.overtaking_mod}x · Engine {circuit.engine_mod}x · Tyre {circuit.tyre_stress}x</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => state.runPractice()} className="px-3.5 py-2 rounded-lg bg-slate-800 text-neonCyan border border-neonCyan/40 text-xs font-bold uppercase">Practice</button>
          <button onClick={() => state.runQualifyingSession()} className="px-3.5 py-2 rounded-lg bg-slate-800 text-white border border-slate-600 text-xs font-bold uppercase">Qualify</button>
        </div>
      </div>

      {state.practiceIntel && (
        <div className="glass-card rounded-xl p-3.5 border border-neonCyan/40 text-xs flex flex-wrap items-center justify-between gap-2">
          <span>Practice ({state.practiceIntel.accuracyPct}%): Forecast <strong className="text-neonCyan uppercase">{state.practiceIntel.weatherHint.replace('_', ' ')}</strong></span>
          <button onClick={() => state.updateSetup(state.practiceIntel!.suggestedSetup)} className="px-2.5 py-1 rounded bg-neonCyan/20 text-neonCyan font-bold uppercase">Apply Setup</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card rounded-xl p-4 space-y-3 border border-slate-700/60">
          <div className="font-display text-sm font-bold text-white uppercase">Car Stats</div>
          {(['engine', 'aerodynamics', 'chassis', 'reliability', 'tyre_mgmt', 'pit_crew'] as (keyof CarStats)[]).map((k) => (
            <div key={k} className="flex items-center gap-3">
              <div className="flex-1"><StatBar label={k.replace('_', ' ')} value={state.carStats[k]} accentColor={state.primaryColor} /></div>
              <button onClick={() => state.directUpgradeCarStat(k)} className="px-2.5 py-1 rounded bg-slate-800 text-[11px] font-bold text-emerald-400 border border-slate-700">+2 ($4M)</button>
            </div>
          ))}
        </div>

        <div className="glass-card rounded-xl p-4 space-y-3 border border-slate-700/60">
          <div className="font-display text-sm font-bold text-white uppercase">Facilities</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(['factory', 'wind_tunnel', 'simulator', 'hq'] as (keyof Facilities)[]).map((f) => {
              const lvl = state.facilities[f];
              const cost = getFacilityUpgradeCost(lvl);
              return (
                <div key={f} className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col justify-between gap-2">
                  <div><div className="text-xs font-bold text-white uppercase">{f.replace('_', ' ')}</div><div className="font-display text-sm text-neonCyan">Lv.{lvl}/5</div></div>
                  {cost !== null ? (
                    <button onClick={() => state.upgradeFacility(f)} className="px-2.5 py-1.5 rounded bg-neonRed/20 border border-neonRed/50 text-[11px] font-bold text-white uppercase">Upgrade (${(cost / 1_000_000).toFixed(0)}M)</button>
                  ) : <span className="text-[11px] font-bold text-emerald-400 uppercase">MAX</span>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
