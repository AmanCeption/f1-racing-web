import React, { useEffect, useState } from 'react';
import { CALENDAR_DATA } from '../data/calendar';
import { useGameStore } from '../store/gameStore';
import { TrackMap } from '../components/TrackMap';
import { TimingTower } from '../components/TimingTower';
import { ChartsPanel } from '../components/ChartsPanel';
import { PaceMode, TyreCompound } from '../engine/types';

export const RaceView: React.FC = () => {
  const state = useGameStore();
  const circuit = CALENDAR_DATA[state.roundIndex] ?? CALENDAR_DATA[0];
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(320);
  const [pace, setPace] = useState<PaceMode>('normal');
  const [tyre, setTyre] = useState<TyreCompound>('medium');

  const session = state.activeRaceSession;
  const history = session ? session.getHistory() : state.lastRace?.history ?? [];
  const snap = history[Math.max(0, Math.min(history.length - 1, state.liveLapIndex))];

  useEffect(() => {
    if (!playing || !session || session.isFinished()) { setPlaying(false); return; }
    const t = window.setTimeout(() => state.stepRaceLap(), speedMs);
    return () => window.clearTimeout(t);
  }, [playing, session, state.liveLapIndex, speedMs, state]);

  const playerCars = session ? session.cars.filter((c) => c.isPlayer && !c.dnf) : [];

  return (
    <div className="space-y-4">
      {snap ? (
        <>
          <div className="glass-card rounded-xl p-3.5 border border-slate-700/60 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-display text-xs uppercase text-neonCyan mr-2">Lap {snap.lap}/{circuit.laps}</span>
              <span className="text-xs uppercase px-2 py-0.5 rounded bg-slate-800 text-white">{snap.weather.replace('_', ' ')}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {session && !session.isFinished() ? (
                <>
                  <button onClick={() => setPlaying((p) => !p)} className="px-3 py-1.5 rounded bg-neonCyan text-slate-950 text-xs font-bold uppercase">{playing ? 'Pause' : 'Play'}</button>
                  <button onClick={() => state.stepRaceLap()} className="px-2.5 py-1.5 rounded bg-slate-800 text-white text-xs font-bold uppercase">+1 Lap</button>
                  {[['1x', 500], ['2x', 260], ['4x', 130], ['8x', 60]].map(([l, ms]) => (
                    <button key={String(l)} onClick={() => setSpeedMs(Number(ms))} className={`px-2 py-1.5 rounded text-xs font-bold ${speedMs === ms ? 'bg-neonRed text-white' : 'bg-slate-900 text-slate-400'}`}>{l}</button>
                  ))}
                  <button onClick={() => state.finishFullRaceNow()} className="px-2.5 py-1.5 rounded bg-slate-800 text-amber-300 text-xs font-bold uppercase">Skip End</button>
                </>
              ) : <span className="text-xs font-display text-emerald-400 uppercase">Finished</span>}
            </div>
          </div>

          {session && !session.isFinished() && playerCars.length > 0 && (
            <div className="glass-card rounded-xl p-3.5 border border-neonRed/40 space-y-2">
              <div className="font-display text-xs uppercase text-neonRed">Pit Wall</div>
              <div className="flex flex-wrap gap-2 text-xs">
                {(['push', 'normal', 'conserve'] as PaceMode[]).map((pm) => <button key={pm} onClick={() => setPace(pm)} className={`px-2.5 py-1 rounded uppercase font-bold ${pace === pm ? 'bg-neonCyan text-slate-950' : 'bg-slate-900 text-slate-300'}`}>Pace: {pm}</button>)}
                {(['soft', 'medium', 'hard', 'intermediate', 'wet'] as TyreCompound[]).map((ty) => <button key={ty} onClick={() => setTyre(ty)} className={`px-2.5 py-1 rounded uppercase font-bold ${tyre === ty ? 'bg-neonRed text-white' : 'bg-slate-900 text-slate-300'}`}>Tyre: {ty}</button>)}
              </div>
              <div className="flex flex-wrap gap-2">
                {playerCars.map((pc) => <button key={pc.id} onClick={() => state.stepRaceLap([{ carId: pc.id, boxNow: true, nextTyre: tyre, paceMode: pace }])} className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold uppercase border border-slate-600">Box {pc.driverName} ({tyre.toUpperCase()})</button>)}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <TrackMap standings={snap.standings} primaryColor={state.primaryColor} />
            <TimingTower standings={snap.standings} />
          </div>
          {state.lastRace && <ChartsPanel race={state.lastRace} />}
        </>
      ) : (
        <div className="glass-card rounded-xl p-6 text-center space-y-3 border border-slate-700/60">
          <div className="font-display text-lg font-bold text-white">{circuit.name}</div>
          <button onClick={() => state.startInteractiveRace()} className="px-4 py-2 rounded-xl bg-neonRed text-white text-xs font-bold uppercase">Start Race</button>
        </div>
      )}
    </div>
  );
};
