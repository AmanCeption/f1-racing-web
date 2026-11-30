export type TyreCompound = 'soft' | 'medium' | 'hard' | 'intermediate' | 'wet';
export type WeatherCondition = 'sunny' | 'cloudy' | 'light_rain' | 'heavy_rain' | 'mixed';
export type StrategyStyle =
  | '1stop'
  | '2stop'
  | '3stop'
  | 'aggressive'
  | 'balanced'
  | 'conservative';
export type PaceMode = 'push' | 'normal' | 'conserve';
export type AITier = 1 | 2 | 3;
export type AIPersonality =
  | 'aggressive'
  | 'calculated'
  | 'consistent'
  | 'wet_specialist'
  | 'opportunist'
  | 'defensive'
  | 'erratic'
  | 'development';
export type DifficultyLevel = 'rookie' | 'pro' | 'legend';
export type StaffRole =
  | 'team_principal'
  | 'technical_director'
  | 'head_of_strategy'
  | 'chief_race_engineer';

export interface SetupMods {
  wing_angle: number; // -10..+10
  suspension: number; // -10..+10
  tyre_pressure: number; // -10..+10
  gear_ratio: number; // -10..+10
}

export interface DriverSkills {
  pace: number;
  racecraft: number;
  consistency: number;
  wet_weather: number;
  overtaking: number;
  defence: number;
}

export interface CarStats {
  engine: number;
  aerodynamics: number;
  chassis: number;
  reliability: number;
  tyre_mgmt: number;
  pit_crew: number;
}

export interface CircuitDNA {
  id: string;
  round: number;
  name: string;
  laps: number;
  sprint: boolean;
  overtaking_mod: number;
  engine_mod: number;
  weather_volatile: boolean;
  tyre_stress: number;
}

export interface CarEntry {
  id: string;
  driverId: string;
  driverName: string;
  teamId: string;
  teamName: string;
  tier: AITier | 0; // 0 = player team
  isPlayer: boolean;
  skills: DriverSkills;
  car: CarStats;
  staff_modifier: number;
  strategy: StrategyStyle;
  paceMode: PaceMode;
  current_tyre: TyreCompound;
  tyre_wear: number; // 0..1
  tyre_age: number;
  pit_stops_done: number;
  setup: SetupMods;
  gridPosition: number;
  total_time: number;
  lastLapTime: number;
  bestLapTime: number | null;
  laps_led: number;
  dnf: boolean;
  dnfReason?: string;
  pitRequestedNextLap: boolean;
  nextTyreOverride?: TyreCompound;
}

export interface LapCarSnapshot {
  carId: string;
  driverId: string;
  driverName: string;
  teamId: string;
  teamName: string;
  position: number;
  gapToLeader: number;
  total_time: number;
  lastLapTime: number;
  tyre: TyreCompound;
  tyre_wear: number;
  tyre_age: number;
  pit_stops_done: number;
  dnf: boolean;
  dnfReason?: string;
  pittedThisLap: boolean;
}

export interface RaceEvent {
  lap: number;
  type:
    | 'formation'
    | 'start'
    | 'overtake'
    | 'pit'
    | 'dnf'
    | 'safety_car'
    | 'vsc'
    | 'red_flag'
    | 'weather_change'
    | 'fastest_lap';
  message: string;
  carIds?: string[];
}

export interface LapSnapshot {
  lap: number;
  weather: WeatherCondition;
  safetyCar: 'none' | 'sc' | 'vsc' | 'red_flag';
  standings: LapCarSnapshot[];
  events: RaceEvent[];
}

export interface RaceResultEntry {
  carId: string;
  driverId: string;
  driverName: string;
  teamId: string;
  teamName: string;
  isPlayer: boolean;
  gridPosition: number;
  position: number;
  points: number;
  fastestLap: boolean;
  bestLapTime: number | null;
  total_time: number;
  pit_stops_done: number;
  laps_led: number;
  dnf: boolean;
  dnfReason?: string;
}

export interface RaceSummary {
  circuit: CircuitDNA;
  seed: number;
  initialWeather: WeatherCondition;
  finalWeather: WeatherCondition;
  totalLaps: number;
  fastestLapDriverId: string | null;
  redFlagTriggered: boolean;
  classifications: RaceResultEntry[];
  history: LapSnapshot[];
  events: RaceEvent[];
}

export interface QualiLapRecord {
  driverId: string;
  driverName: string;
  teamId: string;
  teamName: string;
  q1Time: number | null;
  q2Time: number | null;
  q3Time: number | null;
  bestTime: number;
  eliminatedIn: 'Q1' | 'Q2' | null;
  gridPosition: number;
}

export interface QualiResult {
  circuitId: string;
  weather: WeatherCondition;
  records: QualiLapRecord[];
  gridOrder: string[]; // driverIds in grid order
}

export interface PitWallCommand {
  carId: string;
  boxNow?: boolean;
  nextTyre?: TyreCompound;
  strategy?: StrategyStyle;
  paceMode?: PaceMode;
}
