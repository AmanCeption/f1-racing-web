import {
  PACE_MODE_MODIFIERS,
  TYRE_PACE,
  TYRE_WEAR,
  WEATHER_TYRE_BONUS,
  isWetWeather,
} from './balance';
import { SeededRNG } from './rng';
import { CarEntry, CircuitDNA, WeatherCondition } from './types';

export function computeCarPerf(car: CarEntry, circuit: CircuitDNA): number {
  const { engine, aerodynamics, chassis, reliability, tyre_mgmt, pit_crew } = car.car;
  return (
    engine * 0.25 * circuit.engine_mod +
    aerodynamics * 0.2 +
    chassis * 0.2 +
    reliability * 0.1 +
    tyre_mgmt * 0.15 +
    pit_crew * 0.1
  );
}

export function computeDriverPerf(car: CarEntry, weather: WeatherCondition): number {
  const { pace, racecraft, consistency, wet_weather } = car.skills;
  if (isWetWeather(weather)) {
    return pace * 0.3 + racecraft * 0.2 + consistency * 0.25 + wet_weather * 0.25;
  }
  return pace * 0.4 + racecraft * 0.3 + consistency * 0.3;
}

export function simulateRaceLapTime(
  car: CarEntry,
  circuit: CircuitDNA,
  weather: WeatherCondition,
  rng: SeededRNG,
  safetyCarMode: 'none' | 'sc' | 'vsc' | 'red_flag' = 'none'
): number {
  const car_perf = computeCarPerf(car, circuit);
  const driver_perf = computeDriverPerf(car, weather);
  const total_perf = (car_perf * 0.55 + driver_perf * 0.45) * car.staff_modifier;

  const base = 100 - total_perf * 0.15;
  const tyre_effect = TYRE_PACE[car.current_tyre] * WEATHER_TYRE_BONUS[weather][car.current_tyre];
  const degradation =
    car.tyre_wear * (1 + (100 - car.car.tyre_mgmt) / 200) * circuit.tyre_stress;
  const tyre_penalty = degradation * 8.0;

  const setup_effect =
    car.setup.wing_angle * -0.03 +
    car.setup.suspension * -0.02 +
    car.setup.tyre_pressure * -0.01 +
    car.setup.gear_ratio * -0.02;

  const paceMod = PACE_MODE_MODIFIERS[car.paceMode];
  const rawLap =
    base / Math.max(0.25, tyre_effect) +
    tyre_penalty +
    setup_effect +
    paceMod.lapDelta +
    rng.gauss(0, 0.3);

  const clampedLap = Math.max(70, rawLap);
  if (safetyCarMode === 'sc') {
    return clampedLap * 1.25;
  }
  if (safetyCarMode === 'vsc') {
    return clampedLap * 1.12;
  }
  return clampedLap;
}

export function advanceTyreWear(
  car: CarEntry,
  circuit: CircuitDNA,
  weather: WeatherCondition,
  paceMode: CarEntry['paceMode'] = car.paceMode
): void {
  const baseWear = TYRE_WEAR[car.current_tyre];
  const paceMod = PACE_MODE_MODIFIERS[paceMode];
  const wetMult = isWetWeather(weather) && car.current_tyre === 'wet' ? 0.85 : 1.0;
  const wearDelta = baseWear * circuit.tyre_stress * paceMod.wearMult * wetMult;
  car.tyre_wear = Math.min(1, Math.max(0, car.tyre_wear + wearDelta));
  car.tyre_age += 1;
}
