import { createAICarEntries, AITeamBlueprint } from './ai';
import { SPRINT_ROUNDS_0_BASED } from './balance';
import { simulateQualifying } from './quali';
import { RaceSession } from './race';
import { createRNG } from './rng';
import {
  CarEntry,
  CircuitDNA,
  DifficultyLevel,
  QualiResult,
  RaceSummary,
} from './types';

export interface DriverStandingRow {
  driverId: string;
  driverName: string;
  teamId: string;
  teamName: string;
  tier: number;
  points: number;
  wins: number;
  podiums: number;
  fastestLaps: number;
}

export interface ConstructorStandingRow {
  teamId: string;
  teamName: string;
  tier: number;
  points: number;
  wins: number;
}

export interface RoundSimulationOutput {
  roundIndex: number;
  circuit: CircuitDNA;
  isSprint: boolean;
  quali: QualiResult;
  race: RaceSummary;
}

export class SeasonTracker {
  public readonly drivers = new Map<string, DriverStandingRow>();
  public readonly constructors = new Map<string, ConstructorStandingRow>();
  public readonly rounds: RoundSimulationOutput[] = [];

  public recordRace(roundIndex: number, circuit: CircuitDNA, quali: QualiResult, race: RaceSummary): void {
    const isSprint = (SPRINT_ROUNDS_0_BASED as readonly number[]).includes(roundIndex);
    this.rounds.push({ roundIndex, circuit, isSprint, quali, race });

    for (const entry of race.classifications) {
      const existingD = this.drivers.get(entry.driverId) ?? {
        driverId: entry.driverId,
        driverName: entry.driverName,
        teamId: entry.teamId,
        teamName: entry.teamName,
        tier: 0,
        points: 0,
        wins: 0,
        podiums: 0,
        fastestLaps: 0,
      };
      existingD.points += entry.points;
      if (!entry.dnf && entry.position === 1) existingD.wins += 1;
      if (!entry.dnf && entry.position <= 3) existingD.podiums += 1;
      if (entry.fastestLap) existingD.fastestLaps += 1;
      this.drivers.set(entry.driverId, existingD);

      const existingC = this.constructors.get(entry.teamId) ?? {
        teamId: entry.teamId,
        teamName: entry.teamName,
        tier: 0,
        points: 0,
        wins: 0,
      };
      existingC.points += entry.points;
      if (!entry.dnf && entry.position === 1) existingC.wins += 1;
      this.constructors.set(entry.teamId, existingC);
    }
  }

  public getDriverStandings(): DriverStandingRow[] {
    return [...this.drivers.values()].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.podiums - a.podiums;
    });
  }

  public getConstructorStandings(): ConstructorStandingRow[] {
    return [...this.constructors.values()].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return b.wins - a.wins;
    });
  }
}

export function simulateAISeason(
  teams: readonly AITeamBlueprint[],
  calendar: readonly CircuitDNA[],
  seed: number,
  difficulty: DifficultyLevel = 'pro'
): SeasonTracker {
  const tracker = new SeasonTracker();
  const rng = createRNG(seed);

  for (let roundIdx = 0; roundIdx < calendar.length; roundIdx++) {
    const circuit = calendar[roundIdx];
    const roundSeed = rng.int(1, 2_147_483_646);
    const qualiSeed = rng.int(1, 2_147_483_646);
    const weather =
      circuit.weather_volatile && rng.chance(0.35)
        ? rng.pick(['light_rain', 'mixed', 'heavy_rain'] as const)
        : 'sunny';

    const cars: CarEntry[] = createAICarEntries(teams, weather, roundSeed, difficulty);
    const quali = simulateQualifying(cars, circuit, weather, createRNG(qualiSeed));

    quali.gridOrder.forEach((driverId, index) => {
      const car = cars.find((c) => c.driverId === driverId);
      if (car) car.gridPosition = index + 1;
    });

    const session = new RaceSession(cars, circuit, roundSeed + 77, weather);
    const race = session.runToCompletion();
    tracker.recordRace(roundIdx, circuit, quali, race);

    for (const entry of race.classifications) {
      const dRow = tracker.drivers.get(entry.driverId);
      const matchedCar = cars.find((c) => c.driverId === entry.driverId);
      if (dRow && matchedCar) dRow.tier = matchedCar.tier;

      const cRow = tracker.constructors.get(entry.teamId);
      if (cRow && matchedCar) cRow.tier = matchedCar.tier;
    }
  }

  return tracker;
}
