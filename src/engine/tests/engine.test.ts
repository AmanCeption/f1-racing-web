import { describe, expect, it } from 'vitest';
import { AITeamBlueprint, createAICarEntries } from '../ai';
import { applyBudgetDelta } from '../economy';
import { simulateFullRace } from '../race';
import { simulateAISeason } from '../season';
import { CarEntry, CircuitDNA } from '../types';

const MONACO_CIRCUIT: CircuitDNA = {
  id: 'monaco',
  round: 8,
  name: 'Monte Harbor',
  laps: 40,
  sprint: false,
  overtaking_mod: 0.25,
  engine_mod: 0.7,
  weather_volatile: false,
  tyre_stress: 0.8,
};

const MONZA_CIRCUIT: CircuitDNA = {
  id: 'monza',
  round: 16,
  name: 'Temple High Speed',
  laps: 40,
  sprint: false,
  overtaking_mod: 1.3,
  engine_mod: 1.35,
  weather_volatile: false,
  tyre_stress: 0.8,
};

const SAMPLE_TEAMS: AITeamBlueprint[] = [
  {
    id: 'apex',
    name: 'Apex Motorsport',
    tier: 1,
    personality: 'aggressive',
    strengths: ['engine', 'aerodynamics'],
    weaknesses: ['reliability'],
    lore: 'Top tier',
    drivers: [
      {
        id: 'd1',
        name: 'Lukas Lind',
        skills: {
          pace: 92,
          racecraft: 90,
          consistency: 89,
          wet_weather: 88,
          overtaking: 91,
          defence: 86,
        },
        strategy: 'aggressive',
      },
      {
        id: 'd2',
        name: 'Tomasz Kowal',
        skills: {
          pace: 88,
          racecraft: 87,
          consistency: 86,
          wet_weather: 85,
          overtaking: 86,
          defence: 84,
        },
        strategy: '1stop',
      },
    ],
  },
  {
    id: 'sandstorm',
    name: 'Sandstorm Racing',
    tier: 3,
    personality: 'erratic',
    strengths: ['engine'],
    weaknesses: ['reliability'],
    lore: 'Tier 3',
    drivers: [
      {
        id: 'd3',
        name: 'Tariq Mansoor',
        skills: {
          pace: 66,
          racecraft: 65,
          consistency: 58,
          wet_weather: 64,
          overtaking: 67,
          defence: 62,
        },
        strategy: 'balanced',
      },
      {
        id: 'd4',
        name: 'Mateo Silva',
        skills: {
          pace: 64,
          racecraft: 63,
          consistency: 60,
          wet_weather: 62,
          overtaking: 63,
          defence: 61,
        },
        strategy: '1stop',
      },
    ],
  },
];

describe('F1 Simulation Engine', () => {
  it('produces identical results for the same seed', () => {
    const carsA = createAICarEntries(SAMPLE_TEAMS, 'sunny', 100);
    const carsB = createAICarEntries(SAMPLE_TEAMS, 'sunny', 100);
    const resA = simulateFullRace(carsA, MONZA_CIRCUIT, 424242, 'sunny');
    const resB = simulateFullRace(carsB, MONZA_CIRCUIT, 424242, 'sunny');

    expect(resA.classifications.map((c) => c.driverId)).toEqual(
      resB.classifications.map((c) => c.driverId)
    );
    expect(resA.classifications[0].total_time).toBeCloseTo(
      resB.classifications[0].total_time,
      6
    );
  });

  it('produces far fewer overtakes at Monaco than at Monza', () => {
    let monacoOvertakes = 0;
    let monzaOvertakes = 0;

    for (let s = 1; s <= 25; s++) {
      const m1 = simulateFullRace(
        createAICarEntries(SAMPLE_TEAMS, 'sunny', s * 11),
        MONACO_CIRCUIT,
        s * 101,
        'sunny'
      );
      const m2 = simulateFullRace(
        createAICarEntries(SAMPLE_TEAMS, 'sunny', s * 11),
        MONZA_CIRCUIT,
        s * 101,
        'sunny'
      );
      monacoOvertakes += m1.events.filter((e) => e.type === 'overtake').length;
      monzaOvertakes += m2.events.filter((e) => e.type === 'overtake').length;
    }

    expect(monacoOvertakes).toBeLessThan(monzaOvertakes);
  });

  it('favors drivers with high wet_weather skill in heavy rain', () => {
    let wetSpecialistWinsOrTop2 = 0;
    const trials = 30;

    for (let t = 1; t <= trials; t++) {
      const wetAce: CarEntry = {
        id: 'wet_ace',
        driverId: 'wet_ace',
        driverName: 'Rain Master',
        teamId: 't_wet',
        teamName: 'Aqua Team',
        tier: 2,
        isPlayer: false,
        skills: {
          pace: 75,
          racecraft: 75,
          consistency: 78,
          wet_weather: 99,
          overtaking: 75,
          defence: 75,
        },
        car: {
          engine: 76,
          aerodynamics: 76,
          chassis: 76,
          reliability: 85,
          tyre_mgmt: 80,
          pit_crew: 76,
        },
        staff_modifier: 1.0,
        strategy: 'balanced',
        paceMode: 'normal',
        current_tyre: 'wet',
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
      };

      const dryOnly: CarEntry = {
        ...wetAce,
        id: 'dry_only',
        driverId: 'dry_only',
        driverName: 'Dry Only',
        teamId: 't_dry',
        teamName: 'Sun Team',
        skills: { ...wetAce.skills, wet_weather: 35 },
        gridPosition: 2,
      };

      const summary = simulateFullRace([wetAce, dryOnly], MONZA_CIRCUIT, t * 999, 'heavy_rain');
      const aceEntry = summary.classifications.find((c) => c.driverId === 'wet_ace');
      const dryEntry = summary.classifications.find((c) => c.driverId === 'dry_only');
      if (aceEntry && dryEntry && !aceEntry.dnf && (dryEntry.dnf || aceEntry.total_time < dryEntry.total_time)) {
        wetSpecialistWinsOrTop2 += 1;
      }
    }

    expect(wetSpecialistWinsOrTop2).toBeGreaterThan(trials * 0.65);
  });

  it('gives near-zero DNF when reliability is 100', () => {
    const reliableCar: CarEntry = {
      id: 'rel1',
      driverId: 'rel1',
      driverName: 'Iron Driver',
      teamId: 't_rel',
      teamName: 'Solid Works',
      tier: 1,
      isPlayer: true,
      skills: {
        pace: 85,
        racecraft: 85,
        consistency: 85,
        wet_weather: 85,
        overtaking: 85,
        defence: 85,
      },
      car: {
        engine: 85,
        aerodynamics: 85,
        chassis: 85,
        reliability: 100,
        tyre_mgmt: 85,
        pit_crew: 85,
      },
      staff_modifier: 1.0,
      strategy: '1stop',
      paceMode: 'normal',
      current_tyre: 'hard',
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
    };

    let dnfs = 0;
    for (let i = 1; i <= 50; i++) {
      const res = simulateFullRace([{ ...reliableCar }], MONZA_CIRCUIT, i * 313, 'sunny');
      if (res.classifications[0].dnf) dnfs += 1;
    }

    expect(dnfs).toBeLessThanOrEqual(4);
  });

  it('never lets budget go negative silently', () => {
    expect(applyBudgetDelta(5_000_000, -12_000_000)).toBe(0);
    expect(applyBudgetDelta(10_000_000, -3_000_000)).toBe(7_000_000);
  });

  it('runs a multi-round AI season cleanly', () => {
    const tracker = simulateAISeason(SAMPLE_TEAMS, [MONACO_CIRCUIT, MONZA_CIRCUIT], 777);
    expect(tracker.rounds.length).toBe(2);
    expect(tracker.getConstructorStandings().length).toBe(2);
  });
});
