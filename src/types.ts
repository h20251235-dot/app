export type GrowthStage = 'Seed' | 'Sprout' | 'Seedling' | 'Bud' | 'Bloom' | 'Golden';

export interface GameState {
  id: string;
  name: string;
  stage: GrowthStage;
  health: number; // 0-100
  water: number; // 0-100
  sunlight: number; // 0-100
  exp: number; // Experience points
  level: number;
  lastUpdate: string;
  totalWatered: number;
  totalSunlight: number;
  unlockedSkins: string[];
}
