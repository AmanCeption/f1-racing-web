import React, { useEffect } from 'react';
import { useGameStore, ActiveTab } from './store/gameStore';
import { OnboardingScreen } from './features/OnboardingScreen';
import { DashboardView } from './features/DashboardView';
import { TeamView } from './features/TeamView';
import { RaceView } from './features/RaceView';
import { MarketView } from './features/MarketView';
import { MoreView } from './features/MoreView';
import enDict from './i18n/en.json';
import hiDict from './i18n/hi.json';

export function App() {
  const state = useGameStore();
  const dict = state.locale === 'hi' ? hiDict : enDict;

  useEffect(() => {
    document.documentElement.style.setProperty('--accent-color', state.primaryColor);
    void state.switchSaveSlot(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  if (!state.onboarded) {
    return <OnboardingScreen />;
  }

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'home', label: dict.home },
    { id: 'team', label: dict.team },
    { id: 'race', label: dict.race },
    { id: 'market', label: dict.market },
    { id: 'more', label: dict.more },
  ];

  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-6">
      <header className="sticky top-0 z-20 glass-card border-b border-slate-800 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="h-9 w-9 rounded-lg flex items-center justify-center text-lg shrink-0"
            style={{ backgroundColor: state.primaryColor }}
          >
            {state.logoEmoji}
          </span>
          <div className="truncate">
            <div className="font-display text-xs sm:text-sm font-black tracking-wide text-white truncate">
              {state.teamName}
            </div>
            <div className="text-[11px] text-slate-400">
              {dict.appTitle} · S{state.seasonNumber} R{state.roundIndex + 1}/24
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            if (!state.activeRaceSession) state.startInteractiveRace();
            else state.setActiveTab('race');
          }}
          className="px-4 py-2 rounded-xl font-display text-xs font-extrabold uppercase tracking-wider text-white bg-neonRed hover:bg-rose-500 transition shrink-0 shadow"
        >
          {dict.nextRace}
        </button>
      </header>

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 pt-4 flex gap-5">
        <aside className="hidden md:flex flex-col w-48 shrink-0 gap-1.5">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => state.setActiveTab(item.id)}
              className={`w-full text-left px-4 py-2.5 rounded-xl font-display text-xs font-bold uppercase tracking-wider transition ${
                state.activeTab === item.id ? 'bg-neonRed text-white' : 'glass-card text-slate-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </aside>

        <main className="flex-1 min-w-0">
          {state.activeTab === 'home' && <DashboardView />}
          {state.activeTab === 'team' && <TeamView />}
          {state.activeTab === 'race' && <RaceView />}
          {state.activeTab === 'market' && <MarketView />}
          {state.activeTab === 'more' && <MoreView />}
        </main>
      </div>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 glass-card border-t border-slate-800 grid grid-cols-5">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => state.setActiveTab(item.id)}
            className={`py-2.5 text-[11px] font-display font-bold uppercase ${
              state.activeTab === item.id ? 'text-neonRed border-t-2 border-neonRed' : 'text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;
