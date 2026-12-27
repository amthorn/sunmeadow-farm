export type SeedFootprint = '1x1' | '1x2' | '2x2';

export interface SeedDefinition {
  id: string;
  name: string;
  tagline: string;
  width: 1 | 2;
  height: 1 | 2;
  footprint: SeedFootprint;
  seedCost: number;
  harvestValue: number;
  growSeconds: number;
  unlockCost?: number;
  requiredFarms?: number;
  accentColor: string;
  category: 'root' | 'berry' | 'vine' | 'orchard';
}

export interface EffectiveSeed extends SeedDefinition {
  enabled: boolean;
  unlockCost: number;
  requiredFarms: number;
  baseSeedCost: number;
  baseHarvestValue: number;
  baseGrowSeconds: number;
}

export interface ChemicalDefinition {
  id: string;
  name: string;
  description: string;
  price: number;
  speedMultiplier: number;
  instantBoostPct: number;
  appliesToAll: boolean;
  unlockCost?: number;
  accentColor: string;
}

export interface EffectiveChemical extends ChemicalDefinition {
  unlockCost: number;
  basePrice: number;
  baseSpeedMultiplier: number;
}

export interface PlantedCrop {
  id: string;
  seedId: string;
  x: number;
  y: number;
  width: 1 | 2;
  height: 1 | 2;
  plantedAt: number;
  speedMultiplier: number;
  bonusProgress: number; // 0 to 1 banked progress from elapsed time + instant catalysts
  chemicalsApplied: string[];
}

export interface ExpansionTier {
  level: number;
  label: string;
  width: number;
  height: number;
  baseCost: number;
  description: string;
}

export interface FarmEstateDefinition {
  index: number;
  id: string;
  name: string;
  description: string;
  unlockCost: number;
  requiredPrevExpansionLevel: number;
  requiredHarvests: number;
  requiredAnimalsSold: number;
  grassTheme: {
    base: string;
    light: string;
    dark: string;
    hi: string;
    border: string;
  };
}

export type BarnTier = 1 | 2 | 3 | 4;

export interface BarnDefinition {
  id: string;
  name: string;
  tagline: string;
  tier: BarnTier;
  capacity: number;
  cost: number;
  requiredPriorTierAnimalsSold: number;
  accentColor: string;
}

export interface AnimalDefinition {
  id: string;
  name: string;
  tagline: string;
  minBarnTier: BarnTier;
  buyCost: number;
  sellValue: number;
  growSeconds: number;
  accentColor: string;
}

export interface EffectiveAnimal extends AnimalDefinition {
  baseBuyCost: number;
  baseSellValue: number;
  baseGrowSeconds: number;
}

export interface FeedDefinition {
  id: string;
  name: string;
  description: string;
  price: number;
  speedMultiplier: number;
  instantBoostPct: number;
  appliesToAll: boolean;
  unlockCost?: number;
  accentColor: string;
}

export interface EffectiveFeed extends FeedDefinition {
  unlockCost: number;
  basePrice: number;
  baseSpeedMultiplier: number;
}

export interface RaisedAnimal {
  id: string;
  animalId: string;
  boughtAt: number;
  speedMultiplier?: number;
  bonusProgress?: number; // 0 to 1 banked progress from elapsed time + instant feed boost
  feedsApplied?: string[];
}

export interface FarmPlot {
  id: string;
  index: number;
  name: string;
  expansionLevel: number;
  gridWidth: number;
  gridHeight: number;
  plantedCrops: PlantedCrop[];
  barnId?: string;
  raisedAnimals?: RaisedAnimal[];
  /** Map of "x,y" tile coords -> epoch ms timestamp when tile reaches 100% rich fertility */
  soilFatigue?: Record<string, number>;
}

export interface FarmMastery {
  h1x1: number;
  h1x2: number;
  h2x2: number;
  a1: number;
  a2: number;
  a3: number;
  a4: number;
}

export type AdventureActionType =
  | 'buy_seed'
  | 'buy_seed_size'
  | 'buy_chemical'
  | 'plant_any'
  | 'plant_size'
  | 'apply_chemical'
  | 'harvest_mature'
  | 'earn_coins';

export interface DailyAdventureStep {
  id: string;
  title: string;
  instruction: string;
  actionType: AdventureActionType;
  target: number;
  requiredFootprint?: SeedFootprint;
}

export interface DailyAdventureDefinition {
  id: string;
  title: string;
  subtitle: string;
  rewardMoney: number;
  rewardSeeds: Record<string, number>;
  rewardChemicals: Record<string, number>;
  steps: DailyAdventureStep[];
}

export interface DailyAdventureProgress {
  dateKey: string;
  adventureId: string;
  stepCounts: number[];
  completedSteps: boolean[];
  rewardClaimed: boolean;
}

export interface FarmPreferences {
  soundEnabled: boolean;
  showTimers: boolean;
}

export interface AchievementStats {
  seedsPlanted: number;
  seedsBought: number;
  tonicsUsed: number;
  feedsUsed: number;
  compostsUsed: number;
  surgeSales: number;
}

export type AchievementCategory =
  | 'planting'
  | 'harvesting'
  | 'estates'
  | 'livestock'
  | 'care'
  | 'wealth';

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'legendary';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  target: number;
  rewardMoney: number;
  unitLabel?: string;
  isCurrencyTarget?: boolean;
}

export interface TownOrderRequirement {
  kind: 'crop' | 'animal';
  itemId: string;
  target: number;
  current: number;
}

export interface TownOrder {
  id: string;
  neighborId: string;
  title: string;
  quote: string;
  requirements: TownOrderRequirement[];
  rewardMoney: number;
  rewardStars: number;
  rewardItemKind?: 'chemical' | 'feed';
  rewardItemId?: string;
  rewardItemQty?: number;
}

export interface TownOrdersState {
  stars: number;
  completedCount: number;
  nextSeq: number;
  orders: TownOrder[];
}

export interface PlayerFarm {
  ownerId: string;
  farmName: string;
  money: number;
  totalEarned: number;
  totalHarvests: number;
  expansionLevel: number;
  gridWidth: number;
  gridHeight: number;
  seedInventory: Record<string, number>;
  chemicalInventory: Record<string, number>;
  feedInventory?: Record<string, number>;
  unlockedSeeds: string[];
  unlockedChemicals: string[];
  unlockedFeeds?: string[];
  plantedCrops: PlantedCrop[];
  activeFarmIndex: number;
  farmPlots: FarmPlot[];
  mastery?: FarmMastery;
  marketSales?: Record<string, number>;
  marketUpdatedAt?: number;
  lastFarmTonicAt?: number;
  lastBarnFeedAt?: number;
  dailyAdventure: DailyAdventureProgress;
  adventureStreak: number;
  claimedAchievements?: string[];
  achievementStats?: AchievementStats;
  townOrders?: TownOrdersState;
  preferences: FarmPreferences;
  updatedAt: number;
}

export interface PlantOverride {
  seedCost?: number;
  harvestValue?: number;
  growSeconds?: number;
  enabled?: boolean;
}

export interface ChemicalOverride {
  price?: number;
  speedMultiplier?: number;
}

export interface GlobalGameSettings {
  globalGrowthRate: number;
  globalSeedPriceMultiplier: number;
  globalHarvestPayoutMultiplier: number;
  landCostMultiplier: number;
  dailyRewardMultiplier: number;
  plantOverrides: Record<string, PlantOverride>;
  chemicalOverrides: Record<string, ChemicalOverride>;
  updatedAt: number;
  updatedBy: string;
}

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: 'player' | 'admin';
  createdAt: number;
  updatedAt: number;
}

export type GameActionEvent =
  | { type: 'buy_seed'; seedId: string; footprint: SeedFootprint; quantity: number }
  | { type: 'buy_chemical'; chemicalId: string; quantity: number }
  | { type: 'plant'; seedId: string; footprint: SeedFootprint }
  | { type: 'apply_chemical'; chemicalId: string; cropsAffected: number }
  | { type: 'harvest'; seedId: string; footprint: SeedFootprint; earned: number };

export type ActiveTab = 'farm' | 'barns' | 'shop' | 'orders' | 'adventure' | 'settings';
export type ShopSubTab = 'seeds' | 'chemicals' | 'land' | 'farms' | 'barns' | 'animals' | 'feed';
export type FarmTool = 'plant' | 'chemical';
