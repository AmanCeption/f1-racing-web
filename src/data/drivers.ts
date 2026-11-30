import { DriverSkills } from '../engine/types';

export interface MarketDriver {
  id: string; name: string; nationality: string; flag: string; age: number; number: number;
  skill: number; skills: DriverSkills; development_potential: number; base_salary: number;
  contractRacesLeft: number; form: 'up' | 'steady' | 'down'; teamId: string | null;
}

const FIRST_NAMES = ['Arjun', 'Liam', 'Matteo', 'Lukas', 'Kaito', 'Tariq', 'Callum', 'Rohan', 'Soren', 'Rafael', 'Darius', 'Owen', 'Henrik', 'Bram', 'Zayd', 'Mina', 'Freja', 'Claire', 'Nadia', 'Yuki', 'Tomasz', 'Dante', 'Finn', 'Aarav', 'Hugo', 'Enzo', 'Caleb', 'Devon', 'Kiran', 'Leandro'];
const LAST_NAMES = ['Mehta', 'Lindqvist', 'Moretti', 'Kowalczyk', 'Takahashi', 'Al-Harbi', 'Reid', 'Nair', 'Holm', 'Mendes', 'Novak', 'Gallagher', 'Van Der Berg', 'Park', 'Herrera', 'Beaumont', 'Watanabe', 'Silva', 'Kulkarni', 'Lindholm', 'Rossi', 'Vance', 'Mercer', 'Rao', 'Dubois', 'Conti', 'Sterling', 'Brooks', 'Deshmukh', 'Alvarez'];
const NATIONALITIES: [string, string][] = [['IND', '🇮🇳'], ['GBR', '🇬🇧'], ['ITA', '🇮🇹'], ['GER', '🇩🇪'], ['JPN', '🇯🇵'], ['ESP', '🇪🇸'], ['BRA', '🇧🇷'], ['NED', '🇳🇱'], ['FRA', '🇫🇷'], ['SWE', '🇸🇪']];

function computeSalary(skill: number): number {
  if (skill >= 94) return Math.round((20 + ((skill - 94) / 6) * 35) * 1_000_000);
  if (skill >= 80) return Math.round((3 + ((skill - 80) / 8) * 5) * 1_000_000);
  if (skill >= 70) return Math.round((1.5 + ((skill - 70) / 6) * 1.0) * 1_000_000);
  return Math.max(800_000, Math.round((skill / 70) * 1_500_000));
}

export function generateMarketDrivers(): MarketDriver[] {
  const drivers: MarketDriver[] = [];
  for (let i = 0; i < 60; i++) {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 7) % LAST_NAMES.length];
    const [nat, flag] = NATIONALITIES[i % NATIONALITIES.length];
    const age = 18 + ((i * 7 + 3) % 25);
    const skill = i < 5 ? 94 + (i % 5) : i < 22 ? 80 + (i % 9) : i < 42 ? 70 + (i % 7) : 62 + (i % 14);
    const ageFactor = Math.max(0, (42 - age) / 24);
    const development_potential = Math.min(95, Math.max(30, Math.round(35 + ageFactor * 55 + ((i * 11) % 12) - 5)));
    const clamp = (d: number) => Math.max(35, Math.min(99, skill + d));
    drivers.push({
      id: `drv_${i + 1}`, name: `${first} ${last}`, nationality: nat, flag, age, number: 4 + ((i * 3) % 95),
      skill, skills: { pace: clamp(((i * 3) % 9) - 4), racecraft: clamp(((i * 5) % 9) - 4), consistency: clamp(((i * 7) % 9) - 4), wet_weather: clamp(((i * 13) % 15) - 7), overtaking: clamp(((i * 2) % 9) - 4), defence: clamp(((i * 4) % 9) - 4) },
      development_potential, base_salary: computeSalary(skill), contractRacesLeft: 12 + (i % 13),
      form: i % 3 === 0 ? 'up' : i % 3 === 1 ? 'steady' : 'down', teamId: null,
    });
  }
  return drivers;
}

export const INITIAL_MARKET_DRIVERS: MarketDriver[] = generateMarketDrivers();
