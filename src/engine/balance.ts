import {
  AITier,
  CarStats,
  DifficultyLevel,
  PaceMode,
  StrategyStyle,
  TyreCompound,
  WeatherCondition,
} from './types';

export const TYRE_PACE: Record<TyreCompound, number> = {
  soft: 1.0,
  medium: 0.98,
  hard: 0.96,
  intermediate: 0.91,
  wet: 0.87,
};

export const TYRE_WEAR: Record<TyreCompound, number> = {
  soft: 0.035,
  medium: 0.022,
  hard: 0.014,
  intermediate: 0.025,
  wet: 0.03,
};

export const WEATHER_TYRE_BONUS: Record<
  WeatherCondition,
  Record<TyreCompound, number>
> = {
  sunny: {
    soft: 1.0,
    medium: 1.0,
    hard: 1.0,
    intermediate: 0.75,
    wet: 0.6,
  },
  cloudy: {
    soft: 1.0,
    medium: 1.0,
    hard: 1.0,
    intermediate: 0.85,
    wet: 0.7,
  },
  light_rain: {
    soft: 0.85,
    medium: 0.9,
    hard: 0.88,
    intermediate: 1.0,
    wet: 0.95,
  },
  heavy_rain: {
    soft: 0.65,
    medium: 0.7,
    hard: 0.68,
    intermediate: 0.9,
    wet: 1.0,
  },
  mixed: {
    soft: 0.92,
    medium: 0.96,
    hard: 0.94,
    intermediate: 0.98,
    wet: 0.88,
  },
};

export const WEATHER_PROBABILITIES: { condition: WeatherCondition; weight: number }[] = [
  { condition: 'sunny', weight: 0.4 },
  { condition: 'cloudy', weight: 0.25 },
  { condition: 'light_rain', weight: 0.15 },
  { condition: 'heavy_rain', weight: 0.08 },
  { condition: 'mixed', weight: 0.12 },
];

export const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1] as const;

export const SPRINT_ROUNDS_0_BASED = [4, 10, 13, 18, 20, 23] as const;

export const MAX_STOPS_BY_STRATEGY: Record<StrategyStyle, number> = {
  '1stop': 1,
  '2stop': 2,
  '3stop': 3,
  aggressive: 3,
  balanced: 2,
  conservative: 1,
};

export const STRATEGY_WINDOWS_PCT: Record<StrategyStyle, number[]> = {
  '1stop': [0.5],
  '2stop': [0.33, 0.66],
  '3stop': [0.25, 0.5, 0.75],
  aggressive: [0.25, 0.5, 0.75],
  balanced: [0.33, 0.66],
  conservative: [0.5],
};

export const PACE_MODE_MODIFIERS: Record<
  PaceMode,
  { lapDelta: number; wearMult: number; dnfMult: number }
> = {
  push: { lapDelta: -0.22, wearMult: 1.18, dnfMult: 1.2 },
  normal: { lapDelta: 0.0, wearMult: 1.0, dnfMult: 1.0 },
  conserve: { lapDelta: 0.24, wearMult: 0.82, dnfMult: 0.85 },
};

export const AI_TIER_BASE_STATS: Record<AITier, CarStats> = {
  1: {
    engine: 88,
    aerodynamics: 87,
    chassis: 86,
    reliability: 84,
    tyre_mgmt: 82,
    pit_crew: 85,
  },
  2: {
    engine: 75,
    aerodynamics: 74,
    chassis: 74,
    reliability: 76,
    tyre_mgmt: 73,
    pit_crew: 72,
  },
  3: {
    engine: 62,
    aerodynamics: 61,
    chassis: 60,
    reliability: 58,
    tyre_mgmt: 59,
    pit_crew: 60,
  },
};

export const DIFFICULTY_CONFIG: Record<
  DifficultyLevel,
  { aiPerfScale: number; dnfScale: number; budgetMultiplier: number }
> = {
  rookie: { aiPerfScale: 0.94, dnfScale: 0.85, budgetMultiplier: 1.35 },
  pro: { aiPerfScale: 1.0, dnfScale: 1.0, budgetMultiplier: 1.0 },
  legend: { aiPerfScale: 1.05, dnfScale: 1.15, budgetMultiplier: 0.85 },
};

export const STAFF_MODIFIER_SOFT_CAP = 1.25;

export const DNF_REASONS = [
  'Engine failure',
  'Gearbox issue',
  'Hydraulics failure',
  'Tyre puncture',
  'Collision damage',
  'Brake failure',
  'Suspension damage',
  'Power unit failure',
] as const;

export const FACILITY_UPGRADE_COSTS: Record<number, number> = {
  1: 10_000_000,
  2: 25_000_000,
  3: 50_000_000,
  4: 100_000_000,
};

export const DAILY_REWARD_BASE_MONEY = 500_000;
export const DAILY_REWARD_BASE_RP = 10;
export const DAILY_STREAK_MULTIPLIERS: Record<number, number> = {
  1: 1.0,
  2: 1.2,
  3: 1.5,
  4: 1.8,
  5: 2.2,
  6: 2.7,
  7: 3.5,
};
export const DAY7_BONUS = {
  money: 5_000_000,
  rp: 50,
  reputation: 3,
};
export const WEEKLY_REWARD_RP = 50;

export function combineStaffBonuses(bonuses: readonly number[]): number {
  const product = bonuses.reduce((acc, b) => acc * b, 1.0);
  if (product <= 1.0) return product;
  const excess = product - 1.0;
  const maxExcess = STAFF_MODIFIER_SOFT_CAP - 1.0;
  const softExcess = (excess * maxExcess) / (excess + maxExcess);
  return 1.0 + softExcess;
}

export function isWetWeather(weather: WeatherCondition): boolean {
  return weather === 'light_rain' || weather === 'heavy_rain';
}
