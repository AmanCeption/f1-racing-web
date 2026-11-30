export interface AchievementDef { key: string; name: string; conditionLabel: string; rewardMoney: number; rewardRp: number; rewardReputation: number; }

export const ACHIEVEMENTS_DATA: AchievementDef[] = [
  { key: 'first_race', name: 'Race Day!', conditionLabel: 'Complete first race', rewardMoney: 500_000, rewardRp: 5, rewardReputation: 2 },
  { key: 'first_win', name: 'Winner!', conditionLabel: 'Win a race', rewardMoney: 5_000_000, rewardRp: 25, rewardReputation: 10 },
  { key: 'first_pole', name: 'Pole Sitter', conditionLabel: 'Start from pole', rewardMoney: 1_000_000, rewardRp: 10, rewardReputation: 5 },
  { key: 'first_podium', name: 'On the Podium!', conditionLabel: 'Podium finish', rewardMoney: 2_000_000, rewardRp: 15, rewardReputation: 7 },
  { key: 'hundred_points', name: 'Century!', conditionLabel: '100 championship points', rewardMoney: 3_000_000, rewardRp: 20, rewardReputation: 8 },
  { key: 'champion', name: 'CHAMPION!', conditionLabel: 'Win Constructors', rewardMoney: 50_000_000, rewardRp: 100, rewardReputation: 25 },
  { key: 'driver_champion', name: 'Drivers Champion!', conditionLabel: 'Your driver wins WDC', rewardMoney: 30_000_000, rewardRp: 75, rewardReputation: 20 },
  { key: 'hat_trick', name: 'Hat Trick!', conditionLabel: 'Win 3 in a row', rewardMoney: 10_000_000, rewardRp: 30, rewardReputation: 12 },
  { key: 'fastest_lap_5', name: 'Speed Demon', conditionLabel: '5 fastest laps', rewardMoney: 2_000_000, rewardRp: 15, rewardReputation: 5 },
  { key: 'sponsor_master', name: 'Business Minded', conditionLabel: 'Sign 5 sponsors in one season', rewardMoney: 5_000_000, rewardRp: 20, rewardReputation: 8 },
  { key: 'development_beast', name: 'Innovation Lab', conditionLabel: 'Max one car stat (100)', rewardMoney: 3_000_000, rewardRp: 30, rewardReputation: 10 },
  { key: 'comeback_king', name: 'Comeback King', conditionLabel: 'Win after starting P15 or lower', rewardMoney: 7_000_000, rewardRp: 35, rewardReputation: 15 },
  { key: 'rain_master', name: 'Rain Master', conditionLabel: 'Win in heavy rain', rewardMoney: 5_000_000, rewardRp: 25, rewardReputation: 10 },
  { key: 'season_complete', name: 'Full Season', conditionLabel: 'Complete a season', rewardMoney: 10_000_000, rewardRp: 50, rewardReputation: 15 },
];
