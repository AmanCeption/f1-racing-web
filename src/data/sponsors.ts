import { SponsorContract } from '../engine/economy';

export const SPONSORS_DATA: SponsorContract[] = [
  { id: 'sp_1', name: 'SpeedParts Co.', tier: 'small', rewardMoney: 2_000_000, penaltyMoney: 0, minReputation: 0, targetType: 'position_max', targetValue: 15, targetLabel: 'Finish <= P15' },
  { id: 'sp_2', name: 'TurboFuel Energy', tier: 'small', rewardMoney: 1_500_000, penaltyMoney: 0, minReputation: 0, targetType: 'position_max', targetValue: 18, targetLabel: 'Finish <= P18' },
  { id: 'sp_3', name: 'RaceGear Pro', tier: 'small', rewardMoney: 1_800_000, penaltyMoney: 200_000, minReputation: 0, targetType: 'position_max', targetValue: 16, targetLabel: 'Finish <= P16' },
  { id: 'sp_4', name: 'PitStop Cafe', tier: 'small', rewardMoney: 1_200_000, penaltyMoney: 0, minReputation: 0, targetType: 'position_max', targetValue: 20, targetLabel: 'Finish <= P20' },
  { id: 'sp_5', name: 'FastLap Betting', tier: 'small', rewardMoney: 2_200_000, penaltyMoney: 300_000, minReputation: 0, targetType: 'position_max', targetValue: 14, targetLabel: 'Finish <= P14' },
  { id: 'sp_6', name: 'Kronos Watches', tier: 'medium', rewardMoney: 5_000_000, penaltyMoney: 500_000, minReputation: 20, targetType: 'position_max', targetValue: 10, targetLabel: 'Finish <= P10' },
  { id: 'sp_7', name: 'AeroDyne Aviation', tier: 'medium', rewardMoney: 6_000_000, penaltyMoney: 800_000, minReputation: 25, targetType: 'points_min', targetValue: 5, targetLabel: 'Score >= 5 pts' },
  { id: 'sp_8', name: 'TechVision Electronics', tier: 'medium', rewardMoney: 4_500_000, penaltyMoney: 400_000, minReputation: 20, targetType: 'position_max', targetValue: 12, targetLabel: 'Finish <= P12' },
  { id: 'sp_9', name: 'GlobalBank Finance', tier: 'medium', rewardMoney: 7_000_000, penaltyMoney: 1_000_000, minReputation: 30, targetType: 'points_min', targetValue: 8, targetLabel: 'Score >= 8 pts' },
  { id: 'sp_10', name: 'Nexus Motors', tier: 'medium', rewardMoney: 5_500_000, penaltyMoney: 600_000, minReputation: 25, targetType: 'position_max', targetValue: 8, targetLabel: 'Finish <= P8' },
  { id: 'sp_11', name: 'Apex Luxury Cars', tier: 'premium', rewardMoney: 15_000_000, penaltyMoney: 3_000_000, minReputation: 50, targetType: 'position_max', targetValue: 3, targetLabel: 'Finish <= P3' },
  { id: 'sp_12', name: 'QuantumTech Corp', tier: 'premium', rewardMoney: 12_000_000, penaltyMoney: 2_000_000, minReputation: 45, targetType: 'position_max', targetValue: 5, targetLabel: 'Finish <= P5' },
  { id: 'sp_13', name: 'Diamond Energy', tier: 'premium', rewardMoney: 18_000_000, penaltyMoney: 4_000_000, minReputation: 55, targetType: 'points_min', targetValue: 25, targetLabel: 'Score >= 25 pts' },
  { id: 'sp_14', name: 'StarVault Finance', tier: 'premium', rewardMoney: 20_000_000, penaltyMoney: 5_000_000, minReputation: 60, targetType: 'position_exact', targetValue: 1, targetLabel: 'Win P1' },
  { id: 'sp_15', name: 'Pinnacle Global', tier: 'title', rewardMoney: 50_000_000, penaltyMoney: 10_000_000, minReputation: 75, targetType: 'points_min', targetValue: 100, targetLabel: 'Score >= 100 pts' },
  { id: 'sp_16', name: 'Sovereign Holdings', tier: 'title', rewardMoney: 40_000_000, penaltyMoney: 8_000_000, minReputation: 70, targetType: 'position_exact', targetValue: 1, targetLabel: 'Win P1' },
];
