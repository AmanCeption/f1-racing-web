import React from 'react';
import { MarketDriver } from '../data/drivers';
export const DriverCard: React.FC<{ driver: MarketDriver; signed: boolean; onSign?: () => void; onBid?: () => void; onRelease?: () => void }> = ({ driver, signed, onSign, onBid, onRelease }) => (
  <div className="glass-card rounded-xl p-4 flex flex-col justify-between gap-3 border border-slate-700/60">
    <div>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span>{driver.flag}</span>
            <span className="font-display text-sm font-bold text-white">{driver.name}</span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">#{driver.number} · {driver.nationality} · Age {driver.age} · Pot {driver.development_potential}</p>
        </div>
        <div className="text-right">
          <div className="font-display text-xl font-extrabold text-neonCyan">{driver.skill}</div>
          <div className="text-[10px] uppercase text-slate-400">OVR</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-3 text-xs bg-slate-900/70 p-2.5 rounded-lg border border-slate-800">
        <div>PACE <strong className="text-white">{driver.skills.pace}</strong></div>
        <div>RCFT <strong className="text-white">{driver.skills.racecraft}</strong></div>
        <div>CONS <strong className="text-white">{driver.skills.consistency}</strong></div>
        <div>WET <strong className="text-white">{driver.skills.wet_weather}</strong></div>
        <div>OVTK <strong className="text-white">{driver.skills.overtaking}</strong></div>
        <div>DEF <strong className="text-white">{driver.skills.defence}</strong></div>
      </div>
    </div>
    <div className="flex items-center justify-between pt-2 border-t border-slate-800">
      <div>
        <span className="text-[11px] text-slate-400 block">Salary</span>
        <span className="font-display text-sm font-bold text-emerald-400">${(driver.base_salary / 1_000_000).toFixed(1)}M</span>
      </div>
      {!signed ? (
        <div className="flex gap-2">
          {onSign && <button onClick={onSign} className="px-3 py-1.5 rounded-lg bg-neonRed hover:bg-rose-500 text-white text-xs font-bold uppercase">Sign</button>}
          {onBid && <button onClick={onBid} className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-neonCyan border border-neonCyan/40 text-xs font-bold uppercase">AI Bid</button>}
        </div>
      ) : (
        onRelease && <button onClick={onRelease} className="px-3 py-1.5 rounded-lg bg-rose-950 text-rose-200 border border-rose-700 text-xs font-bold uppercase">Release</button>
      )}
    </div>
  </div>
);
