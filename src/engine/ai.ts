import { AI_TIER_BASE_STATS, DIFFICULTY_CONFIG } from './balance';
import { createRNG } from './rng';
import {
  AIPersonality,
  AITier,
  CarEntry,
  CarStats,
  DifficultyLevel,
  DriverSkills,
  StrategyStyle,
  TyreCompound,
  WeatherCondition,
} from './types';

export interface AITeamBlueprint {
  id: string;
  name: string;
  tier: AITier;
  personality: AIPersonality;
  strengths: (keyof CarStats)[];
  weaknesses: (keyof CarStats)[];
  lore: string;
  drivers: {
    id: string;
    name: string;
    skills: DriverSkills;
    strategy: StrategyStyle;
  }[];
}

export const PERSONALITY_STRATEGY_POOL: Record<AIPersonality, StrategyStyle[]> = {
  aggressive: ['aggressive', '1stop'],
  calculated: ['balanced', 'conservative'],
  consistent: ['conservative', 'balanced'],
  wet_specialist: ['balanced', '2stop'],
  opportunist: ['aggressive', '2stop', '3stop'],
  defensive: ['conservative', '1stop'],
  erratic: ['aggressive', '3stop', 'balanced', '1stop'],
  development: ['balanced', '2stop'],
};

export function buildTierCarStats(
  tier: AITier,
  strengths: readonly (keyof CarStats)[],
  weaknesses: readonly (keyof CarStats)[],
  difficulty: DifficultyLevel = 'pro'
): CarStats {
  const base = AI_TIER_BASE_STATS[tier];
  const scale = DIFFICULTY_CONFIG[difficulty].aiPerfScale;
  const clamp = (v: number) => Math.max(1, Math.min(100, Math.round(v * scale)));

  const stats: CarStats = { ...base };
  for (const s of strengths) {
    stats[s] = clamp(stats[s] + 10);
  }
  for (const w of weaknesses) {
    stats[w] = clamp(stats[w] - 10);
  }
  return stats;
}

export function pickInitialTyreForStrategy(
  strategy: StrategyStyle,
  weather: WeatherCondition
): TyreCompound {
  if (weather === 'heavy_rain') return 'wet';
  if (weather === 'light_rain') return 'intermediate';
  if (strategy === 'aggressive' || strategy === '3stop') return 'soft';
  if (strategy === 'conservative' || strategy === '1stop') return 'hard';
  return 'medium';
}

export function createAICarEntries(
  teams: readonly AITeamBlueprint[],
  weather: WeatherCondition,
  seed: number,
  difficulty: DifficultyLevel = 'pro'
): CarEntry[] {
  const rng = createRNG(seed);
  const entries: CarEntry[] = [];

  for (const team of teams) {
    const carStats = buildTierCarStats(team.tier, team.strengths, team.weaknesses, difficulty);
    const pool = PERSONALITY_STRATEGY_POOL[team.personality];

    for (const d of team.drivers) {
      const strategy = rng.pick(pool);
      const tyre = pickInitialTyreForStrategy(strategy, weather);
      entries.push({
        id: `${team.id}_${d.id}`,
        driverId: d.id,
        driverName: d.name,
        teamId: team.id,
        teamName: team.name,
        tier: team.tier,
        isPlayer: false,
        skills: { ...d.skills },
        car: { ...carStats },
        staff_modifier: 1.0,
        strategy,
        paceMode: team.personality === 'aggressive' ? 'push' : 'normal',
        current_tyre: tyre,
        tyre_wear: 0,
        tyre_age: 0,
        pit_stops_done: 0,
        setup: { wing_angle: 0, suspension: 0, tyre_pressure: 0, gear_ratio: 0 },
        gridPosition: 1,
        total_time: 0,
        lastLapTime: 0,
        bestLapTime: null,
        laps_led: 0,
        dnf: false,
        pitRequestedNextLap: false,
      });
    }
  }

  return entries;
}
