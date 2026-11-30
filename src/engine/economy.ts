import {
  DAILY_REWARD_BASE_MONEY,
  DAILY_REWARD_BASE_RP,
  DAILY_STREAK_MULTIPLIERS,
  DAY7_BONUS,
  FACILITY_UPGRADE_COSTS,
  WEEKLY_REWARD_RP,
} from './balance';

export interface SponsorContract {
  id: string;
  name: string;
  tier: 'small' | 'medium' | 'premium' | 'title';
  rewardMoney: number;
  penaltyMoney: number;
  minReputation: number;
  targetType: 'position_max' | 'position_exact' | 'points_min';
  targetValue: number;
  targetLabel: string;
}

export interface SponsorEvaluationOutcome {
  contractId: string;
  met: boolean;
  moneyDelta: number;
}

export function getFacilityUpgradeCost(currentLevel: number): number | null {
  if (currentLevel < 1 || currentLevel >= 5) return null;
  return FACILITY_UPGRADE_COSTS[currentLevel] ?? null;
}

export function evaluateSponsorAfterRace(
  contract: SponsorContract,
  bestFinishPosition: number | null,
  racePointsEarned: number
): SponsorEvaluationOutcome {
  let met = false;
  if (contract.targetType === 'position_max') {
    met = bestFinishPosition !== null && bestFinishPosition <= contract.targetValue;
  } else if (contract.targetType === 'position_exact') {
    met = bestFinishPosition === contract.targetValue;
  } else if (contract.targetType === 'points_min') {
    met = racePointsEarned >= contract.targetValue;
  }

  return {
    contractId: contract.id,
    met,
    moneyDelta: met ? contract.rewardMoney : -contract.penaltyMoney,
  };
}

export function computeDailyReward(
  currentStreak: number,
  lastClaimEpochMs: number | null,
  nowEpochMs: number
): {
  nextStreak: number;
  money: number;
  rp: number;
  reputation: number;
} {
  const fortyEightHoursMs = 48 * 60 * 60 * 1000;
  let nextStreak = 1;
  if (lastClaimEpochMs !== null && nowEpochMs - lastClaimEpochMs < fortyEightHoursMs) {
    nextStreak = (currentStreak % 7) + 1;
  }

  const mult = DAILY_STREAK_MULTIPLIERS[nextStreak] ?? 1.0;
  const money = Math.round(DAILY_REWARD_BASE_MONEY * mult) + (nextStreak === 7 ? DAY7_BONUS.money : 0);
  const rp = Math.round(DAILY_REWARD_BASE_RP * mult) + (nextStreak === 7 ? DAY7_BONUS.rp : 0);
  const reputation = nextStreak === 7 ? DAY7_BONUS.reputation : 0;

  return { nextStreak, money, rp, reputation };
}

export function computeWeeklyReward(): { rp: number } {
  return { rp: WEEKLY_REWARD_RP };
}

export function applyBudgetDelta(currentBudget: number, delta: number): number {
  return Math.max(0, currentBudget + delta);
}
