import {
  CHEMICAL_CATALOG,
  computeFarmNetWorth,
  createDefaultGlobalSettings,
  EXPANSION_TIERS,
  FEED_CATALOG,
  getHighestOwnedBarnTier,
  getOwnedBarnPlots,
  getTotalAnimalsSold,
  isChemicalUnlocked,
  isFeedUnlocked,
  isSeedUnlocked,
  normalizeMastery,
  SEED_CATALOG,
} from './catalog';
import {
  AchievementCategory,
  AchievementDefinition,
  AchievementStats,
  AchievementTier,
  GlobalGameSettings,
  PlayerFarm,
} from './types';

export const ACHIEVEMENT_CATEGORIES: {
  id: AchievementCategory;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'planting', label: 'Planting & Seeds', shortLabel: 'Planting' },
  { id: 'harvesting', label: 'Harvests & Mastery', shortLabel: 'Harvests' },
  { id: 'estates', label: 'Farms & Land', shortLabel: 'Farms' },
  { id: 'livestock', label: 'Barns & Animals', shortLabel: 'Barns' },
  { id: 'care', label: 'Tonics, Feed & Soil', shortLabel: 'Care' },
  { id: 'wealth', label: 'Wealth & Daily', shortLabel: 'Wealth' },
];

export const ACHIEVEMENT_TIER_META: Record<
  AchievementTier,
  { label: string; rank: number }
> = {
  bronze: { label: 'Bronze', rank: 1 },
  silver: { label: 'Silver', rank: 2 },
  gold: { label: 'Gold', rank: 3 },
  platinum: { label: 'Platinum', rank: 4 },
  legendary: { label: 'Legendary', rank: 5 },
};

/**
 * 66 achievements across 6 categories with rewards scaled by difficulty
 * (from $38 starter milestones up to $6,250,000 endgame legends).
 */
export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  // =========================================================
  // 1. PLANTING & SEEDS (12)
  // =========================================================
  {
    id: 'plant_10',
    title: 'First Furrows',
    description: 'Plant 10 seeds on your farms.',
    category: 'planting',
    tier: 'bronze',
    target: 10,
    rewardMoney: 38,
    unitLabel: 'seeds planted',
  },
  {
    id: 'plant_50',
    title: 'Busy Trowel',
    description: 'Plant 50 seeds across your farms.',
    category: 'planting',
    tier: 'bronze',
    target: 50,
    rewardMoney: 188,
    unitLabel: 'seeds planted',
  },
  {
    id: 'plant_150',
    title: 'Seasoned Planter',
    description: 'Plant 150 seeds across your farms.',
    category: 'planting',
    tier: 'silver',
    target: 150,
    rewardMoney: 875,
    unitLabel: 'seeds planted',
  },
  {
    id: 'plant_500',
    title: 'Meadow Sower',
    description: 'Plant 500 seeds across your farms.',
    category: 'planting',
    tier: 'gold',
    target: 500,
    rewardMoney: 6250,
    unitLabel: 'seeds planted',
  },
  {
    id: 'plant_1000',
    title: 'Thousand-Seed Farmer',
    description: 'Plant 1,000 seeds across your farms.',
    category: 'planting',
    tier: 'gold',
    target: 1000,
    rewardMoney: 30000,
    unitLabel: 'seeds planted',
  },
  {
    id: 'plant_2500',
    title: 'Grand Valley Sower',
    description: 'Plant 2,500 seeds across your farms.',
    category: 'planting',
    tier: 'platinum',
    target: 2500,
    rewardMoney: 162500,
    unitLabel: 'seeds planted',
  },
  {
    id: 'plant_5000',
    title: 'Legend of the Soil',
    description: 'Plant 5,000 seeds across your farms.',
    category: 'planting',
    tier: 'legendary',
    target: 5000,
    rewardMoney: 875000,
    unitLabel: 'seeds planted',
  },
  {
    id: 'seeds_bought_250',
    title: 'Seed Shop Regular',
    description: 'Buy 250 seeds from the Garden Shop.',
    category: 'planting',
    tier: 'silver',
    target: 250,
    rewardMoney: 1250,
    unitLabel: 'seeds bought',
  },
  {
    id: 'seeds_bought_1500',
    title: 'Wholesale Seed Collector',
    description: 'Buy 1,500 seeds from the Garden Shop.',
    category: 'planting',
    tier: 'gold',
    target: 1500,
    rewardMoney: 37500,
    unitLabel: 'seeds bought',
  },
  {
    id: 'unlock_seeds_20',
    title: 'Curious Botanist',
    description: 'Have 20 different seed varieties unlocked in the Shop.',
    category: 'planting',
    tier: 'silver',
    target: 20,
    rewardMoney: 2000,
    unitLabel: 'seeds unlocked',
  },
  {
    id: 'unlock_seeds_34',
    title: 'Heirloom Seed Keeper',
    description: 'Have 34 different seed varieties unlocked in the Shop.',
    category: 'planting',
    tier: 'gold',
    target: 34,
    rewardMoney: 55000,
    unitLabel: 'seeds unlocked',
  },
  {
    id: 'unlock_all_seeds',
    title: 'Complete Botanical Almanac',
    description: 'Unlock all 48 seed varieties in the Garden Shop.',
    category: 'planting',
    tier: 'legendary',
    target: SEED_CATALOG.length,
    rewardMoney: 2000000,
    unitLabel: 'seeds unlocked',
  },

  // =========================================================
  // 2. HARVESTS & MASTERY (12)
  // =========================================================
  {
    id: 'harvest_25',
    title: 'First Basket Full',
    description: 'Complete 25 total crop harvests or animal sales.',
    category: 'harvesting',
    tier: 'bronze',
    target: 25,
    rewardMoney: 63,
    unitLabel: 'harvests',
  },
  {
    id: 'harvest_100',
    title: 'Steady Harvester',
    description: 'Complete 100 total crop harvests or animal sales.',
    category: 'harvesting',
    tier: 'silver',
    target: 100,
    rewardMoney: 1000,
    unitLabel: 'harvests',
  },
  {
    id: 'harvest_300',
    title: 'Bountiful Harvests',
    description: 'Complete 300 total crop harvests or animal sales.',
    category: 'harvesting',
    tier: 'silver',
    target: 300,
    rewardMoney: 4500,
    unitLabel: 'harvests',
  },
  {
    id: 'harvest_750',
    title: 'Valley Provider',
    description: 'Complete 750 total crop harvests or animal sales.',
    category: 'harvesting',
    tier: 'gold',
    target: 750,
    rewardMoney: 21250,
    unitLabel: 'harvests',
  },
  {
    id: 'harvest_1500',
    title: 'Master of the Harvest',
    description: 'Complete 1,500 total crop harvests or animal sales.',
    category: 'harvesting',
    tier: 'platinum',
    target: 1500,
    rewardMoney: 125000,
    unitLabel: 'harvests',
  },
  {
    id: 'harvest_3500',
    title: 'Golden Scythe Champion',
    description: 'Complete 3,500 total crop harvests or animal sales.',
    category: 'harvesting',
    tier: 'legendary',
    target: 3500,
    rewardMoney: 1000000,
    unitLabel: 'harvests',
  },
  {
    id: 'mastery_1x1_100',
    title: 'Compact Bed Specialist',
    description: 'Harvest 100 compact 1×1 crops.',
    category: 'harvesting',
    tier: 'silver',
    target: 100,
    rewardMoney: 1250,
    unitLabel: '1×1 crops',
  },
  {
    id: 'mastery_1x1_500',
    title: '1×1 Garden Virtuoso',
    description: 'Harvest 500 compact 1×1 crops.',
    category: 'harvesting',
    tier: 'gold',
    target: 500,
    rewardMoney: 18750,
    unitLabel: '1×1 crops',
  },
  {
    id: 'mastery_1x2_75',
    title: 'Twin-Row Trellis Keeper',
    description: 'Harvest 75 twin-bed 1×2 crops.',
    category: 'harvesting',
    tier: 'silver',
    target: 75,
    rewardMoney: 2500,
    unitLabel: '1×2 crops',
  },
  {
    id: 'mastery_1x2_350',
    title: 'Vineyard Master',
    description: 'Harvest 350 twin-bed 1×2 crops.',
    category: 'harvesting',
    tier: 'gold',
    target: 350,
    rewardMoney: 40000,
    unitLabel: '1×2 crops',
  },
  {
    id: 'mastery_2x2_50',
    title: 'Orchard Caretaker',
    description: 'Harvest 50 sprawling 2×2 crops.',
    category: 'harvesting',
    tier: 'gold',
    target: 50,
    rewardMoney: 8750,
    unitLabel: '2×2 crops',
  },
  {
    id: 'mastery_2x2_250',
    title: 'Grand Orchardist',
    description: 'Harvest 250 sprawling 2×2 crops.',
    category: 'harvesting',
    tier: 'platinum',
    target: 250,
    rewardMoney: 150000,
    unitLabel: '2×2 crops',
  },

  // =========================================================
  // 3. FARMS & LAND EXPANSION (10)
  // =========================================================
  {
    id: 'expand_1',
    title: 'Clearing the Brambles',
    description: 'Expand any farm plot for the first time.',
    category: 'estates',
    tier: 'bronze',
    target: 1,
    rewardMoney: 75,
    unitLabel: 'expansions',
  },
  {
    id: 'expand_max_1',
    title: 'First Grand 8×8 Plot',
    description: 'Expand any farm all the way to 8×8 (64 squares).',
    category: 'estates',
    tier: 'silver',
    target: 1,
    rewardMoney: 6250,
    unitLabel: '8×8 farms',
  },
  {
    id: 'expand_max_3',
    title: 'Three Full Estates',
    description: 'Expand 3 different farms all the way to 8×8.',
    category: 'estates',
    tier: 'gold',
    target: 3,
    rewardMoney: 62500,
    unitLabel: '8×8 farms',
  },
  {
    id: 'expand_max_6',
    title: 'Six Full Estates',
    description: 'Expand 6 different farms all the way to 8×8.',
    category: 'estates',
    tier: 'platinum',
    target: 6,
    rewardMoney: 450000,
    unitLabel: '8×8 farms',
  },
  {
    id: 'expand_max_10',
    title: 'Every Square Tilled',
    description: 'Expand all 10 farms to 8×8 (640 total squares).',
    category: 'estates',
    tier: 'legendary',
    target: 10,
    rewardMoney: 3750000,
    unitLabel: '8×8 farms',
  },
  {
    id: 'farms_2',
    title: 'Expanding Horizons',
    description: 'Own 2 farms in Mimi’s Valley.',
    category: 'estates',
    tier: 'silver',
    target: 2,
    rewardMoney: 3000,
    unitLabel: 'farms owned',
  },
  {
    id: 'farms_3',
    title: 'Barn Doors Open',
    description: 'Own 3 farms and unlock Barns & Livestock.',
    category: 'estates',
    tier: 'gold',
    target: 3,
    rewardMoney: 12500,
    unitLabel: 'farms owned',
  },
  {
    id: 'farms_5',
    title: 'Halfway Across the Valley',
    description: 'Own 5 farms in Mimi’s Valley.',
    category: 'estates',
    tier: 'gold',
    target: 5,
    rewardMoney: 87500,
    unitLabel: 'farms owned',
  },
  {
    id: 'farms_8',
    title: 'Valley Steward',
    description: 'Own 8 farms in Mimi’s Valley.',
    category: 'estates',
    tier: 'platinum',
    target: 8,
    rewardMoney: 750000,
    unitLabel: 'farms owned',
  },
  {
    id: 'farms_10',
    title: 'Keeper of All Ten Estates',
    description: 'Own all 10 farms in Mimi’s Valley.',
    category: 'estates',
    tier: 'legendary',
    target: 10,
    rewardMoney: 5000000,
    unitLabel: 'farms owned',
  },

  // =========================================================
  // 4. BARNS & LIVESTOCK (10)
  // =========================================================
  {
    id: 'barn_first',
    title: 'First Barn Raising',
    description: 'Build your first barn on any farm.',
    category: 'livestock',
    tier: 'gold',
    target: 1,
    rewardMoney: 7500,
    unitLabel: 'barns built',
  },
  {
    id: 'barn_timber',
    title: 'Timber Homestead Builder',
    description: 'Build a Tier 2 Timber Homestead Barn (or larger).',
    category: 'livestock',
    tier: 'gold',
    target: 2,
    rewardMoney: 21250,
    unitLabel: 'highest barn tier',
  },
  {
    id: 'barn_pasture',
    title: 'Dairy Barn Architect',
    description: 'Build a Tier 3 Pasture Dairy Barn (or larger).',
    category: 'livestock',
    tier: 'gold',
    target: 3,
    rewardMoney: 62500,
    unitLabel: 'highest barn tier',
  },
  {
    id: 'barn_grand',
    title: 'Grand Ranch Hall',
    description: 'Build a Tier 4 Grand Estate Barn.',
    category: 'livestock',
    tier: 'platinum',
    target: 4,
    rewardMoney: 225000,
    unitLabel: 'highest barn tier',
  },
  {
    id: 'barns_5',
    title: 'Five-Barn Rancher',
    description: 'Have barns built on 5 different farms.',
    category: 'livestock',
    tier: 'platinum',
    target: 5,
    rewardMoney: 300000,
    unitLabel: 'barns built',
  },
  {
    id: 'barns_10',
    title: 'Full Valley Ranch',
    description: 'Have barns built on all 10 farms.',
    category: 'livestock',
    tier: 'legendary',
    target: 10,
    rewardMoney: 2500000,
    unitLabel: 'barns built',
  },
  {
    id: 'animals_sold_10',
    title: 'Friendly Farmhand',
    description: 'Raise and sell 10 mature animals.',
    category: 'livestock',
    tier: 'gold',
    target: 10,
    rewardMoney: 11250,
    unitLabel: 'animals sold',
  },
  {
    id: 'animals_sold_40',
    title: 'Trusted Herdsman',
    description: 'Raise and sell 40 mature animals.',
    category: 'livestock',
    tier: 'gold',
    target: 40,
    rewardMoney: 70000,
    unitLabel: 'animals sold',
  },
  {
    id: 'animals_sold_100',
    title: 'Livestock Tycoon',
    description: 'Raise and sell 100 mature animals.',
    category: 'livestock',
    tier: 'platinum',
    target: 100,
    rewardMoney: 375000,
    unitLabel: 'animals sold',
  },
  {
    id: 'tier4_animals_15',
    title: 'Champion Rancher',
    description: 'Raise and sell 15 Tier 4 animals (Horses, Buffalo, or Bulls).',
    category: 'livestock',
    tier: 'legendary',
    target: 15,
    rewardMoney: 1500000,
    unitLabel: 'Tier 4 animals sold',
  },

  // =========================================================
  // 5. TONICS, FEED & SOIL CARE (8)
  // =========================================================
  {
    id: 'tonics_used_5',
    title: 'Herbal Helper',
    description: 'Apply 5 growth tonics to your crops.',
    category: 'care',
    tier: 'bronze',
    target: 5,
    rewardMoney: 100,
    unitLabel: 'tonics used',
  },
  {
    id: 'tonics_used_50',
    title: 'Garden Apothecary',
    description: 'Apply 50 growth tonics to your crops.',
    category: 'care',
    tier: 'silver',
    target: 50,
    rewardMoney: 3000,
    unitLabel: 'tonics used',
  },
  {
    id: 'tonics_used_250',
    title: 'Elixir Alchemist',
    description: 'Apply 250 growth tonics to your crops.',
    category: 'care',
    tier: 'gold',
    target: 250,
    rewardMoney: 30000,
    unitLabel: 'tonics used',
  },
  {
    id: 'unlock_all_tonics',
    title: 'Master Apothecary',
    description: 'Unlock all 7 growth tonics in the Garden Shop.',
    category: 'care',
    tier: 'gold',
    target: CHEMICAL_CATALOG.length,
    rewardMoney: 25000,
    unitLabel: 'tonics unlocked',
  },
  {
    id: 'feeds_used_10',
    title: 'Morning Trough Round',
    description: 'Serve animal feed 10 times in your barns.',
    category: 'care',
    tier: 'gold',
    target: 10,
    rewardMoney: 10000,
    unitLabel: 'feeds served',
  },
  {
    id: 'feeds_used_75',
    title: 'Prime Barn Nutritionist',
    description: 'Serve animal feed 75 times in your barns.',
    category: 'care',
    tier: 'platinum',
    target: 75,
    rewardMoney: 112500,
    unitLabel: 'feeds served',
  },
  {
    id: 'unlock_all_feeds',
    title: 'Grand Feedmaster',
    description: 'Unlock all 6 animal feeds in the Garden Shop.',
    category: 'care',
    tier: 'platinum',
    target: FEED_CATALOG.length,
    rewardMoney: 50000,
    unitLabel: 'feeds unlocked',
  },
  {
    id: 'compost_10',
    title: 'Rich Earth Caretaker',
    description: 'Compost tired farm soil 10 times.',
    category: 'care',
    tier: 'silver',
    target: 10,
    rewardMoney: 1500,
    unitLabel: 'composts',
  },

  // =========================================================
  // 6. WEALTH, NET WORTH, MARKET & DAILY CHORES (14)
  // =========================================================
  {
    id: 'net_worth_5k',
    title: 'Modest Nest Egg',
    description: 'Reach $5,000 in total Farm Net Worth.',
    category: 'wealth',
    tier: 'bronze',
    target: 5000,
    rewardMoney: 125,
    isCurrencyTarget: true,
  },
  {
    id: 'net_worth_50k',
    title: 'Growing Homestead',
    description: 'Reach $50,000 in total Farm Net Worth.',
    category: 'wealth',
    tier: 'silver',
    target: 50000,
    rewardMoney: 1000,
    isCurrencyTarget: true,
  },
  {
    id: 'net_worth_500k',
    title: 'Half-Million Estate',
    description: 'Reach $500,000 in total Farm Net Worth.',
    category: 'wealth',
    tier: 'gold',
    target: 500000,
    rewardMoney: 10000,
    isCurrencyTarget: true,
  },
  {
    id: 'net_worth_5m',
    title: 'Multi-Million Rancher',
    description: 'Reach $5,000,000 in total Farm Net Worth.',
    category: 'wealth',
    tier: 'platinum',
    target: 5000000,
    rewardMoney: 100000,
    isCurrencyTarget: true,
  },
  {
    id: 'net_worth_50m',
    title: 'Sunmeadow Tycoon',
    description: 'Reach $50,000,000 in total Farm Net Worth.',
    category: 'wealth',
    tier: 'platinum',
    target: 50000000,
    rewardMoney: 1000000,
    isCurrencyTarget: true,
  },
  {
    id: 'net_worth_250m',
    title: 'Quarter-Billion Legacy',
    description: 'Reach $250,000,000 in total Farm Net Worth.',
    category: 'wealth',
    tier: 'legendary',
    target: 250000000,
    rewardMoney: 5000000,
    isCurrencyTarget: true,
  },
  {
    id: 'earned_10k',
    title: 'First Ten Thousand',
    description: 'Earn $10,000 in lifetime farm revenue.',
    category: 'wealth',
    tier: 'bronze',
    target: 10000,
    rewardMoney: 250,
    isCurrencyTarget: true,
  },
  {
    id: 'earned_250k',
    title: 'Prosperous Homestead',
    description: 'Earn $250,000 in lifetime farm revenue.',
    category: 'wealth',
    tier: 'silver',
    target: 250000,
    rewardMoney: 5000,
    isCurrencyTarget: true,
  },
  {
    id: 'earned_2m',
    title: 'Valley Millionaire',
    description: 'Earn $2,000,000 in lifetime farm revenue.',
    category: 'wealth',
    tier: 'gold',
    target: 2000000,
    rewardMoney: 45000,
    isCurrencyTarget: true,
  },
  {
    id: 'earned_25m',
    title: 'Sunmeadow Magnate',
    description: 'Earn $25,000,000 in lifetime farm revenue.',
    category: 'wealth',
    tier: 'platinum',
    target: 25000000,
    rewardMoney: 500000,
    isCurrencyTarget: true,
  },
  {
    id: 'earned_250m',
    title: 'Legendary Valley Baron',
    description: 'Earn $250,000,000 in lifetime farm revenue.',
    category: 'wealth',
    tier: 'legendary',
    target: 250000000,
    rewardMoney: 6250000,
    isCurrencyTarget: true,
  },
  {
    id: 'surge_sales_25',
    title: 'Savvy Market Watcher',
    description: 'Sell 25 crops or animals during a High Demand surge.',
    category: 'wealth',
    tier: 'silver',
    target: 25,
    rewardMoney: 3750,
    unitLabel: 'surge sales',
  },
  {
    id: 'daily_streak_3',
    title: 'Mimi’s Helping Hand',
    description: 'Complete 3 Daily Tasks.',
    category: 'wealth',
    tier: 'silver',
    target: 3,
    rewardMoney: 1250,
    unitLabel: 'daily tasks',
  },
  {
    id: 'daily_streak_14',
    title: 'Devoted Valley Neighbor',
    description: 'Complete 14 Daily Tasks.',
    category: 'wealth',
    tier: 'gold',
    target: 14,
    rewardMoney: 37500,
    unitLabel: 'daily tasks',
  },
];

export const VALID_ACHIEVEMENT_IDS = new Set(ACHIEVEMENT_CATALOG.map((a) => a.id));

export function createEmptyAchievementStats(): AchievementStats {
  return {
    seedsPlanted: 0,
    seedsBought: 0,
    tonicsUsed: 0,
    feedsUsed: 0,
    compostsUsed: 0,
    surgeSales: 0,
  };
}

export function normalizeAchievementStats(
  raw: Partial<AchievementStats> | undefined
): AchievementStats {
  const clamp = (v: unknown) => Math.max(0, Math.min(10000000, Math.trunc(Number(v) || 0)));
  return {
    seedsPlanted: clamp(raw?.seedsPlanted),
    seedsBought: clamp(raw?.seedsBought),
    tonicsUsed: clamp(raw?.tonicsUsed),
    feedsUsed: clamp(raw?.feedsUsed),
    compostsUsed: clamp(raw?.compostsUsed),
    surgeSales: clamp(raw?.surgeSales),
  };
}

/**
 * Computes effective lifetime stats, giving existing saves fair retroactive credit
 * for seeds already planted/harvested and bought before achievementStats was introduced.
 */
export function getEffectiveAchievementStats(farm: PlayerFarm): AchievementStats {
  const raw = normalizeAchievementStats(farm.achievementStats);
  const mastery = normalizeMastery(farm.mastery);
  const cropHarvests = mastery.h1x1 + mastery.h1x2 + mastery.h2x2;
  const totalAnimals = getTotalAnimalsSold(mastery);
  const legacyCropHarvests =
    cropHarvests === 0 && totalAnimals === 0 ? Math.max(0, farm.totalHarvests || 0) : cropHarvests;
  const currentlyPlanted = (farm.farmPlots || []).reduce(
    (sum, plot) => sum + (Array.isArray(plot.plantedCrops) ? plot.plantedCrops.length : 0),
    0
  );
  const inferredPlanted = legacyCropHarvests + currentlyPlanted;
  const effectivePlanted = Math.max(raw.seedsPlanted, inferredPlanted);

  const seedsInBag = Object.values(farm.seedInventory || {}).reduce(
    (sum, count) => sum + Math.max(0, Math.trunc(Number(count) || 0)),
    0
  );
  // Starter farm begins with 5 free seeds (3 radish, 1 carrot, 1 greenbean)
  const inferredBought = Math.max(0, effectivePlanted + seedsInBag - 5);
  const effectiveBought = Math.max(raw.seedsBought, inferredBought);

  return {
    ...raw,
    seedsPlanted: effectivePlanted,
    seedsBought: effectiveBought,
  };
}

export function bumpAchievementStats(
  farm: PlayerFarm,
  deltas: Partial<AchievementStats>
): AchievementStats {
  const base = getEffectiveAchievementStats(farm);
  const clamp = (v: number) => Math.max(0, Math.min(10000000, Math.trunc(v)));
  return {
    seedsPlanted: clamp(base.seedsPlanted + (deltas.seedsPlanted || 0)),
    seedsBought: clamp(base.seedsBought + (deltas.seedsBought || 0)),
    tonicsUsed: clamp(base.tonicsUsed + (deltas.tonicsUsed || 0)),
    feedsUsed: clamp(base.feedsUsed + (deltas.feedsUsed || 0)),
    compostsUsed: clamp(base.compostsUsed + (deltas.compostsUsed || 0)),
    surgeSales: clamp(base.surgeSales + (deltas.surgeSales || 0)),
  };
}

export interface EvaluatedAchievement {
  def: AchievementDefinition;
  current: number;
  target: number;
  pct: number;
  isComplete: boolean;
  isClaimed: boolean;
  isClaimable: boolean;
}

export function getAchievementCurrentValue(
  id: string,
  farm: PlayerFarm,
  effectiveStats?: AchievementStats,
  netWorthTotal?: number
): number {
  const stats = effectiveStats || getEffectiveAchievementStats(farm);
  const mastery = normalizeMastery(farm.mastery);
  const plots = farm.farmPlots || [];
  const maxExpansionLevel = EXPANSION_TIERS.length - 1;

  switch (id) {
    case 'plant_10':
    case 'plant_50':
    case 'plant_150':
    case 'plant_500':
    case 'plant_1000':
    case 'plant_2500':
    case 'plant_5000':
      return stats.seedsPlanted;

    case 'seeds_bought_250':
    case 'seeds_bought_1500':
      return stats.seedsBought;

    case 'unlock_seeds_20':
    case 'unlock_seeds_34':
    case 'unlock_all_seeds':
      return SEED_CATALOG.filter((s) => isSeedUnlocked(farm, s)).length;

    case 'harvest_25':
    case 'harvest_100':
    case 'harvest_300':
    case 'harvest_750':
    case 'harvest_1500':
    case 'harvest_3500':
      return Math.max(0, Math.trunc(farm.totalHarvests || 0));

    case 'mastery_1x1_100':
    case 'mastery_1x1_500':
      return mastery.h1x1;

    case 'mastery_1x2_75':
    case 'mastery_1x2_350':
      return mastery.h1x2;

    case 'mastery_2x2_50':
    case 'mastery_2x2_250':
      return mastery.h2x2;

    case 'expand_1':
      return plots.reduce((sum, p) => sum + Math.max(0, p.expansionLevel || 0), 0);

    case 'expand_max_1':
    case 'expand_max_3':
    case 'expand_max_6':
    case 'expand_max_10':
      return plots.filter((p) => (p.expansionLevel || 0) >= maxExpansionLevel).length;

    case 'farms_2':
    case 'farms_3':
    case 'farms_5':
    case 'farms_8':
    case 'farms_10':
      return Math.max(1, plots.length);

    case 'barn_first':
    case 'barns_5':
    case 'barns_10':
      return getOwnedBarnPlots(farm).length;

    case 'barn_timber':
    case 'barn_pasture':
    case 'barn_grand':
      return getHighestOwnedBarnTier(farm);

    case 'animals_sold_10':
    case 'animals_sold_40':
    case 'animals_sold_100':
      return getTotalAnimalsSold(mastery);

    case 'tier4_animals_15':
      return mastery.a4;

    case 'tonics_used_5':
    case 'tonics_used_50':
    case 'tonics_used_250':
      return stats.tonicsUsed;

    case 'unlock_all_tonics':
      return CHEMICAL_CATALOG.filter((c) => isChemicalUnlocked(farm, c)).length;

    case 'feeds_used_10':
    case 'feeds_used_75':
      return stats.feedsUsed;

    case 'unlock_all_feeds':
      return FEED_CATALOG.filter((f) => isFeedUnlocked(farm, f)).length;

    case 'compost_10':
      return stats.compostsUsed;

    case 'net_worth_5k':
    case 'net_worth_50k':
    case 'net_worth_500k':
    case 'net_worth_5m':
    case 'net_worth_50m':
    case 'net_worth_250m': {
      if (typeof netWorthTotal === 'number') {
        return Math.max(0, Math.round(netWorthTotal));
      }
      const extraWitherMs = (farm.townOrders?.stars || 0) >= 16 ? 12 * 60 * 60 * 1000 : 0;
      return computeFarmNetWorth(
        farm,
        createDefaultGlobalSettings(),
        Date.now(),
        extraWitherMs
      ).total;
    }

    case 'earned_10k':
    case 'earned_250k':
    case 'earned_2m':
    case 'earned_25m':
    case 'earned_250m':
      return Math.max(0, Math.round(farm.totalEarned || 0));

    case 'surge_sales_25':
      return stats.surgeSales;

    case 'daily_streak_3':
    case 'daily_streak_14':
      return Math.max(0, Math.trunc(farm.adventureStreak || 0));

    default:
      return 0;
  }
}

export function evaluateAllAchievements(
  farm: PlayerFarm,
  settings?: GlobalGameSettings,
  now = Date.now(),
  precomputedNetWorth?: number
): EvaluatedAchievement[] {
  const claimedSet = new Set(Array.isArray(farm.claimedAchievements) ? farm.claimedAchievements : []);
  const effectiveStats = getEffectiveAchievementStats(farm);
  const extraWitherMs = (farm.townOrders?.stars || 0) >= 16 ? 12 * 60 * 60 * 1000 : 0;
  const netWorthTotal =
    typeof precomputedNetWorth === 'number'
      ? precomputedNetWorth
      : computeFarmNetWorth(
          farm,
          settings || createDefaultGlobalSettings(),
          now,
          extraWitherMs
        ).total;

  return ACHIEVEMENT_CATALOG.map((def) => {
    const rawCurrent = getAchievementCurrentValue(def.id, farm, effectiveStats, netWorthTotal);
    const current = Math.min(def.target, Math.max(0, rawCurrent));
    const isClaimed = claimedSet.has(def.id);
    const isComplete = isClaimed || rawCurrent >= def.target;
    const pct = isComplete ? 100 : Math.min(99, Math.floor((current / Math.max(1, def.target)) * 100));
    return {
      def,
      current: isComplete ? def.target : current,
      target: def.target,
      pct,
      isComplete,
      isClaimed,
      isClaimable: isComplete && !isClaimed,
    };
  });
}

export function getClaimableAchievements(
  farm: PlayerFarm,
  settings?: GlobalGameSettings,
  now = Date.now(),
  precomputedNetWorth?: number
): EvaluatedAchievement[] {
  return evaluateAllAchievements(farm, settings, now, precomputedNetWorth).filter(
    (entry) => entry.isClaimable
  );
}
