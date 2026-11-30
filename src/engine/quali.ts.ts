import { TYRE_PACE, WEATHER_TYRE_BONUS } from './balance';
import { SeededRNG } from './rng';
import { CarEntry, CircuitDNA, QualiLapRecord, QualiResult, TyreCompound, WeatherCondition } from './types';

function pickQualiTyre(weather: WeatherCondition): TyreCompound {
  if (weather === 'light_rain') return 'intermediate';
  if (weather === 'heavy_rain') return 'wet';
  if (weather === 'mixed') return 'medium';
  return 'soft';
}

function simulateSingleQualiLap(
  car: CarEntry,
  weather: WeatherCondition,
  tyre: TyreCompound,
  mult: number,
  rng: SeededRNG
): number {
  const { engine, aerodynamics, chassis, pit_crew, tyre_mgmt } = car.car;
  const car_perf =
    engine * 0.28 + aerodynamics * 0.3 + chassis * 0.22 + pit_crew * 0.1 + tyre_mgmt * 0.1;

  const isWetOrMixed = weather === 'light_rain' || weather === 'heavy_rain' || weather === 'mixed';
  const driver = isWetOrMixed
    ? car.skills.pace * 0.35 + car.skills.consistency * 0.25 + car.skills.wet_weather * 0.4
    : car.skills.pace * 0.55 + car.skills.consistency * 0.3 + car.skills.racecraft * 0.15;

  const combined = (car_perf * 0.55 + driver * 0.45) * car.staff_modifier;
  const tyrePace = TYRE_PACE[tyre];
  const weatherBonus = WEATHER_TYRE_BONUS[weather][tyre];
  const base = (91 - combined * 0.09) / Math.max(0.25, tyrePace * weatherBonus);
  const sigma = tyre === 'soft' ? 0.2 : 0.3;
  return Math.max(60, (base + rng.gauss(0, sigma)) * mult);
}

function bestOfThree(
  car: CarEntry,
  weather: WeatherCondition,
  tyre: TyreCompound,
  mult: number,
  rng: SeededRNG
): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 3; i++) {
    const t = simulateSingleQualiLap(car, weather, tyre, mult, rng);
    if (t < best) best = t;
  }
  return best;
}

export function simulateQualifying(
  cars: readonly CarEntry[],
  circuit: CircuitDNA,
  weather: WeatherCondition,
  rng: SeededRNG
): QualiResult {
  const tyre = pickQualiTyre(weather);
  const n = cars.length;

  const q1Map = new Map<string, number>();
  const q2Map = new Map<string, number>();
  const q3Map = new Map<string, number>();
  const eliminatedMap = new Map<string, 'Q1' | 'Q2' | null>();

  for (const c of cars) {
    eliminatedMap.set(c.driverId, null);
  }

  let survivors = [...cars];

  if (n >= 6) {
    // Q1
    for (const c of survivors) {
      q1Map.set(c.driverId, bestOfThree(c, weather, tyre, 1.0, rng));
    }
    survivors.sort((a, b) => (q1Map.get(a.driverId) ?? 999) - (q1Map.get(b.driverId) ?? 999));
    const q1ElimCount = Math.min(
      Math.max(0, survivors.length - 2),
      Math.max(1, Math.round(survivors.length * 0.2))
    );
    const q1Eliminated = survivors.slice(survivors.length - q1ElimCount);
    for (const c of q1Eliminated) {
      eliminatedMap.set(c.driverId, 'Q1');
    }
    survivors = survivors.slice(0, survivors.length - q1ElimCount);

    // Q2
    const q2Mult = rng.range(0.994, 0.999);
    for (const c of survivors) {
      q2Map.set(c.driverId, bestOfThree(c, weather, tyre, q2Mult, rng));
    }
    survivors.sort((a, b) => (q2Map.get(a.driverId) ?? 999) - (q2Map.get(b.driverId) ?? 999));
    const maxElimToKeepAtLeast2 = Math.max(0, survivors.length - 2);
    const q2ElimCount = Math.min(
      maxElimToKeepAtLeast2,
      Math.max(1, Math.round(survivors.length * 0.3))
    );
    const q2Eliminated = survivors.slice(survivors.length - q2ElimCount);
    for (const c of q2Eliminated) {
      eliminatedMap.set(c.driverId, 'Q2');
    }
    survivors = survivors.slice(0, survivors.length - q2ElimCount).slice(0, 10);

    // Q3
    const q3Mult = rng.range(0.992, 0.998);
    for (const c of survivors) {
      q3Map.set(c.driverId, bestOfThree(c, weather, tyre, q3Mult, rng));
    }
  } else if (n >= 3 && n <= 5) {
    // Skip Q1 -> Q2
    const q2Mult = rng.range(0.994, 0.999);
    for (const c of survivors) {
      q2Map.set(c.driverId, bestOfThree(c, weather, tyre, q2Mult, rng));
    }
    survivors.sort((a, b) => (q2Map.get(a.driverId) ?? 999) - (q2Map.get(b.driverId) ?? 999));
    const q3Count = Math.min(survivors.length, Math.max(2, survivors.length - 1));
    const q2Eliminated = survivors.slice(q3Count);
    for (const c of q2Eliminated) {
      eliminatedMap.set(c.driverId, 'Q2');
    }
    survivors = survivors.slice(0, q3Count);

    const q3Mult = rng.range(0.992, 0.998);
    for (const c of survivors) {
      q3Map.set(c.driverId, bestOfThree(c, weather, tyre, q3Mult, rng));
    }
  } else {
    // 2 or fewer -> single shootout
    for (const c of survivors) {
      q3Map.set(c.driverId, bestOfThree(c, weather, tyre, 1.0, rng));
    }
  }

  const records: QualiLapRecord[] = cars.map((c) => {
    const q1Time = q1Map.get(c.driverId) ?? null;
    const q2Time = q2Map.get(c.driverId) ?? null;
    const q3Time = q3Map.get(c.driverId) ?? null;
    const candidates = [q3Time, q2Time, q1Time].filter((v): v is number => v !== null);
    const bestTime = candidates.length > 0 ? Math.min(...candidates) : 999;
    return {
      driverId: c.driverId,
      driverName: c.driverName,
      teamId: c.teamId,
      teamName: c.teamName,
      q1Time,
      q2Time,
      q3Time,
      bestTime,
      eliminatedIn: eliminatedMap.get(c.driverId) ?? null,
      gridPosition: 0,
    };
  });

  // Sort: Q3 runners first by q3Time, then Q2-only by q2Time, then Q1-only by q1Time
  records.sort((a, b) => {
    const aStage = a.q3Time !== null ? 3 : a.q2Time !== null ? 2 : 1;
    const bStage = b.q3Time !== null ? 3 : b.q2Time !== null ? 2 : 1;
    if (aStage !== bStage) return bStage - aStage;
    return a.bestTime - b.bestTime;
  });

  records.forEach((rec, index) => {
    rec.gridPosition = index + 1;
  });

  return {
    circuitId: circuit.id,
    weather,
    records,
    gridOrder: records.map((r) => r.driverId),
  };
}