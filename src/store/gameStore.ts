import { create } from 'zustand';
import { AI_TEAMS_DATA } from '../data/aiTeams';
import { CALENDAR_DATA } from '../data/calendar';
import { INITIAL_MARKET_DRIVERS, MarketDriver } from '../data/drivers';
import { INITIAL_MARKET_STAFF, StaffMember } from '../data/staff';
import { RESEARCH_TREES_DATA } from '../data/research';
import { SPONSORS_DATA } from '../data/sponsors';
import {
  applyBudgetDelta, computeDailyReward, computeWeeklyReward,
  evaluateSponsorAfterRace, getFacilityUpgradeCost, SponsorContract,
} from '../engine/economy';
import { combineStaffBonuses } from '../engine/balance';
import { simulateQualifying } from '../engine/quali';
import { RaceSession, rollWeather } from '../engine/race';
import { createRNG } from '../engine/rng';
import { ConstructorStandingRow, DriverStandingRow, SeasonTracker } from '../engine/season';
import { CarEntry, CarStats, DifficultyLevel, PaceMode, QualiResult, RaceSummary, SetupMods, StaffRole, StrategyStyle, TyreCompound, WeatherCondition } from '../engine/types';
import { defaultRepository } from '../repository/gameRepository';

export type ActiveTab = 'home' | 'team' | 'race' | 'market' | 'more';
export interface Facilities { factory: number; wind_tunnel: number; simulator: number; hq: number; }
export interface HallOfFameEntry { season: number; constructorChampion: string; driverChampion: string; playerPoints: number; }

export interface CareerSaveState {
  slotId: number; onboarded: boolean; teamName: string; primaryColor: string; secondaryColor: string;
  logoEmoji: string; difficulty: DifficultyLevel; locale: 'en' | 'hi'; soundEnabled: boolean;
  hapticsEnabled: boolean; tutorialDone: boolean; budget: number; reputation: number; rp: number;
  seasonNumber: number; roundIndex: number; seed: number; carStats: CarStats; facilities: Facilities;
  setup: SetupMods; defaultStrategy: StrategyStyle;
  practiceIntel: { circuitId: string; weatherHint: WeatherCondition; suggestedSetup: SetupMods; accuracyPct: number } | null;
  driversMarket: MarketDriver[]; signedDriverIds: string[]; listedDriverIds: string[];
  staffMarket: StaffMember[]; hiredStaffByRole: Record<StaffRole, string | null>;
  unlockedResearchIds: string[]; activeSponsorIds: string[]; seasonSignedSponsorIds: string[];
  unlockedAchievements: string[]; consecutiveWins: number; fastestLapCount: number;
  prediction: { p1DriverId: string; p2DriverId: string; p3DriverId: string; lastScore: number | null };
  dailyStreak: number; lastDailyClaimMs: number | null; weeklyRpClaimedForRound: number;
  lastQuali: QualiResult | null; lastRace: RaceSummary | null;
  driverStandings: DriverStandingRow[]; constructorStandings: ConstructorStandingRow[];
  hallOfFame: HallOfFameEntry[]; news: string[];
}

function buildInitialStandings() {
  const tracker = new SeasonTracker();
  for (const t of AI_TEAMS_DATA) {
    tracker.constructors.set(t.id, { teamId: t.id, teamName: t.name, tier: t.tier, points: 0, wins: 0 });
    for (const d of t.drivers) {
      tracker.drivers.set(d.id, { driverId: d.id, driverName: d.name, teamId: t.id, teamName: t.name, tier: t.tier, points: 0, wins: 0, podiums: 0, fastestLaps: 0 });
    }
  }
  return { dRows: tracker.getDriverStandings(), cRows: tracker.getConstructorStandings() };
}

export function createFreshCareer(slotId = 1, difficulty: DifficultyLevel = 'pro'): CareerSaveState {
  const { dRows, cRows } = buildInitialStandings();
  return {
    slotId, onboarded: false, teamName: 'Apex Horizon Racing', primaryColor: '#ff2a4b', secondaryColor: '#00e5ff',
    logoEmoji: '🏎️', difficulty, locale: 'en', soundEnabled: false, hapticsEnabled: true, tutorialDone: false,
    budget: 100_000_000, reputation: 30, rp: 0, seasonNumber: 1, roundIndex: 0, seed: 100_001 + slotId * 997,
    carStats: { engine: 50, aerodynamics: 50, chassis: 50, reliability: 50, tyre_mgmt: 50, pit_crew: 50 },
    facilities: { factory: 1, wind_tunnel: 1, simulator: 1, hq: 1 },
    setup: { wing_angle: 0, suspension: 0, tyre_pressure: 0, gear_ratio: 0 },
    defaultStrategy: 'balanced', practiceIntel: null,
    driversMarket: INITIAL_MARKET_DRIVERS.map((d) => ({ ...d, skills: { ...d.skills } })),
    signedDriverIds: [], listedDriverIds: [],
    staffMarket: INITIAL_MARKET_STAFF.map((s) => ({ ...s })),
    hiredStaffByRole: { team_principal: null, technical_director: null, head_of_strategy: null, chief_race_engineer: null },
    unlockedResearchIds: [], activeSponsorIds: [], seasonSignedSponsorIds: [], unlockedAchievements: [],
    consecutiveWins: 0, fastestLapCount: 0,
    prediction: { p1DriverId: '', p2DriverId: '', p3DriverId: '', lastScore: null },
    dailyStreak: 0, lastDailyClaimMs: null, weeklyRpClaimedForRound: -1,
    lastQuali: null, lastRace: null, driverStandings: dRows, constructorStandings: cRows, hallOfFame: [],
    news: ['Welcome to F1 Racing Manager! Sign 2 drivers and prepare for Round 1.'],
  };
}

export interface GameStore extends CareerSaveState {
  activeTab: ActiveTab;
  activeRaceSession: RaceSession | null;
  liveLapIndex: number;
  setActiveTab: (tab: ActiveTab) => void;
  completeOnboarding: (p: { teamName: string; primaryColor: string; secondaryColor: string; logoEmoji: string; difficulty: DifficultyLevel }) => void;
  signDriver: (driverId: string) => { ok: boolean; reason?: string };
  releaseOrSellDriver: (driverId: string) => void;
  bidAgainstAIForDriver: (driverId: string) => { ok: boolean; reason?: string };
  hireStaff: (staffId: string) => { ok: boolean; reason?: string };
  fireStaff: (role: StaffRole) => void;
  getStaffModifier: () => number;
  upgradeFacility: (facility: keyof Facilities) => { ok: boolean; reason?: string };
  directUpgradeCarStat: (stat: keyof CarStats) => { ok: boolean; reason?: string };
  unlockResearchNode: (treeId: string, nodeId: string) => { ok: boolean; reason?: string };
  signSponsor: (sponsor: SponsorContract) => { ok: boolean; reason?: string };
  exitSponsorEarly: (sponsor: SponsorContract) => void;
  runPractice: () => void;
  updateSetup: (setup: SetupMods) => void;
  setDefaultStrategy: (strategy: StrategyStyle) => void;
  setPrediction: (p1: string, p2: string, p3: string) => void;
  runQualifyingSession: () => QualiResult;
  startInteractiveRace: () => void;
  stepRaceLap: (commands?: { carId: string; boxNow?: boolean; nextTyre?: TyreCompound; strategy?: StrategyStyle; paceMode?: PaceMode }[]) => void;
  finishFullRaceNow: () => void;
  claimDailyReward: () => { money: number; rp: number; reputation: number; streak: number };
  claimWeeklyReward: () => { ok: boolean; rp: number };
  setSettings: (patch: Partial<Pick<CareerSaveState, 'soundEnabled' | 'hapticsEnabled' | 'locale' | 'difficulty' | 'tutorialDone'>>) => void;
  switchSaveSlot: (slotId: number) => Promise<void>;
  resetCareer: () => Promise<void>;
  exportSaveJson: () => string;
  importSaveJson: (jsonText: string) => Promise<{ ok: boolean; error?: string }>;
  persistNow: () => Promise<void>;
}

function buildGridCars(state: CareerSaveState, weather: WeatherCondition): CarEntry[] {
  const aiCars: CarEntry[] = [];
  const scale = state.difficulty === 'rookie' ? 0.94 : state.difficulty === 'legend' ? 1.05 : 1.0;
  for (const t of AI_TEAMS_DATA) {
    const base = t.tier === 1
      ? { engine: 88, aerodynamics: 87, chassis: 86, reliability: 84, tyre_mgmt: 82, pit_crew: 85 }
      : t.tier === 2
        ? { engine: 75, aerodynamics: 74, chassis: 74, reliability: 76, tyre_mgmt: 73, pit_crew: 72 }
        : { engine: 62, aerodynamics: 61, chassis: 60, reliability: 58, tyre_mgmt: 59, pit_crew: 60 };
    const stats: CarStats = { ...base };
    for (const s of t.strengths) stats[s] = Math.min(100, Math.round((stats[s] + 10) * scale));
    for (const w of t.weaknesses) stats[w] = Math.max(1, Math.round((stats[w] - 10) * scale));
    for (const d of t.drivers) {
      aiCars.push({
        id: `${t.id}_${d.id}`, driverId: d.id, driverName: d.name, teamId: t.id, teamName: t.name,
        tier: t.tier, isPlayer: false, skills: { ...d.skills }, car: { ...stats }, staff_modifier: 1.0,
        strategy: d.strategy, paceMode: 'normal',
        current_tyre: weather === 'heavy_rain' ? 'wet' : weather === 'light_rain' ? 'intermediate' : 'medium',
        tyre_wear: 0, tyre_age: 0, pit_stops_done: 0,
        setup: { wing_angle: 0, suspension: 0, tyre_pressure: 0, gear_ratio: 0 },
        gridPosition: 1, total_time: 0, lastLapTime: 0, bestLapTime: null, laps_led: 0, dnf: false, pitRequestedNextLap: false,
      });
    }
  }
  const staffMod = combineStaffBonuses(
    Object.values(state.hiredStaffByRole)
      .map((id) => state.staffMarket.find((s) => s.id === id)?.performance_bonus)
      .filter((b): b is number => typeof b === 'number')
  );
  const signedDrivers = state.signedDriverIds.map((id) => state.driversMarket.find((d) => d.id === id)).filter((d): d is MarketDriver => Boolean(d));
  const playerCars: CarEntry[] = signedDrivers.map((drv, i) => ({
    id: `player_car_${i + 1}_${drv.id}`, driverId: drv.id, driverName: drv.name, teamId: 'player_team', teamName: state.teamName,
    tier: 0, isPlayer: true, skills: { ...drv.skills }, car: { ...state.carStats }, staff_modifier: staffMod,
    strategy: state.defaultStrategy, paceMode: 'normal',
    current_tyre: weather === 'heavy_rain' ? 'wet' : weather === 'light_rain' ? 'intermediate' : state.defaultStrategy === 'aggressive' || state.defaultStrategy === '3stop' ? 'soft' : state.defaultStrategy === 'conservative' || state.defaultStrategy === '1stop' ? 'hard' : 'medium',
    tyre_wear: 0, tyre_age: 0, pit_stops_done: 0, setup: { ...state.setup },
    gridPosition: i + 1, total_time: 0, lastLapTime: 0, bestLapTime: null, laps_led: 0, dnf: false, pitRequestedNextLap: false,
  }));
  const all = [...playerCars, ...aiCars];
  all.forEach((c, idx) => { c.gridPosition = idx + 1; });
  return all;
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...createFreshCareer(1, 'pro'),
  activeTab: 'home',
  activeRaceSession: null,
  liveLapIndex: 0,

  setActiveTab: (tab) => set({ activeTab: tab }),

  completeOnboarding: ({ teamName, primaryColor, secondaryColor, logoEmoji, difficulty }) => {
    const clean = teamName.trim() || 'Apex Horizon Racing';
    const budget = Math.round(100_000_000 * (difficulty === 'rookie' ? 1.35 : difficulty === 'legend' ? 0.85 : 1.0));
    set((s) => {
      const cList = s.constructorStandings.some((c) => c.teamId === 'player_team')
        ? s.constructorStandings.map((c) => (c.teamId === 'player_team' ? { ...c, teamName: clean } : c))
        : [...s.constructorStandings, { teamId: 'player_team', teamName: clean, tier: 0, points: 0, wins: 0 }];
      return { onboarded: true, teamName: clean, primaryColor, secondaryColor, logoEmoji, difficulty, budget, constructorStandings: cList };
    });
    void get().persistNow();
  },

  signDriver: (driverId) => {
    const st = get();
    if (st.signedDriverIds.includes(driverId)) return { ok: false, reason: 'Already signed' };
    if (st.signedDriverIds.length >= 2) return { ok: false, reason: 'Max 2 drivers allowed' };
    const drv = st.driversMarket.find((d) => d.id === driverId);
    if (!drv || drv.teamId !== null) return { ok: false, reason: 'Driver unavailable' };
    if (st.budget < drv.base_salary) return { ok: false, reason: 'Insufficient budget' };
    set({
      budget: applyBudgetDelta(st.budget, -drv.base_salary),
      signedDriverIds: [...st.signedDriverIds, driverId],
      driversMarket: st.driversMarket.map((d) => (d.id === driverId ? { ...d, teamId: 'player_team' } : d)),
      driverStandings: [...st.driverStandings, { driverId: drv.id, driverName: drv.name, teamId: 'player_team', teamName: st.teamName, tier: 0, points: 0, wins: 0, podiums: 0, fastestLaps: 0 }],
    });
    void get().persistNow();
    return { ok: true };
  },

  releaseOrSellDriver: (driverId) => {
    const st = get();
    const drv = st.driversMarket.find((d) => d.id === driverId);
    const refund = drv ? Math.round(drv.base_salary * 0.4) : 0;
    set({
      budget: applyBudgetDelta(st.budget, refund),
      signedDriverIds: st.signedDriverIds.filter((id) => id !== driverId),
      driversMarket: st.driversMarket.map((d) => (d.id === driverId ? { ...d, teamId: null } : d)),
    });
    void get().persistNow();
  },

  bidAgainstAIForDriver: (driverId) => {
    const st = get();
    if (st.signedDriverIds.length >= 2) return { ok: false, reason: 'Max 2 drivers allowed' };
    const drv = st.driversMarket.find((d) => d.id === driverId);
    if (!drv) return { ok: false, reason: 'Driver not found' };
    const bid = Math.round(drv.base_salary * 1.15);
    if (st.budget < bid) return { ok: false, reason: 'Insufficient budget for AI bid' };
    set({
      budget: applyBudgetDelta(st.budget, -bid),
      signedDriverIds: [...st.signedDriverIds, driverId],
      driversMarket: st.driversMarket.map((d) => (d.id === driverId ? { ...d, teamId: 'player_team' } : d)),
    });
    void get().persistNow();
    return { ok: true };
  },

  hireStaff: (staffId) => {
    const st = get();
    const m = st.staffMarket.find((s) => s.id === staffId);
    if (!m) return { ok: false, reason: 'Staff not found' };
    if (st.budget < m.salary) return { ok: false, reason: 'Insufficient budget' };
    set({
      budget: applyBudgetDelta(st.budget, -m.salary),
      hiredStaffByRole: { ...st.hiredStaffByRole, [m.role]: m.id },
      staffMarket: st.staffMarket.map((s) => (s.id === staffId ? { ...s, hiredByPlayer: true } : s)),
    });
    void get().persistNow();
    return { ok: true };
  },

  fireStaff: (role) => {
    const st = get();
    const cur = st.hiredStaffByRole[role];
    set({
      hiredStaffByRole: { ...st.hiredStaffByRole, [role]: null },
      staffMarket: st.staffMarket.map((s) => (s.id === cur ? { ...s, hiredByPlayer: false } : s)),
    });
    void get().persistNow();
  },

  getStaffModifier: () => {
    const st = get();
    return combineStaffBonuses(
      Object.values(st.hiredStaffByRole)
        .map((id) => st.staffMarket.find((s) => s.id === id)?.performance_bonus)
        .filter((v): v is number => typeof v === 'number')
    );
  },

  upgradeFacility: (facility) => {
    const st = get();
    const lvl = st.facilities[facility];
    const cost = getFacilityUpgradeCost(lvl);
    if (cost === null) return { ok: false, reason: 'Max level 5' };
    if (st.budget < cost) return { ok: false, reason: 'Insufficient budget' };
    set({ budget: applyBudgetDelta(st.budget, -cost), facilities: { ...st.facilities, [facility]: lvl + 1 } });
    void get().persistNow();
    return { ok: true };
  },

  directUpgradeCarStat: (stat) => {
    const st = get();
    if (st.carStats[stat] >= 100) return { ok: false, reason: 'Max 100' };
    if (st.budget < 4_000_000) return { ok: false, reason: 'Need $4M' };
    const nextVal = Math.min(100, st.carStats[stat] + 2);
    const unlocked = [...st.unlockedAchievements];
    let bonus = 0;
    if (nextVal === 100 && !unlocked.includes('development_beast')) { unlocked.push('development_beast'); bonus = 3_000_000; }
    set({ budget: applyBudgetDelta(st.budget, -4_000_000 + bonus), carStats: { ...st.carStats, [stat]: nextVal }, unlockedAchievements: unlocked });
    void get().persistNow();
    return { ok: true };
  },

  unlockResearchNode: (treeId, nodeId) => {
    const st = get();
    const tree = RESEARCH_TREES_DATA.find((t) => t.id === treeId);
    if (!tree) return { ok: false, reason: 'Invalid tree' };
    const nextNode = tree.nodes.find((n) => !st.unlockedResearchIds.includes(n.id));
    if (!nextNode || nextNode.id !== nodeId) return { ok: false, reason: 'Unlock previous node first' };
    if (st.rp < nextNode.rpCost) return { ok: false, reason: `Need ${nextNode.rpCost} RP` };
    if (st.budget < nextNode.moneyCost) return { ok: false, reason: 'Insufficient budget' };
    const nextStat = Math.min(100, st.carStats[tree.stat] + nextNode.bonus);
    const unlocked = [...st.unlockedResearchIds, nodeId];
    let bonus = 0;
    if (nextStat === 100 && !unlocked.includes('development_beast')) { unlocked.push('development_beast'); bonus = 3_000_000; }
    set({
      rp: st.rp - nextNode.rpCost,
      budget: applyBudgetDelta(st.budget, -nextNode.moneyCost + bonus),
      carStats: { ...st.carStats, [tree.stat]: nextStat },
      unlockedResearchIds: unlocked,
    });
    void get().persistNow();
    return { ok: true };
  },

  signSponsor: (sponsor) => {
    const st = get();
    if (st.activeSponsorIds.length >= 3) return { ok: false, reason: 'Max 3 active sponsors' };
    if (st.reputation < sponsor.minReputation) return { ok: false, reason: 'Reputation too low' };
    const seasonSigned = st.seasonSignedSponsorIds.includes(sponsor.id) ? st.seasonSignedSponsorIds : [...st.seasonSignedSponsorIds, sponsor.id];
    const unlocked = [...st.unlockedAchievements];
    let bonus = 0;
    if (seasonSigned.length >= 5 && !unlocked.includes('sponsor_master')) { unlocked.push('sponsor_master'); bonus = 5_000_000; }
    set({
      budget: applyBudgetDelta(st.budget, bonus),
      activeSponsorIds: [...st.activeSponsorIds, sponsor.id],
      seasonSignedSponsorIds: seasonSigned,
      unlockedAchievements: unlocked,
    });
    void get().persistNow();
    return { ok: true };
  },

  exitSponsorEarly: (sponsor) => {
    const st = get();
    const fee = Math.max(250_000, Math.round(sponsor.penaltyMoney * 0.5));
    set({ budget: applyBudgetDelta(st.budget, -fee), activeSponsorIds: st.activeSponsorIds.filter((id) => id !== sponsor.id) });
    void get().persistNow();
  },

  runPractice: () => {
    const st = get();
    const circuit = CALENDAR_DATA[st.roundIndex] ?? CALENDAR_DATA[0];
    const rng = createRNG(st.seed + st.roundIndex * 109 + 7);
    const staffMod = get().getStaffModifier();
    set({
      practiceIntel: {
        circuitId: circuit.id,
        weatherHint: rollWeather(circuit, rng),
        suggestedSetup: { wing_angle: circuit.overtaking_mod < 0.8 ? 4 : -2, suspension: circuit.tyre_stress > 1.1 ? 3 : -1, tyre_pressure: circuit.tyre_stress > 1.1 ? -2 : 2, gear_ratio: circuit.engine_mod > 1.15 ? 4 : -2 },
        accuracyPct: Math.min(99, Math.round(65 + (staffMod - 1) * 140 + st.facilities.simulator * 4)),
      },
    });
    void get().persistNow();
  },

  updateSetup: (setup) => { set({ setup }); void get().persistNow(); },
  setDefaultStrategy: (defaultStrategy) => { set({ defaultStrategy }); void get().persistNow(); },
  setPrediction: (p1DriverId, p2DriverId, p3DriverId) => { set((s) => ({ prediction: { ...s.prediction, p1DriverId, p2DriverId, p3DriverId } })); void get().persistNow(); },

  runQualifyingSession: () => {
    const st = get();
    const circuit = CALENDAR_DATA[st.roundIndex] ?? CALENDAR_DATA[0];
    const weather = st.practiceIntel?.circuitId === circuit.id ? st.practiceIntel.weatherHint : rollWeather(circuit, createRNG(st.seed + st.roundIndex * 503));
    const quali = simulateQualifying(buildGridCars(st, weather), circuit, weather, createRNG(st.seed + st.roundIndex * 911));
    const poleHit = quali.records.some((r) => r.gridPosition === 1 && st.signedDriverIds.includes(r.driverId));
    const unlocked = [...st.unlockedAchievements];
    let bonus = 0;
    if (poleHit && !unlocked.includes('first_pole')) { unlocked.push('first_pole'); bonus = 1_000_000; }
    set({ lastQuali: quali, budget: applyBudgetDelta(st.budget, bonus), unlockedAchievements: unlocked });
    void get().persistNow();
    return quali;
  },

  startInteractiveRace: () => {
    const st = get();
    const circuit = CALENDAR_DATA[st.roundIndex] ?? CALENDAR_DATA[0];
    const quali = st.lastQuali ?? get().runQualifyingSession();
    const cars = buildGridCars(st, quali.weather);
    quali.gridOrder.forEach((driverId, idx) => {
      const car = cars.find((c) => c.driverId === driverId);
      if (car) car.gridPosition = idx + 1;
    });
    const session = new RaceSession(cars, circuit, st.seed + st.roundIndex * 1337, quali.weather);
    set({ activeRaceSession: session, liveLapIndex: 0, activeTab: 'race' });
  },

  stepRaceLap: (commands = []) => {
    const st = get();
    const session = st.activeRaceSession;
    if (!session) return;
    if (!session.isFinished()) {
      session.advanceLap(commands);
      set({ liveLapIndex: session.getHistory().length - 1 });
    }
    if (session.isFinished()) get().finishFullRaceNow();
  },

  finishFullRaceNow: () => {
    const st = get();
    const session = st.activeRaceSession;
    if (!session) return;
    const summary = session.runToCompletion();
    const dMap = new Map(st.driverStandings.map((d) => [d.driverId, { ...d }]));
    const cMap = new Map(st.constructorStandings.map((c) => [c.teamId, { ...c }]));
    let racePts = 0; let bestPos: number | null = null; let won = false; let podium = false; let fl = false; let comebackWin = false;

    for (const row of summary.classifications) {
      const d = dMap.get(row.driverId);
      if (d) { d.points += row.points; if (!row.dnf && row.position === 1) d.wins += 1; if (!row.dnf && row.position <= 3) d.podiums += 1; if (row.fastestLap) d.fastestLaps += 1; }
      const c = cMap.get(row.teamId);
      if (c) { c.points += row.points; if (!row.dnf && row.position === 1) c.wins += 1; }
      if (row.isPlayer) {
        racePts += row.points;
        if (!row.dnf && (bestPos === null || row.position < bestPos)) bestPos = row.position;
        if (!row.dnf && row.position === 1) { won = true; if (row.gridPosition >= 15) comebackWin = true; }
        if (!row.dnf && row.position <= 3) podium = true;
        if (row.fastestLap) fl = true;
      }
    }

    let sponsorDelta = 0;
    for (const id of st.activeSponsorIds) {
      const sp = SPONSORS_DATA.find((x) => x.id === id);
      if (sp) sponsorDelta += evaluateSponsorAfterRace(sp, bestPos, racePts).moneyDelta;
    }

    const prize = bestPos === 1 ? 12_000_000 : bestPos === 2 ? 8_000_000 : bestPos === 3 ? 6_000_000 : racePts > 0 ? 3_000_000 : 1_000_000;
    const streak = won ? st.consecutiveWins + 1 : 0;
    const flCount = st.fastestLapCount + (fl ? 1 : 0);
    const unlocked = [...st.unlockedAchievements];
    let achMoney = 0; let achRp = 0; let achRep = 0;
    const grant = (k: string, m: number, r: number, p: number) => { if (!unlocked.includes(k)) { unlocked.push(k); achMoney += m; achRp += r; achRep += p; } };
    grant('first_race', 500_000, 5, 2);
    if (won) grant('first_win', 5_000_000, 25, 10);
    if (podium) grant('first_podium', 2_000_000, 15, 7);
    if (streak >= 3) grant('hat_trick', 10_000_000, 30, 12);
    if (flCount >= 5) grant('fastest_lap_5', 2_000_000, 15, 5);
    if (comebackWin) grant('comeback_king', 7_000_000, 35, 15);
    if (won && summary.finalWeather === 'heavy_rain') grant('rain_master', 5_000_000, 25, 10);

    const playerSeasonPts = [...dMap.values()].filter((d) => d.teamId === 'player_team').reduce((a, b) => a + b.points, 0);
    if (playerSeasonPts >= 100) grant('hundred_points', 3_000_000, 20, 8);

    const nextRoundRaw = st.roundIndex + 1;
    const endSeason = nextRoundRaw >= CALENDAR_DATA.length;
    const sDrivers = [...dMap.values()].sort((a, b) => b.points - a.points);
    const sConstr = [...cMap.values()].sort((a, b) => b.points - a.points);

    let hof = st.hallOfFame; let season = st.seasonNumber; let roundIdx = nextRoundRaw;
    let finalD = sDrivers; let finalC = sConstr; let seasonMoney = 0;

    if (endSeason) {
      grant('season_complete', 10_000_000, 50, 15);
      if (sConstr[0]?.teamId === 'player_team') { grant('champion', 50_000_000, 100, 25); seasonMoney += 50_000_000; }
      if (sDrivers[0]?.teamId === 'player_team') { grant('driver_champion', 30_000_000, 75, 20); seasonMoney += 30_000_000; }
      hof = [{ season: st.seasonNumber, constructorChampion: sConstr[0]?.teamName ?? 'TBD', driverChampion: sDrivers[0]?.driverName ?? 'TBD', playerPoints: playerSeasonPts }, ...hof];
      season += 1; roundIdx = 0;
      const fresh = buildInitialStandings();
      finalD = fresh.dRows; finalC = fresh.cRows;
    }

    set({
      activeRaceSession: null, liveLapIndex: Math.max(0, summary.history.length - 1),
      lastRace: summary, lastQuali: null, practiceIntel: null,
      roundIndex: roundIdx, seasonNumber: season,
      budget: applyBudgetDelta(st.budget, prize + sponsorDelta + achMoney + seasonMoney),
      reputation: Math.max(0, Math.min(100, st.reputation + (won ? 6 : podium ? 4 : racePts > 0 ? 2 : -1) + achRep)),
      rp: st.rp + 15 + racePts + achRp,
      consecutiveWins: streak, fastestLapCount: flCount, unlockedAchievements: unlocked,
      driverStandings: finalD, constructorStandings: finalC, hallOfFame: hof,
    });
    void get().persistNow();
  },

  claimDailyReward: () => {
    const st = get();
    const res = computeDailyReward(st.dailyStreak, st.lastDailyClaimMs, Date.now());
    set({
      dailyStreak: res.nextStreak, lastDailyClaimMs: Date.now(),
      budget: applyBudgetDelta(st.budget, res.money), rp: st.rp + res.rp, reputation: Math.min(100, st.reputation + res.reputation),
    });
    void get().persistNow();
    return { money: res.money, rp: res.rp, reputation: res.reputation, streak: res.nextStreak };
  },

  claimWeeklyReward: () => {
    const st = get();
    if (st.weeklyRpClaimedForRound === st.roundIndex) return { ok: false, rp: 0 };
    const w = computeWeeklyReward();
    set({ weeklyRpClaimedForRound: st.roundIndex, rp: st.rp + w.rp });
    void get().persistNow();
    return { ok: true, rp: w.rp };
  },

  setSettings: (patch) => { set(patch); void get().persistNow(); },

  switchSaveSlot: async (slotId) => {
    const key = `f1rm_save_slot_${slotId}`;
    const loaded = await defaultRepository.loadCareer<CareerSaveState>(key);
    if (loaded) {
      set({ ...loaded, slotId, activeRaceSession: null, liveLapIndex: 0 });
    } else {
      const fresh = createFreshCareer(slotId, get().difficulty);
      set({ ...fresh, activeRaceSession: null, liveLapIndex: 0 });
      await defaultRepository.saveCareer(key, fresh);
    }
  },

  resetCareer: async () => {
    const slotId = get().slotId;
    const fresh = createFreshCareer(slotId, get().difficulty);
    set({ ...fresh, activeRaceSession: null, liveLapIndex: 0 });
    await defaultRepository.saveCareer(`f1rm_save_slot_${slotId}`, fresh);
  },

  exportSaveJson: () => {
    const { activeTab: _a, activeRaceSession: _b, liveLapIndex: _c, ...serializable } = get();
    return JSON.stringify(serializable, null, 2);
  },

  importSaveJson: async (jsonText) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<CareerSaveState>;
      if (!parsed || typeof parsed.teamName !== 'string' || typeof parsed.budget !== 'number') {
        return { ok: false, error: 'Invalid save JSON' };
      }
      const merged: CareerSaveState = { ...createFreshCareer(get().slotId, 'pro'), ...parsed, slotId: get().slotId };
      set({ ...merged, activeRaceSession: null, liveLapIndex: 0 });
      await get().persistNow();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Malformed JSON' };
    }
  },

  persistNow: async () => {
    const st = get();
    const { activeTab: _a, activeRaceSession: _b, liveLapIndex: _c, ...serializable } = st;
    await defaultRepository.saveCareer(`f1rm_save_slot_${st.slotId}`, serializable);
  },
}));
