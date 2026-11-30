import {
  DNF_REASONS,
  MAX_STOPS_BY_STRATEGY,
  PACE_MODE_MODIFIERS,
  POINTS_TABLE,
  STRATEGY_WINDOWS_PCT,
  WEATHER_PROBABILITIES,
  isWetWeather,
} from './balance';
import { advanceTyreWear, simulateRaceLapTime } from './lap';
import { createRNG, SeededRNG } from './rng';
import {
  CarEntry,
  CircuitDNA,
  LapCarSnapshot,
  LapSnapshot,
  PitWallCommand,
  RaceEvent,
  RaceResultEntry,
  RaceSummary,
  TyreCompound,
  WeatherCondition,
} from './types';

export function rollWeather(circuit: CircuitDNA, rng: SeededRNG): WeatherCondition {
  const weights = WEATHER_PROBABILITIES.map((w) => {
    if (!circuit.weather_volatile) return w.weight;
    if (w.condition === 'light_rain' || w.condition === 'heavy_rain' || w.condition === 'mixed') {
      return w.weight * 1.65;
    }
    if (w.condition === 'sunny') {
      return w.weight * 0.65;
    }
    return w.weight;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng.range(0, total);
  for (let i = 0; i < WEATHER_PROBABILITIES.length; i++) {
    r -= weights[i];
    if (r <= 0) return WEATHER_PROBABILITIES[i].condition;
  }
  return 'sunny';
}

function chooseNextTyre(
  car: CarEntry,
  weather: WeatherCondition,
  lapsRemaining: number
): TyreCompound {
  if (car.nextTyreOverride) {
    const chosen = car.nextTyreOverride;
    car.nextTyreOverride = undefined;
    return chosen;
  }
  if (weather === 'heavy_rain') return 'wet';
  if (weather === 'light_rain') return 'intermediate';
  if (lapsRemaining <= 15) return 'soft';
  if (lapsRemaining <= 30) return 'medium';
  if (car.strategy === 'conservative') return 'hard';
  return 'medium';
}

function shouldPlannedPit(car: CarEntry, lap: number, totalLaps: number): boolean {
  const maxStops = MAX_STOPS_BY_STRATEGY[car.strategy];
  if (car.pit_stops_done >= maxStops) return false;
  const windows = STRATEGY_WINDOWS_PCT[car.strategy];
  const targetLapFloat = windows[car.pit_stops_done] * totalLaps;
  if (targetLapFloat === undefined) return false;
  return Math.abs(lap - targetLapFloat) <= 2 && lap >= targetLapFloat - 2;
}

function performPitStop(
  car: CarEntry,
  weather: WeatherCondition,
  lapsRemaining: number,
  rng: SeededRNG
): number {
  const basePit = rng.gauss(25 - car.car.pit_crew * 0.1, 1.5);
  const errorPenalty = rng.chance(0.05) ? rng.range(3, 8) : 0;
  const totalPitLoss = Math.max(14, basePit + errorPenalty);
  car.total_time += totalPitLoss;
  car.pit_stops_done += 1;
  car.current_tyre = chooseNextTyre(car, weather, lapsRemaining);
  car.tyre_wear = 0;
  car.tyre_age = 0;
  car.pitRequestedNextLap = false;
  return totalPitLoss;
}

export class RaceSession {
  public readonly circuit: CircuitDNA;
  public readonly seed: number;
  public readonly rng: SeededRNG;
  public readonly cars: CarEntry[];
  public weather: WeatherCondition;
  public readonly initialWeather: WeatherCondition;
  public currentLap = 0;
  public safetyCar: 'none' | 'sc' | 'vsc' | 'red_flag' = 'none';
  private scRemainingLaps = 0;
  private redFlagUsed = false;
  private mixedTransitionDone = false;
  private fastestLapDriverId: string | null = null;
  private fastestLapTime = Number.POSITIVE_INFINITY;
  private readonly history: LapSnapshot[] = [];
  private readonly allEvents: RaceEvent[] = [];

  constructor(
    cars: CarEntry[],
    circuit: CircuitDNA,
    seed: number,
    forcedWeather?: WeatherCondition
  ) {
    this.circuit = circuit;
    this.seed = seed;
    this.rng = createRNG(seed);
    this.cars = cars.map((c) => ({
      ...c,
      skills: { ...c.skills },
      car: { ...c.car },
      setup: { ...c.setup },
      total_time: 0,
      lastLapTime: 0,
      bestLapTime: null,
      laps_led: 0,
      dnf: false,
      pitRequestedNextLap: false,
    }));

    // Sort by grid position and run formation + start
    this.cars.sort((a, b) => a.gridPosition - b.gridPosition);
    this.weather = forcedWeather ?? rollWeather(circuit, this.rng);
    this.initialWeather = this.weather;

    const startEvents = this.runFormationAndStart();
    this.allEvents.push(...startEvents);
  }

  private runFormationAndStart(): RaceEvent[] {
    const events: RaceEvent[] = [];

    // Formation lap tyre warm-up & false-start check
    for (const car of this.cars) {
      let warmUp = 0;
      if (car.current_tyre === 'soft') warmUp = this.rng.range(0.05, 0.15);
      else if (car.current_tyre === 'medium') warmUp = this.rng.range(0.0, 0.08);
      else if (car.current_tyre === 'hard') warmUp = this.rng.range(-0.05, 0.04);
      else warmUp = this.rng.range(0.0, 0.06);

      car.tyre_wear = Math.max(0, Math.min(1, car.tyre_wear - warmUp * 0.02));

      // Small false-start chance (~0.4%)
      if (this.rng.chance(0.004)) {
        car.total_time += 5.0;
        events.push({
          lap: 0,
          type: 'formation',
          message: `${car.driverName} jumped the start (+5.0s penalty)`,
          carIds: [car.id],
        });
      }
    }

    // Race start: grid-position launch, wheelspin, and lap-1 incident chance
    const totalCars = Math.max(1, this.cars.length);
    for (const car of this.cars) {
      const gridFactor = (car.gridPosition - 1) / totalCars;
      const launchSkill = (car.skills.pace * 0.4 + car.skills.racecraft * 0.6) / 100;
      const launchTime =
        (4.2 + gridFactor * 1.4 - launchSkill * 0.45) + this.rng.gauss(0, 0.25);

      const wetSpinRisk = isWetWeather(this.weather) ? 0.12 : 0.04;
      const wheelspin = this.rng.chance(wetSpinRisk * (1 - launchSkill * 0.5))
        ? this.rng.range(0.3, 1.1)
        : 0;

      car.total_time += Math.max(2.5, launchTime + wheelspin);
    }

    // Lap-1 incident chance driven by driver consistency/racecraft and weather
    for (const car of this.cars) {
      const incidentBase = isWetWeather(this.weather) ? 0.025 : 0.012;
      const risk =
        incidentBase *
        (1.3 - (car.skills.consistency * 0.6 + car.skills.racecraft * 0.4) / 120);
      if (this.rng.chance(risk)) {
        if (this.rng.chance(0.35)) {
          car.dnf = true;
          car.dnfReason = 'Collision damage';
          events.push({
            lap: 1,
            type: 'dnf',
            message: `${car.driverName} out on opening lap (Collision damage)`,
            carIds: [car.id],
          });
        } else {
          car.total_time += this.rng.range(4, 11);
          events.push({
            lap: 1,
            type: 'start',
            message: `${car.driverName} caught in opening-lap traffic`,
            carIds: [car.id],
          });
        }
      }
    }

    this.cars.sort((a, b) => {
      if (a.dnf !== b.dnf) return a.dnf ? 1 : -1;
      return a.total_time - b.total_time;
    });

    return events;
  }

  public applyPitWallCommands(commands: readonly PitWallCommand[]): void {
    for (const cmd of commands) {
      const car = this.cars.find((c) => c.id === cmd.carId || c.driverId === cmd.carId);
      if (!car || car.dnf) continue;
      if (cmd.strategy) car.strategy = cmd.strategy;
      if (cmd.paceMode) car.paceMode = cmd.paceMode;
      if (cmd.nextTyre) car.nextTyreOverride = cmd.nextTyre;
      if (cmd.boxNow) car.pitRequestedNextLap = true;
    }
  }

  public isFinished(): boolean {
    return this.currentLap >= this.circuit.laps;
  }

  public advanceLap(commands: readonly PitWallCommand[] = []): LapSnapshot | null {
    if (this.isFinished()) return null;

    this.applyPitWallCommands(commands);
    this.currentLap += 1;
    const lap = this.currentLap;
    const totalLaps = this.circuit.laps;
    const lapEvents: RaceEvent[] = [];

    // Mixed weather transition at lap = total/3
    if (
      !this.mixedTransitionDone &&
      this.weather === 'mixed' &&
      lap >= Math.floor(totalLaps / 3)
    ) {
      this.mixedTransitionDone = true;
      this.weather = this.rng.chance(0.5) ? 'light_rain' : 'sunny';
      lapEvents.push({
        lap,
        type: 'weather_change',
        message: `Weather shifted to ${this.weather.replace('_', ' ')}`,
      });
    }

    // Safety car / VSC / Red flag state machine
    if (this.scRemainingLaps > 0) {
      this.scRemainingLaps -= 1;
      if (this.scRemainingLaps === 0) {
        this.safetyCar = 'none';
      }
    } else {
      this.safetyCar = 'none';
      if (!this.redFlagUsed && lap > 5 && this.rng.chance(0.005)) {
        this.redFlagUsed = true;
        this.safetyCar = 'red_flag';
        this.scRemainingLaps = 1;
        lapEvents.push({
          lap,
          type: 'red_flag',
          message: `RED FLAG on lap ${lap}!`,
        });
      } else if (this.rng.chance(0.04)) {
        this.safetyCar = 'sc';
        this.scRemainingLaps = this.rng.int(3, 7);
        lapEvents.push({
          lap,
          type: 'safety_car',
          message: `Safety Car deployed (${this.scRemainingLaps} laps)`,
        });
      } else if (this.rng.chance(0.02)) {
        this.safetyCar = 'vsc';
        this.scRemainingLaps = this.rng.int(1, 3);
        lapEvents.push({
          lap,
          type: 'vsc',
          message: `Virtual Safety Car deployed`,
        });
      }
    }

    const pittedThisLapSet = new Set<string>();

    // Simulate lap times, DNF checks, tyre wear, and pit stops
    for (const car of this.cars) {
      if (car.dnf) continue;

      const paceMod = PACE_MODE_MODIFIERS[car.paceMode];
      const dnfProb =
        (0.003 + (100 - car.car.reliability) / 2000 + (lap / totalLaps) * 0.002) *
        paceMod.dnfMult;

      if (this.rng.chance(dnfProb)) {
        car.dnf = true;
        car.dnfReason = this.rng.pick(DNF_REASONS);
        lapEvents.push({
          lap,
          type: 'dnf',
          message: `${car.driverName} retired: ${car.dnfReason}`,
          carIds: [car.id],
        });
        continue;
      }

      const lapTime = simulateRaceLapTime(
        car,
        this.circuit,
        this.weather,
        this.rng,
        this.safetyCar
      );
      car.total_time += lapTime;
      car.lastLapTime = lapTime;
      if (car.bestLapTime === null || lapTime < car.bestLapTime) {
        car.bestLapTime = lapTime;
      }

      if (this.safetyCar === 'none' && lapTime < this.fastestLapTime) {
        this.fastestLapTime = lapTime;
        this.fastestLapDriverId = car.driverId;
      }

      advanceTyreWear(car, this.circuit, this.weather, car.paceMode);

      const lapsRemaining = totalLaps - lap;
      const maxStops = MAX_STOPS_BY_STRATEGY[car.strategy];
      const forcedPit = car.tyre_wear >= 0.85;
      const scPit =
        this.safetyCar === 'sc' && car.tyre_age > 15 && car.pit_stops_done < maxStops;
      const plannedPit = shouldPlannedPit(car, lap, totalLaps);
      const manualPit = car.pitRequestedNextLap;

      if (lapsRemaining > 0 && (manualPit || forcedPit || scPit || plannedPit)) {
        const pitLoss = performPitStop(car, this.weather, lapsRemaining, this.rng);
        pittedThisLapSet.add(car.id);
        lapEvents.push({
          lap,
          type: 'pit',
          message: `${car.driverName} boxed for ${car.current_tyre} (+${pitLoss.toFixed(1)}s)`,
          carIds: [car.id],
        });
      }
    }

    // Overtakes every 3 laps, not under SC/VSC/Red Flag, 30% attempt chance per adjacent pair
    const activeCars = this.cars.filter((c) => !c.dnf).sort((a, b) => a.total_time - b.total_time);
    if (lap % 3 === 0 && this.safetyCar === 'none' && activeCars.length > 1) {
      const leaderTime = activeCars[0].total_time;
      for (let i = 1; i < activeCars.length; i++) {
        const attacker = activeCars[i];
        const defender = activeCars[i - 1];
        if (attacker.dnf || defender.dnf) continue;

        if (this.rng.chance(0.3)) {
          const attack =
            attacker.skills.overtaking * 0.5 +
            attacker.skills.pace * 0.3 +
            attacker.skills.racecraft * 0.2;
          const defend =
            defender.skills.defence * 0.5 +
            defender.skills.consistency * 0.3 +
            defender.skills.racecraft * 0.2;

          const car_gap =
            (attacker.car.engine + attacker.car.aerodynamics) / 2 -
            (defender.car.engine + defender.car.aerodynamics) / 2;
          const gapToLeader = Math.max(0, attacker.total_time - leaderTime);
          const gap_bonus = Math.max(0, (1 - gapToLeader) * 20);

          const attScore =
            (attack + car_gap * 0.3 + gap_bonus + this.rng.gauss(0, 10)) *
            this.circuit.overtaking_mod;
          const defScore = defend + this.rng.gauss(0, 10);

          if (attScore > defScore && attacker.total_time >= defender.total_time) {
            const temp = attacker.total_time;
            attacker.total_time = Math.max(0.1, defender.total_time - 0.15);
            defender.total_time = temp + 0.1;

            lapEvents.push({
              lap,
              type: 'overtake',
              message: `${attacker.driverName} overtook ${defender.driverName}`,
              carIds: [attacker.id, defender.id],
            });
          }
        }
      }
    }

    // Sort standings & count lap led
    this.cars.sort((a, b) => {
      if (a.dnf !== b.dnf) return a.dnf ? 1 : -1;
      return a.total_time - b.total_time;
    });

    const raceLeader = this.cars.find((c) => !c.dnf);
    if (raceLeader) {
      raceLeader.laps_led += 1;
    }

    const leaderTime = raceLeader ? raceLeader.total_time : 0;
    const standings: LapCarSnapshot[] = this.cars.map((c, idx) => ({
      carId: c.id,
      driverId: c.driverId,
      driverName: c.driverName,
      teamId: c.teamId,
      teamName: c.teamName,
      position: idx + 1,
      gapToLeader: c.dnf ? 0 : Math.max(0, c.total_time - leaderTime),
      total_time: c.total_time,
      lastLapTime: c.lastLapTime,
      tyre: c.current_tyre,
      tyre_wear: c.tyre_wear,
      tyre_age: c.tyre_age,
      pit_stops_done: c.pit_stops_done,
      dnf: c.dnf,
      dnfReason: c.dnfReason,
      pittedThisLap: pittedThisLapSet.has(c.id),
    }));

    this.allEvents.push(...lapEvents);

    const snapshot: LapSnapshot = {
      lap,
      weather: this.weather,
      safetyCar: this.safetyCar,
      standings,
      events: lapEvents,
    };

    this.history.push(snapshot);
    return snapshot;
  }

  public runToCompletion(
    commandProvider?: (lap: number, snapshot: LapSnapshot) => PitWallCommand[]
  ): RaceSummary {
    while (!this.isFinished()) {
      const prevSnap = this.history[this.history.length - 1];
      const cmds = prevSnap && commandProvider ? commandProvider(this.currentLap + 1, prevSnap) : [];
      this.advanceLap(cmds);
    }
    return this.getSummary();
  }

  public getHistory(): readonly LapSnapshot[] {
    return this.history;
  }

  public getSummary(): RaceSummary {
    const classifications: RaceResultEntry[] = this.cars.map((c, idx) => {
      const position = idx + 1;
      const points = !c.dnf && position <= POINTS_TABLE.length ? POINTS_TABLE[position - 1] : 0;
      const fastestLap = !c.dnf && c.driverId === this.fastestLapDriverId;
      return {
        carId: c.id,
        driverId: c.driverId,
        driverName: c.driverName,
        teamId: c.teamId,
        teamName: c.teamName,
        isPlayer: c.isPlayer,
        gridPosition: c.gridPosition,
        position,
        points,
        fastestLap,
        bestLapTime: c.bestLapTime,
        total_time: c.total_time,
        pit_stops_done: c.pit_stops_done,
        laps_led: c.laps_led,
        dnf: c.dnf,
        dnfReason: c.dnfReason,
      };
    });

    return {
      circuit: this.circuit,
      seed: this.seed,
      initialWeather: this.initialWeather,
      finalWeather: this.weather,
      totalLaps: this.circuit.laps,
      fastestLapDriverId: this.fastestLapDriverId,
      redFlagTriggered: this.redFlagUsed,
      classifications,
      history: [...this.history],
      events: [...this.allEvents],
    };
  }
}

export function simulateFullRace(
  cars: CarEntry[],
  circuit: CircuitDNA,
  seed: number,
  forcedWeather?: WeatherCondition
): RaceSummary {
  const session = new RaceSession(cars, circuit, seed, forcedWeather);
  return session.runToCompletion();
}