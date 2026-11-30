import { AITeamBlueprint } from './ai';
import { simulateAISeason } from './season';
import { CircuitDNA } from './types';

const SIM_CALENDAR: CircuitDNA[] = [
  { id: 'r1', round: 1, name: 'Sakhir Sands', laps: 57, sprint: false, overtaking_mod: 1.1, engine_mod: 1.0, weather_volatile: false, tyre_stress: 1.1 },
  { id: 'r2', round: 2, name: 'Corniche Speed', laps: 50, sprint: false, overtaking_mod: 1.15, engine_mod: 1.15, weather_volatile: false, tyre_stress: 0.9 },
  { id: 'r3', round: 3, name: 'Albert Parklands', laps: 58, sprint: false, overtaking_mod: 1.0, engine_mod: 1.0, weather_volatile: true, tyre_stress: 1.0 },
  { id: 'r4', round: 4, name: 'Suzuka Ridge', laps: 53, sprint: false, overtaking_mod: 0.9, engine_mod: 1.05, weather_volatile: true, tyre_stress: 1.2 },
  { id: 'r5', round: 5, name: 'Shanghai Circuit', laps: 56, sprint: true, overtaking_mod: 1.1, engine_mod: 1.0, weather_volatile: false, tyre_stress: 1.0 },
  { id: 'r6', round: 6, name: 'Biscayne GP', laps: 57, sprint: false, overtaking_mod: 1.05, engine_mod: 1.0, weather_volatile: false, tyre_stress: 1.1 },
  { id: 'r7', round: 7, name: 'Imola Valley', laps: 63, sprint: false, overtaking_mod: 0.85, engine_mod: 1.05, weather_volatile: true, tyre_stress: 1.0 },
  { id: 'r8', round: 8, name: 'Monte Harbor', laps: 78, sprint: false, overtaking_mod: 0.25, engine_mod: 0.7, weather_volatile: false, tyre_stress: 0.8 },
  { id: 'r9', round: 9, name: 'Circuit Gilles', laps: 70, sprint: false, overtaking_mod: 1.2, engine_mod: 1.1, weather_volatile: true, tyre_stress: 0.9 },
  { id: 'r10', round: 10, name: 'Catalunya Ring', laps: 66, sprint: false, overtaking_mod: 0.85, engine_mod: 1.0, weather_volatile: false, tyre_stress: 1.15 },
  { id: 'r11', round: 11, name: 'Spielberg Hills', laps: 71, sprint: true, overtaking_mod: 1.2, engine_mod: 0.95, weather_volatile: true, tyre_stress: 1.0 },
  { id: 'r12', round: 12, name: 'Silverstone GP', laps: 52, sprint: false, overtaking_mod: 1.0, engine_mod: 1.0, weather_volatile: true, tyre_stress: 1.1 },
];

const SIM_TEAMS: AITeamBlueprint[] = [
  {
    id: 'apex',
    name: 'Apex Motorsport',
    tier: 1,
    personality: 'aggressive',
    strengths: ['engine', 'aerodynamics'],
    weaknesses: ['reliability'],
    lore: 'Bold undercuts',
    drivers: [
      { id: 'a1', name: 'Henrik Lindqvist', skills: { pace: 93, racecraft: 91, consistency: 90, wet_weather: 89, overtaking: 92, defence: 87 }, strategy: 'aggressive' },
      { id: 'a2', name: 'Rafael Mendes', skills: { pace: 89, racecraft: 88, consistency: 87, wet_weather: 86, overtaking: 88, defence: 85 }, strategy: '1stop' },
    ],
  },
  {
    id: 'velocity',
    name: 'Velocity Racing',
    tier: 1,
    personality: 'calculated',
    strengths: ['aerodynamics', 'chassis'],
    weaknesses: ['pit_crew'],
    lore: 'Data-driven',
    drivers: [
      { id: 'v1', name: 'Claire Beaumont', skills: { pace: 92, racecraft: 90, consistency: 92, wet_weather: 88, overtaking: 87, defence: 90 }, strategy: 'balanced' },
      { id: 'v2', name: 'Kenji Takahashi', skills: { pace: 87, racecraft: 88, consistency: 89, wet_weather: 85, overtaking: 85, defence: 86 }, strategy: 'conservative' },
    ],
  },
  {
    id: 'iron_peak',
    name: 'Iron Peak Racing',
    tier: 2,
    personality: 'consistent',
    strengths: ['chassis', 'reliability'],
    weaknesses: ['engine'],
    lore: 'Reliable scorers',
    drivers: [
      { id: 'i1', name: 'Bram Van Der Berg', skills: { pace: 82, racecraft: 83, consistency: 86, wet_weather: 80, overtaking: 79, defence: 84 }, strategy: 'conservative' },
      { id: 'i2', name: 'Sven Lindholm', skills: { pace: 78, racecraft: 79, consistency: 82, wet_weather: 77, overtaking: 76, defence: 80 }, strategy: 'balanced' },
    ],
  },
  {
    id: 'storm_works',
    name: 'Storm Works F1',
    tier: 2,
    personality: 'wet_specialist',
    strengths: ['chassis', 'tyre_mgmt'],
    weaknesses: ['aerodynamics'],
    lore: 'Lethal in rain',
    drivers: [
      { id: 'w1', name: 'Freja Holm', skills: { pace: 81, racecraft: 82, consistency: 80, wet_weather: 95, overtaking: 80, defence: 79 }, strategy: '2stop' },
      { id: 'w2', name: 'Noel Gallagher-Cruz', skills: { pace: 76, racecraft: 77, consistency: 75, wet_weather: 93, overtaking: 75, defence: 74 }, strategy: 'balanced' },
    ],
  },
  {
    id: 'sandstorm',
    name: 'Sandstorm Racing',
    tier: 3,
    personality: 'erratic',
    strengths: ['engine'],
    weaknesses: ['reliability'],
    lore: 'High variance',
    drivers: [
      { id: 's1', name: 'Zayd Al-Harbi', skills: { pace: 72, racecraft: 70, consistency: 58, wet_weather: 68, overtaking: 74, defence: 65 }, strategy: 'aggressive' },
      { id: 's2', name: 'Darius Novak', skills: { pace: 68, racecraft: 67, consistency: 60, wet_weather: 65, overtaking: 69, defence: 64 }, strategy: '1stop' },
    ],
  },
  {
    id: 'nova_eleven',
    name: 'Nova Eleven Racing',
    tier: 3,
    personality: 'development',
    strengths: ['aerodynamics'],
    weaknesses: ['chassis'],
    lore: 'Young academy',
    drivers: [
      { id: 'n1', name: 'Mina Park', skills: { pace: 71, racecraft: 69, consistency: 72, wet_weather: 68, overtaking: 70, defence: 67 }, strategy: 'balanced' },
      { id: 'n2', name: 'Owen Gallagher', skills: { pace: 66, racecraft: 65, consistency: 68, wet_weather: 64, overtaking: 66, defence: 64 }, strategy: '2stop' },
    ],
  },
];

const SEASONS = 100;
const tierTitles: Record<number, number> = { 1: 0, 2: 0, 3: 0 };

for (let i = 1; i <= SEASONS; i++) {
  const tracker = simulateAISeason(SIM_TEAMS, SIM_CALENDAR, 50_000 + i * 97);
  const championTeam = tracker.getConstructorStandings()[0];
  if (championTeam) {
    tierTitles[championTeam.tier] = (tierTitles[championTeam.tier] ?? 0) + 1;
  }
}

console.log(`Simulated ${SEASONS} AI seasons. Constructor Titles by Tier:`);
console.log(`  Tier 1: ${tierTitles[1]}`);
console.log(`  Tier 2: ${tierTitles[2]}`);
console.log(`  Tier 3: ${tierTitles[3]}`);
