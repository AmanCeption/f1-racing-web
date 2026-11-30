import React, { useState } from 'react';
import { DifficultyLevel } from '../engine/types';
import { useGameStore } from '../store/gameStore';

export const OnboardingScreen: React.FC = () => {
  const completeOnboarding = useGameStore((s) => s.completeOnboarding);
  const [teamName, setTeamName] = useState('Apex Horizon Racing');
  const [primaryColor, setPrimaryColor] = useState('#ff2a4b');
  const [secondaryColor, setSecondaryColor] = useState('#00e5ff');
  const [logoEmoji, setLogoEmoji] = useState('🏎️');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('pro');

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={(e) => { e.preventDefault(); completeOnboarding({ teamName, primaryColor, secondaryColor, logoEmoji, difficulty }); }} className="glass-card max-w-lg w-full rounded-2xl p-6 space-y-4 border border-slate-700/70">
        <h1 className="font-display text-2xl font-black text-white">F1 RACING MANAGER</h1>
        <p className="text-sm text-slate-300">Start with $100M budget, 30 reputation, Level 1 facilities, and 50 car stats.</p>
        <input type="text" value={teamName} onChange={(e) => setTeamName(e.target.value)} required className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white" />
        <div className="flex gap-2">
          {['🏎️', '⚡', '🔥', '🛡️', '🦅'].map((em) => (
            <button type="button" key={em} onClick={() => setLogoEmoji(em)} className={`h-10 w-10 rounded-lg text-lg border ${logoEmoji === em ? 'border-neonCyan bg-slate-800' : 'border-slate-800 bg-slate-900'}`}>{em}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="h-10 w-full rounded bg-slate-900" />
          <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="h-10 w-full rounded bg-slate-900" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(['rookie', 'pro', 'legend'] as DifficultyLevel[]).map((lvl) => (
            <button type="button" key={lvl} onClick={() => setDifficulty(lvl)} className={`py-2 rounded-lg text-xs font-display uppercase font-bold border ${difficulty === lvl ? 'bg-neonRed/20 border-neonRed text-white' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>{lvl}</button>
          ))}
        </div>
        <button type="submit" className="w-full py-3 rounded-xl font-display font-extrabold uppercase text-white bg-neonRed hover:bg-rose-500">Launch Team</button>
      </form>
    </div>
  );
};
