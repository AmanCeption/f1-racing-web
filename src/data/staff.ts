import { StaffRole } from '../engine/types';

export type StaffSpecialty = 'leadership' | 'engineering' | 'aero' | 'chassis' | 'power_unit' | 'strategy' | 'setup' | 'tyres' | 'commercial';

export interface StaffMember {
  id: string; name: string; role: StaffRole; nationality: string;
  skill: number; salary: number; performance_bonus: number; specialty: StaffSpecialty; hiredByPlayer: boolean;
}

const NAMES = ['Alistair Finch', 'Elena Rostova', 'Marco Bellini', 'Sonia Patel', 'Jonas Lind', 'Klara Novak', 'Mateo Cruz', 'Hana Sato', 'Gareth Hughes', 'Noor Al-Mansoor', 'Tobias Weber', 'Camille Laurent', 'Rohan Kulkarni', 'Ingrid Solberg', 'Diego Navarro', 'Farah Hassan', 'Lukas Hofstetter', 'Mei-Ling Zhou', 'Declan Murphy', 'Zara Khan', 'Andre Costa', 'Tessa Vermeulen', 'Bastian Krause', 'Ananya Rao', 'Nikolai Volkov', 'Carmen Diaz', 'Haruto Mori', 'Leila Haddad', 'Cedric Moreau', 'Petra Horvat'];
const NATIONALITIES = ['GBR', 'ITA', 'GER', 'IND', 'JPN', 'FRA', 'NED', 'SWE', 'ESP', 'CAN'];
const SPECIALTIES_BY_ROLE: Record<StaffRole, StaffSpecialty[]> = {
  team_principal: ['leadership', 'commercial', 'strategy'],
  technical_director: ['engineering', 'aero', 'chassis', 'power_unit'],
  head_of_strategy: ['strategy', 'tyres', 'setup'],
  chief_race_engineer: ['setup', 'engineering', 'tyres'],
};

export function computeStaffSalary(skill: number): number {
  const t = Math.max(0, Math.min(1, (skill - 60) / 40));
  return Math.round((1.4 + t * 18.6) * 1_000_000);
}

export function computeStaffBonus(skill: number): number {
  const t = Math.max(0, Math.min(1, (skill - 60) / 40));
  return Number((1.01 + t * 0.14).toFixed(4));
}

export function generateMarketStaff(): StaffMember[] {
  const roles: StaffRole[] = ['team_principal', 'technical_director', 'head_of_strategy', 'chief_race_engineer'];
  const list: StaffMember[] = [];
  let idx = 0;
  for (const role of roles) {
    for (let j = 0; j < 14; j++) {
      const skill = 60 + ((j * 3 + idx * 2) % 41);
      list.push({
        id: `stf_${role}_${j + 1}`, name: NAMES[idx % NAMES.length], role,
        nationality: NATIONALITIES[idx % NATIONALITIES.length], skill,
        salary: computeStaffSalary(skill), performance_bonus: computeStaffBonus(skill),
        specialty: SPECIALTIES_BY_ROLE[role][j % SPECIALTIES_BY_ROLE[role].length], hiredByPlayer: false,
      });
      idx += 1;
    }
  }
  return list;
}

export const INITIAL_MARKET_STAFF: StaffMember[] = generateMarketStaff();
