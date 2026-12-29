import {
  AnimalDefinition,
  BarnDefinition,
  BarnTier,
  ChemicalDefinition,
  DailyAdventureDefinition,
  DailyAdventureProgress,
  EffectiveAnimal,
  EffectiveChemical,
  EffectiveFeed,
  EffectiveSeed,
  ExpansionTier,
  FarmEstateDefinition,
  FarmMastery,
  FarmPlot,
  FeedDefinition,
  GameActionEvent,
  GlobalGameSettings,
  PlantedCrop,
  PlayerFarm,
  RaisedAnimal,
  SeedDefinition,
} from './types';

export const SEED_CATALOG: SeedDefinition[] = [
  // 1x1 Seeds
  {
    id: 'radish',
    name: 'Radish',
    tagline: 'Crisp red roots ready in a flash.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 10,
    harvestValue: 15,
    growSeconds: 20,
    requiredFarms: 1,
    accentColor: '#C84B52',
    category: 'root',
  },
  {
    id: 'carrot',
    name: 'Carrot',
    tagline: 'Sweet crunchy roots that thrive in neat beds.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 25,
    harvestValue: 38,
    growSeconds: 45,
    requiredFarms: 1,
    accentColor: '#D97228',
    category: 'root',
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    tagline: 'Juicy red berries prized at morning markets.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 60,
    harvestValue: 94,
    growSeconds: 90,
    requiredFarms: 1,
    accentColor: '#D13B4F',
    category: 'berry',
  },
  {
    id: 'tomato',
    name: 'Tomato',
    tagline: 'Plump vine-ripened red tomatoes bursting with flavor.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 95,
    harvestValue: 150,
    growSeconds: 110,
    unlockCost: 250,
    requiredFarms: 1,
    accentColor: '#D63830',
    category: 'berry',
  },
  {
    id: 'lavender',
    name: 'Lavender',
    tagline: 'Fragrant purple blooms fetching great coin.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 140,
    harvestValue: 225,
    growSeconds: 180,
    requiredFarms: 1,
    accentColor: '#6D68A8',
    category: 'berry',
  },
  {
    id: 'saffron',
    name: 'Saffron',
    tagline: 'Rare spice flower with extraordinary single-tile yield.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 350,
    harvestValue: 570,
    growSeconds: 300,
    requiredFarms: 1,
    accentColor: '#D69422',
    category: 'root',
  },
  {
    id: 'blueberry',
    name: 'Blueberry',
    tagline: 'Sweet indigo berry bushes prized by town bakers.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 580,
    harvestValue: 945,
    growSeconds: 340,
    unlockCost: 1200,
    requiredFarms: 1,
    accentColor: '#3B5BB8',
    category: 'berry',
  },
  {
    id: 'potato',
    name: 'Potato',
    tagline: 'Hearty golden tubers grown across a relaxed 15-minute harvest.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 720,
    harvestValue: 1200,
    growSeconds: 900,
    unlockCost: 1800,
    requiredFarms: 1,
    accentColor: '#C49A5E',
    category: 'root',
  },
  {
    id: 'onion',
    name: 'Onion',
    tagline: 'Crisp layered bulbs prized by village soup kitchens.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 980,
    harvestValue: 1650,
    growSeconds: 1200,
    unlockCost: 2600,
    requiredFarms: 2,
    accentColor: '#C98E4B',
    category: 'root',
  },
  {
    id: 'garlic',
    name: 'Garlic',
    tagline: 'Aromatic white cloves that reward half-hour patience.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 1500,
    harvestValue: 2550,
    growSeconds: 1800,
    unlockCost: 4200,
    requiredFarms: 3,
    accentColor: '#D6CEBE',
    category: 'root',
  },
  {
    id: 'chili',
    name: 'Chili Pepper',
    tagline: 'Fiery red peppers fetching spicy prices at market.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 2400,
    harvestValue: 4150,
    growSeconds: 2700,
    unlockCost: 6800,
    requiredFarms: 4,
    accentColor: '#D63024',
    category: 'berry',
  },
  {
    id: 'broccoli',
    name: 'Broccoli',
    tagline: 'Dense emerald florets flourishing over a full hour.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 3600,
    harvestValue: 6300,
    growSeconds: 3600,
    unlockCost: 10500,
    requiredFarms: 4,
    accentColor: '#2F8740',
    category: 'root',
  },
  {
    id: 'eggplant',
    name: 'Eggplant',
    tagline: 'Glossy violet fruit thriving in warm two-hour beds.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 6200,
    harvestValue: 11000,
    growSeconds: 7200,
    unlockCost: 18000,
    requiredFarms: 5,
    accentColor: '#663487',
    category: 'berry',
  },
  {
    id: 'ginger',
    name: 'Ginger',
    tagline: 'Fragrant golden roots steeped for four rich hours.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 11500,
    harvestValue: 21000,
    growSeconds: 14400,
    unlockCost: 34000,
    requiredFarms: 6,
    accentColor: '#C99B4E',
    category: 'root',
  },
  {
    id: 'mint',
    name: 'Mint',
    tagline: 'Cool aromatic sprigs coveted by herbalists.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 18000,
    harvestValue: 33000,
    growSeconds: 21600,
    unlockCost: 55000,
    requiredFarms: 7,
    accentColor: '#3EB87B',
    category: 'berry',
  },
  {
    id: 'tulip',
    name: 'Tulip',
    tagline: 'Prize festival blooms worth a fortune every half day.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 36000,
    harvestValue: 68000,
    growSeconds: 43200,
    unlockCost: 110000,
    requiredFarms: 9,
    accentColor: '#E34E82',
    category: 'berry',
  },
  {
    id: 'rose',
    name: 'Rose',
    tagline: 'Velvet royal roses commanding prestige overnight payouts.',
    width: 1,
    height: 1,
    footprint: '1x1',
    seedCost: 60000,
    harvestValue: 115000,
    growSeconds: 64800,
    unlockCost: 185000,
    requiredFarms: 9,
    accentColor: '#C41E3A',
    category: 'berry',
  },

  // 1x2 Seeds (rotatable to 2x1) — ~2.25x–2.4x net yield vs same-time 1x1 crops
  {
    id: 'greenbean',
    name: 'Green Beans',
    tagline: 'Climbing twin-bed vines with dependable returns.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 110,
    harvestValue: 175,
    growSeconds: 75,
    requiredFarms: 1,
    accentColor: '#3E8A47',
    category: 'vine',
  },
  {
    id: 'corn',
    name: 'Corn',
    tagline: 'Tall golden stalks stretching across a twin row.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 260,
    harvestValue: 420,
    growSeconds: 150,
    requiredFarms: 1,
    accentColor: '#DFA025',
    category: 'vine',
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    tagline: 'Towering twin-bed sunflowers turning toward the sun.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 360,
    harvestValue: 585,
    growSeconds: 200,
    unlockCost: 650,
    requiredFarms: 1,
    accentColor: '#E5A81A',
    category: 'vine',
  },
  {
    id: 'grapevine',
    name: 'Grapes',
    tagline: 'Sun-warmed vineyard arbor for patient growers.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 950,
    harvestValue: 1600,
    growSeconds: 320,
    requiredFarms: 1,
    accentColor: '#6E4C85',
    category: 'vine',
  },
  {
    id: 'vanilla',
    name: 'Vanilla',
    tagline: 'Prized climbing pods worth a small fortune at maturity.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 1350,
    harvestValue: 2280,
    growSeconds: 480,
    requiredFarms: 1,
    accentColor: '#7C5A3C',
    category: 'vine',
  },
  {
    id: 'pineapple',
    name: 'Pineapple',
    tagline: 'Spiky golden tropical fruit that sells for top coin.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 1750,
    harvestValue: 2950,
    growSeconds: 540,
    unlockCost: 4200,
    requiredFarms: 2,
    accentColor: '#D9961A',
    category: 'vine',
  },
  {
    id: 'cucumber',
    name: 'Cucumber',
    tagline: 'Cool crisp twin-row vines ripening in twenty minutes.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 2100,
    harvestValue: 3650,
    growSeconds: 1200,
    unlockCost: 5200,
    requiredFarms: 2,
    accentColor: '#3A9448',
    category: 'vine',
  },
  {
    id: 'zucchini',
    name: 'Zucchini',
    tagline: 'Plump dark-green summer squash spanning two beds.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 3300,
    harvestValue: 5750,
    growSeconds: 1800,
    unlockCost: 8400,
    requiredFarms: 3,
    accentColor: '#296E3B',
    category: 'vine',
  },
  {
    id: 'peas',
    name: 'Sweet Peas',
    tagline: 'Trellised emerald pods bursting with sweet garden peas.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 5200,
    harvestValue: 9300,
    growSeconds: 2700,
    unlockCost: 13500,
    requiredFarms: 4,
    accentColor: '#56B54C',
    category: 'vine',
  },
  {
    id: 'asparagus',
    name: 'Asparagus',
    tagline: 'Tender spring spears rewarded after an hour and a half.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 10500,
    harvestValue: 19300,
    growSeconds: 5400,
    unlockCost: 28000,
    requiredFarms: 5,
    accentColor: '#4E8F43',
    category: 'vine',
  },
  {
    id: 'celery',
    name: 'Celery',
    tagline: 'Crisp leafy stalks stacked across fertile twin rows.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 16500,
    harvestValue: 30500,
    growSeconds: 9000,
    unlockCost: 45000,
    requiredFarms: 6,
    accentColor: '#72B84A',
    category: 'vine',
  },
  {
    id: 'rhubarb',
    name: 'Rhubarb',
    tagline: 'Tart ruby stalks coveted for grand country pies.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 25000,
    harvestValue: 47500,
    growSeconds: 14400,
    unlockCost: 70000,
    requiredFarms: 7,
    accentColor: '#B8334E',
    category: 'vine',
  },
  {
    id: 'blackberry',
    name: 'Blackberry',
    tagline: 'Thorny bramble trellises loaded with dark glossy berries.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 39000,
    harvestValue: 74500,
    growSeconds: 21600,
    unlockCost: 110000,
    requiredFarms: 8,
    accentColor: '#3A2A5E',
    category: 'vine',
  },
  {
    id: 'raspberry',
    name: 'Raspberry',
    tagline: 'Sunlit crimson canes maturing across an eight-hour shift.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 53000,
    harvestValue: 102000,
    growSeconds: 28800,
    unlockCost: 155000,
    requiredFarms: 8,
    accentColor: '#D62D60',
    category: 'vine',
  },
  {
    id: 'kiwi',
    name: 'Kiwi',
    tagline: 'Exotic fuzzy emerald vine fruit yielding hefty overnight coin.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 98000,
    harvestValue: 193000,
    growSeconds: 50400,
    unlockCost: 290000,
    requiredFarms: 9,
    accentColor: '#7A9E34',
    category: 'vine',
  },
  {
    id: 'dragonfruit',
    name: 'Dragon Fruit',
    tagline: 'Radiant magenta cactus vines producing legendary tropical fruit.',
    width: 2,
    height: 1,
    footprint: '1x2',
    seedCost: 150000,
    harvestValue: 300000,
    growSeconds: 72000,
    unlockCost: 460000,
    requiredFarms: 10,
    accentColor: '#E02878',
    category: 'vine',
  },

  // 2x2 Seeds — ~4.55x–5.0x net yield vs same-time 1x1 crops
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    tagline: 'Sprawling 2×2 patch of prize autumn pumpkins.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 750,
    harvestValue: 1250,
    growSeconds: 210,
    requiredFarms: 1,
    accentColor: '#DE6E26',
    category: 'orchard',
  },
  {
    id: 'watermelon',
    name: 'Watermelon',
    tagline: 'Lush 2×2 melon patch bursting with summer profit.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 2500,
    harvestValue: 4250,
    growSeconds: 360,
    requiredFarms: 1,
    accentColor: '#2E8555',
    category: 'orchard',
  },
  {
    id: 'appletree',
    name: 'Apple Tree',
    tagline: 'Crisp crimson orchard tree heavy with autumn apples.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 2800,
    harvestValue: 4750,
    growSeconds: 450,
    unlockCost: 3200,
    requiredFarms: 1,
    accentColor: '#C93632',
    category: 'orchard',
  },
  {
    id: 'citrustree',
    name: 'Orange Tree',
    tagline: 'Compact orchard tree heavy with sweet golden oranges.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 3100,
    harvestValue: 5250,
    growSeconds: 600,
    requiredFarms: 1,
    accentColor: '#E8951E',
    category: 'orchard',
  },
  {
    id: 'cherrytree',
    name: 'Cherry Tree',
    tagline: 'Blossoming estate tree yielding rare ruby cherries.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 3500,
    harvestValue: 5950,
    growSeconds: 720,
    unlockCost: 9500,
    requiredFarms: 2,
    accentColor: '#C42B5A',
    category: 'orchard',
  },
  {
    id: 'cantaloupe',
    name: 'Cantaloupe',
    tagline: 'Sweet netted summer melons sprawling over a 2×2 patch.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 5600,
    harvestValue: 9600,
    growSeconds: 1500,
    unlockCost: 14000,
    requiredFarms: 3,
    accentColor: '#D99B4E',
    category: 'orchard',
  },
  {
    id: 'honeydew',
    name: 'Honeydew',
    tagline: 'Cool pale-jade melons maturing in forty calm minutes.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 9500,
    harvestValue: 16600,
    growSeconds: 2400,
    unlockCost: 24000,
    requiredFarms: 3,
    accentColor: '#8ED16B',
    category: 'orchard',
  },
  {
    id: 'peachtree',
    name: 'Peach Tree',
    tagline: 'Blush-gold orchard canopy ripening every hour.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 16000,
    harvestValue: 28600,
    growSeconds: 3600,
    unlockCost: 42000,
    requiredFarms: 4,
    accentColor: '#F08C5E',
    category: 'orchard',
  },
  {
    id: 'peartree',
    name: 'Pear Tree',
    tagline: 'Graceful orchard tree heavy with sweet golden pears.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 28000,
    harvestValue: 50500,
    growSeconds: 7200,
    unlockCost: 75000,
    requiredFarms: 5,
    accentColor: '#A8BD3C',
    category: 'orchard',
  },
  {
    id: 'lemontree',
    name: 'Lemon Tree',
    tagline: 'Zesty bright-yellow grove rewarding three-hour care.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 41000,
    harvestValue: 75000,
    growSeconds: 10800,
    unlockCost: 115000,
    requiredFarms: 6,
    accentColor: '#E8C920',
    category: 'orchard',
  },
  {
    id: 'avocadotree',
    name: 'Avocado Tree',
    tagline: 'Lush dark-green estate tree bearing creamy prized fruit.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 68000,
    harvestValue: 126500,
    growSeconds: 18000,
    unlockCost: 190000,
    requiredFarms: 7,
    accentColor: '#487A35',
    category: 'orchard',
  },
  {
    id: 'mangotree',
    name: 'Mango Tree',
    tagline: 'Sun-drenched tropical tree bursting with sunset mangoes.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 115000,
    harvestValue: 218000,
    growSeconds: 28800,
    unlockCost: 330000,
    requiredFarms: 8,
    accentColor: '#ED8924',
    category: 'orchard',
  },
  {
    id: 'coconuttree',
    name: 'Coconut Palm',
    tagline: 'Swaying coastal palm delivering rich twelve-hour harvests.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 170000,
    harvestValue: 326000,
    growSeconds: 43200,
    unlockCost: 500000,
    requiredFarms: 9,
    accentColor: '#875C34',
    category: 'orchard',
  },
  {
    id: 'coffeetree',
    name: 'Coffee Tree',
    tagline: 'Highland estate shrub producing prized roasted beans.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 280000,
    harvestValue: 550000,
    growSeconds: 64800,
    unlockCost: 820000,
    requiredFarms: 10,
    accentColor: '#7D3A24',
    category: 'orchard',
  },
  {
    id: 'cacaotree',
    name: 'Cacao Tree',
    tagline: 'Legendary 24-hour orchard centerpiece dripping with golden cacao pods.',
    width: 2,
    height: 2,
    footprint: '2x2',
    seedCost: 420000,
    harvestValue: 840000,
    growSeconds: 86400,
    unlockCost: 1250000,
    requiredFarms: 10,
    accentColor: '#9C541E',
    category: 'orchard',
  },
];

export const MAX_TONICS_PER_CROP = 1;

export const CHEMICAL_CATALOG: ChemicalDefinition[] = [
  {
    id: 'rootboost',
    name: 'RootBoost Tonic',
    description: 'Boosts one untreated crop to 1.35× growth speed (max 1 tonic per crop).',
    price: 120,
    speedMultiplier: 1.35,
    instantBoostPct: 0,
    appliesToAll: false,
    accentColor: '#3A8E62',
  },
  {
    id: 'heliogrow',
    name: 'Helio-Grow Serum',
    description: 'Accelerates one untreated crop to 1.75× speed with +5% instant growth.',
    price: 650,
    speedMultiplier: 1.75,
    instantBoostPct: 5,
    appliesToAll: false,
    accentColor: '#D68923',
  },
  {
    id: 'chronobloom',
    name: 'Chrono-Bloom Catalyst',
    description: 'Accelerates one untreated crop to 2.4× speed and leaps maturity by +12%.',
    price: 2800,
    speedMultiplier: 2.4,
    instantBoostPct: 12,
    appliesToAll: false,
    accentColor: '#2E7D8B',
  },
  {
    id: 'cloudmist',
    name: 'Meadow Cloud Mist',
    description: 'Boosts all untreated crops on this farm to 1.5× speed (+5% instant).',
    price: 4500,
    speedMultiplier: 1.5,
    instantBoostPct: 5,
    appliesToAll: true,
    accentColor: '#4876A8',
  },
  {
    id: 'sunburst',
    name: 'Sunburst Elixir',
    description: 'Bathes untreated crops in golden light: 2.0× speed and +10% instant.',
    price: 18000,
    speedMultiplier: 2.0,
    instantBoostPct: 10,
    appliesToAll: true,
    unlockCost: 12000,
    accentColor: '#E59B1A',
  },
  {
    id: 'starlight',
    name: 'Starlight Dew',
    description: 'Nocturnal elixir surging one untreated crop to 3.2× speed and +18% instant maturity.',
    price: 25000,
    speedMultiplier: 3.2,
    instantBoostPct: 18,
    appliesToAll: false,
    unlockCost: 45000,
    accentColor: '#7B52CC',
  },
  {
    id: 'harvestrain',
    name: 'Golden Harvest Rain',
    description: 'Cloudburst over all untreated crops: 2.8× speed and +15% instant.',
    price: 75000,
    speedMultiplier: 2.8,
    instantBoostPct: 15,
    appliesToAll: true,
    unlockCost: 140000,
    accentColor: '#D47B19',
  },
];

export const EXPANSION_TIERS: ExpansionTier[] = [
  {
    level: 0,
    label: 'Starter Plot',
    width: 4,
    height: 4,
    baseCost: 0,
    description: '16 fertile soil squares — room for your first beds and a 2×2 patch.',
  },
  {
    level: 1,
    label: 'East Hedgerow',
    width: 5,
    height: 4,
    baseCost: 500,
    description: 'Clears the east brambles to unlock 20 farm squares.',
  },
  {
    level: 2,
    label: 'South Meadow',
    width: 5,
    height: 5,
    baseCost: 1400,
    description: 'Expands into a balanced 5×5 homestead (25 squares).',
  },
  {
    level: 3,
    label: 'Sunlit Terrace',
    width: 6,
    height: 5,
    baseCost: 3200,
    description: 'Opens an extra column for sprawling 1×2 trellises (30 squares).',
  },
  {
    level: 4,
    label: 'Orchard Square',
    width: 6,
    height: 6,
    baseCost: 6800,
    description: 'A generous 6×6 estate with room for nine 2×2 groves (36 squares).',
  },
  {
    level: 5,
    label: 'Riverbend Strip',
    width: 7,
    height: 6,
    baseCost: 13500,
    description: 'Rich alluvial soil stretching across 42 squares.',
  },
  {
    level: 6,
    label: 'Golden Acre',
    width: 7,
    height: 7,
    baseCost: 26000,
    description: '49 fertile plots fit for a master cultivator.',
  },
  {
    level: 7,
    label: 'Grand Sunmeadow Estate',
    width: 8,
    height: 8,
    baseCost: 50000,
    description: 'The full 8×8 sanctuary — 64 sunlit plots of botanical abundance.',
  },
];

export const DAILY_ADVENTURES: DailyAdventureDefinition[] = [
  {
    id: 'morning-market-rush',
    title: 'Morning Market Rush',
    subtitle: 'Follow the grower’s dawn ritual in exact order to fill the village baskets.',
    rewardMoney: 420,
    rewardSeeds: { strawberry: 2, greenbean: 1 },
    rewardChemicals: { heliogrow: 1 },
    steps: [
      {
        id: 'step-1',
        title: 'Stock the Satchel',
        instruction: 'Buy any seed from the Garden Shop.',
        actionType: 'buy_seed',
        target: 1,
      },
      {
        id: 'step-2',
        title: 'Sow Fresh Furrows',
        instruction: 'Plant 2 crops on your farm grid.',
        actionType: 'plant_any',
        target: 2,
      },
      {
        id: 'step-3',
        title: 'Feed the Roots',
        instruction: 'Apply any growth chemical to a planted crop.',
        actionType: 'apply_chemical',
        target: 1,
      },
      {
        id: 'step-4',
        title: 'Bring In the Harvest',
        instruction: 'Harvest 1 fully mature crop.',
        actionType: 'harvest_mature',
        target: 1,
      },
    ],
  },
  {
    id: 'trellis-and-vine',
    title: 'Trellis & Vine Craft',
    subtitle: 'Master twin-square crops in sequence to win the Guild Arborist prize.',
    rewardMoney: 550,
    rewardSeeds: { corn: 2, radish: 3 },
    rewardChemicals: { rootboost: 2 },
    steps: [
      {
        id: 'step-1',
        title: 'Acquire a Twin-Row Seed',
        instruction: 'Buy a 1×2 seed (such as Green Beans or Corn) in the Shop.',
        actionType: 'buy_seed_size',
        requiredFootprint: '1x2',
        target: 1,
      },
      {
        id: 'step-2',
        title: 'Raise the Trellis',
        instruction: 'Plant a 1×2 crop on your farm grid.',
        actionType: 'plant_size',
        requiredFootprint: '1x2',
        target: 1,
      },
      {
        id: 'step-3',
        title: 'Brew & Boost',
        instruction: 'Buy any growth chemical from the Garden Shop.',
        actionType: 'buy_chemical',
        target: 1,
      },
      {
        id: 'step-4',
        title: 'Reap the Bounty',
        instruction: 'Harvest 2 mature crops from your farm.',
        actionType: 'harvest_mature',
        target: 2,
      },
    ],
  },
  {
    id: 'botanical-alchemist',
    title: 'Botanical Alchemist',
    subtitle: 'Experiment with soil tonics in strict sequence to accelerate today’s bloom.',
    rewardMoney: 480,
    rewardSeeds: { carrot: 3, lavender: 1 },
    rewardChemicals: { chronobloom: 1 },
    steps: [
      {
        id: 'step-1',
        title: 'Plant a Compact Bed',
        instruction: 'Plant a 1×1 seed on your farm grid.',
        actionType: 'plant_size',
        requiredFootprint: '1x1',
        target: 1,
      },
      {
        id: 'step-2',
        title: 'Visit the Apothecary Shelf',
        instruction: 'Buy any growth chemical from the Garden Shop.',
        actionType: 'buy_chemical',
        target: 1,
      },
      {
        id: 'step-3',
        title: 'Apply the Formula',
        instruction: 'Apply a growth chemical to a growing plant.',
        actionType: 'apply_chemical',
        target: 1,
      },
      {
        id: 'step-4',
        title: 'Collect Market Coin',
        instruction: 'Earn at least $40 from harvesting mature plants.',
        actionType: 'earn_coins',
        target: 40,
      },
    ],
  },
  {
    id: 'sunlit-patch-festival',
    title: 'Sunlit Patch Festival',
    subtitle: 'Prepare the meadow step-by-step for tonight’s lantern market.',
    rewardMoney: 620,
    rewardSeeds: { pumpkin: 1, radish: 3 },
    rewardChemicals: { heliogrow: 2 },
    steps: [
      {
        id: 'step-1',
        title: 'Gather Quick Seeds',
        instruction: 'Buy 2 seeds from the Garden Shop.',
        actionType: 'buy_seed',
        target: 2,
      },
      {
        id: 'step-2',
        title: 'Fill the Furrows',
        instruction: 'Plant 2 crops on your grid.',
        actionType: 'plant_any',
        target: 2,
      },
      {
        id: 'step-3',
        title: 'First Mature Picking',
        instruction: 'Harvest 1 mature crop.',
        actionType: 'harvest_mature',
        target: 1,
      },
      {
        id: 'step-4',
        title: 'Nourish the Next Wave',
        instruction: 'Apply a growth chemical to any growing plant.',
        actionType: 'apply_chemical',
        target: 1,
      },
    ],
  },
  {
    id: 'golden-soil-challenge',
    title: 'Golden Soil Challenge',
    subtitle: 'Cultivate, accelerate, and harvest in disciplined order for extra coins.',
    rewardMoney: 520,
    rewardSeeds: { strawberry: 2, carrot: 2 },
    rewardChemicals: { rootboost: 2 },
    steps: [
      {
        id: 'step-1',
        title: 'Prepare a Tonic',
        instruction: 'Buy 1 growth chemical from the Shop.',
        actionType: 'buy_chemical',
        target: 1,
      },
      {
        id: 'step-2',
        title: 'Sow New Roots',
        instruction: 'Plant a 1×1 seed on your farm.',
        actionType: 'plant_size',
        requiredFootprint: '1x1',
        target: 1,
      },
      {
        id: 'step-3',
        title: 'Accelerate Maturity',
        instruction: 'Apply a growth chemical to a planted crop.',
        actionType: 'apply_chemical',
        target: 1,
      },
      {
        id: 'step-4',
        title: 'Sell Mature Produce',
        instruction: 'Harvest 2 mature crops.',
        actionType: 'harvest_mature',
        target: 2,
      },
    ],
  },
  {
    id: 'pollinators-dawn',
    title: 'Pollinator’s Dawn',
    subtitle: 'Plant blossoms and bring in fresh produce in order to attract meadow bees.',
    rewardMoney: 580,
    rewardSeeds: { lavender: 2, greenbean: 2 },
    rewardChemicals: { cloudmist: 1 },
    steps: [
      {
        id: 'step-1',
        title: 'Seed Selection',
        instruction: 'Buy a 1×1 seed in the Garden Shop.',
        actionType: 'buy_seed_size',
        requiredFootprint: '1x1',
        target: 1,
      },
      {
        id: 'step-2',
        title: 'Plant the Meadow',
        instruction: 'Plant 2 crops on your farm grid.',
        actionType: 'plant_any',
        target: 2,
      },
      {
        id: 'step-3',
        title: 'Sweeten the Harvest',
        instruction: 'Harvest 1 mature crop.',
        actionType: 'harvest_mature',
        target: 1,
      },
      {
        id: 'step-4',
        title: 'Restock & Earn',
        instruction: 'Earn $50 from harvesting mature crops.',
        actionType: 'earn_coins',
        target: 50,
      },
    ],
  },
  {
    id: 'grand-harvest-parade',
    title: 'Grand Harvest Parade',
    subtitle: 'Complete the four-part growers’ sequence to earn the festival purse.',
    rewardMoney: 680,
    rewardSeeds: { pumpkin: 1, corn: 1, radish: 2 },
    rewardChemicals: { chronobloom: 1 },
    steps: [
      {
        id: 'step-1',
        title: 'Shop for Seeds',
        instruction: 'Buy any seed from the Garden Shop.',
        actionType: 'buy_seed',
        target: 1,
      },
      {
        id: 'step-2',
        title: 'Shop for Tonics',
        instruction: 'Buy any growth chemical from the Garden Shop.',
        actionType: 'buy_chemical',
        target: 1,
      },
      {
        id: 'step-3',
        title: 'Plant & Boost',
        instruction: 'Apply a growth chemical to a planted crop.',
        actionType: 'apply_chemical',
        target: 1,
      },
      {
        id: 'step-4',
        title: 'Celebrate Maturity',
        instruction: 'Harvest 2 mature crops.',
        actionType: 'harvest_mature',
        target: 2,
      },
    ],
  },
];

export function getTodayDateKey(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDailyAdventureForDate(dateKey: string): DailyAdventureDefinition {
  // Deterministic hash from YYYY-MM-DD so every day has a distinct event
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 1000003;
  }
  return DAILY_ADVENTURES[Math.abs(hash) % DAILY_ADVENTURES.length];
}

export function createFreshAdventureProgress(dateKey: string): DailyAdventureProgress {
  const adventure = getDailyAdventureForDate(dateKey);
  return {
    dateKey,
    adventureId: adventure.id,
    stepCounts: adventure.steps.map(() => 0),
    completedSteps: adventure.steps.map(() => false),
    rewardClaimed: false,
  };
}

export function ensureTodayAdventure(
  progress: DailyAdventureProgress | undefined,
  dateKey = getTodayDateKey()
): DailyAdventureProgress {
  const todayDef = getDailyAdventureForDate(dateKey);
  if (
    progress &&
    progress.dateKey === dateKey &&
    progress.adventureId === todayDef.id &&
    Array.isArray(progress.stepCounts) &&
    Array.isArray(progress.completedSteps) &&
    progress.stepCounts.length === todayDef.steps.length
  ) {
    return progress;
  }
  return createFreshAdventureProgress(dateKey);
}

export function createDefaultGlobalSettings(): GlobalGameSettings {
  return {
    globalGrowthRate: 1,
    globalSeedPriceMultiplier: 1,
    globalHarvestPayoutMultiplier: 1,
    landCostMultiplier: 1,
    dailyRewardMultiplier: 1,
    plantOverrides: {},
    chemicalOverrides: {},
    updatedAt: Date.now(),
    updatedBy: 'System Defaults',
  };
}

export const FARM_ESTATES: FarmEstateDefinition[] = [
  {
    index: 0,
    id: 'sunmeadow-homestead',
    name: 'Sunmeadow Homestead',
    description: 'Your sunlit starter homestead surrounded by meadow wildflowers.',
    unlockCost: 0,
    requiredPrevExpansionLevel: 0,
    requiredHarvests: 0,
    requiredAnimalsSold: 0,
    grassTheme: { base: '#78ba43', light: '#8fd354', dark: '#63a334', hi: '#9de360', border: '#2d4720' },
  },
  {
    index: 1,
    id: 'clover-creek',
    name: "Chris's Clover",
    description: 'Lush creekside loam where spring sprouts and twin vines thrive.',
    unlockCost: 50000,
    requiredPrevExpansionLevel: 3, // 6x5 Sunlit Terrace
    requiredHarvests: 40,
    requiredAnimalsSold: 0,
    grassTheme: { base: '#5eb552', light: '#7ad169', dark: '#4a9940', hi: '#94e67e', border: '#1f4725' },
  },
  {
    index: 2,
    id: 'willow-hollow',
    name: "Gracie's Grove",
    description: 'Sheltered valley earth bordered by whispering willow groves.',
    unlockCost: 200000,
    requiredPrevExpansionLevel: 4, // 6x6 Orchard Square
    requiredHarvests: 100,
    requiredAnimalsSold: 0,
    grassTheme: { base: '#6ab062', light: '#84cc78', dark: '#54964d', hi: '#9ee090', border: '#244729' },
  },
  {
    index: 3,
    id: 'amber-ridge',
    name: "Ava's Amber Ridge",
    description: 'Warm hillside terrace bathed in golden afternoon sunlight.',
    unlockCost: 700000,
    requiredPrevExpansionLevel: 5, // 7x6 Riverbend Strip
    requiredHarvests: 180,
    requiredAnimalsSold: 4,
    grassTheme: { base: '#9bb543', light: '#b5cf57', dark: '#809932', hi: '#c9e368', border: '#424d1a' },
  },
  {
    index: 4,
    id: 'applewood-orchard',
    name: "Kody's Orchard",
    description: 'Deep orchard soil tailored for sprawling 2×2 fruit trees.',
    unlockCost: 2200000,
    requiredPrevExpansionLevel: 6, // 7x7 Golden Acre
    requiredHarvests: 280,
    requiredAnimalsSold: 10,
    grassTheme: { base: '#73b349', light: '#8ecc5e', dark: '#5c9937', hi: '#a5e072', border: '#29471d' },
  },
  {
    index: 5,
    id: 'misty-glen',
    name: "Kennedy's Glen",
    description: 'Cool highland meadow watered by soft morning valley mist.',
    unlockCost: 6000000,
    requiredPrevExpansionLevel: 7, // 8x8 Grand Estate
    requiredHarvests: 400,
    requiredAnimalsSold: 18,
    grassTheme: { base: '#56ab78', light: '#70c791', dark: '#428f61', hi: '#8be0aa', border: '#1c4733' },
  },
  {
    index: 6,
    id: 'honeycomb-meadow',
    name: "Katie's Honeycomb",
    description: 'Pollinator haven humming with wild golden clover blooms.',
    unlockCost: 15000000,
    requiredPrevExpansionLevel: 7,
    requiredHarvests: 550,
    requiredAnimalsSold: 28,
    grassTheme: { base: '#8fbf45', light: '#a8d95b', dark: '#75a333', hi: '#bdeb6e', border: '#394f19' },
  },
  {
    index: 7,
    id: 'starlight-terrace',
    name: "Seaver's Starlight",
    description: 'Elevated plateau glowing beneath crisp twilight skies.',
    unlockCost: 32000000,
    requiredPrevExpansionLevel: 7,
    requiredHarvests: 750,
    requiredAnimalsSold: 40,
    grassTheme: { base: '#539e7a', light: '#6cb892', dark: '#3f8262', hi: '#87d4ad', border: '#1a3d33' },
  },
  {
    index: 8,
    id: 'emerald-basin',
    name: "Fayza's Fields",
    description: 'Fertile emerald river basin overflowing with rich nutrients.',
    unlockCost: 64000000,
    requiredPrevExpansionLevel: 7,
    requiredHarvests: 1000,
    requiredAnimalsSold: 55,
    grassTheme: { base: '#48ad58', light: '#62c96f', dark: '#369145', hi: '#7de388', border: '#164521' },
  },
  {
    index: 9,
    id: 'golden-crown-estate',
    name: "Kelson's Crown",
    description: "The legendary tenth estate overlooking all of Mimi's Farm Valley.",
    unlockCost: 120000000,
    requiredPrevExpansionLevel: 7,
    requiredHarvests: 1350,
    requiredAnimalsSold: 75,
    grassTheme: { base: '#a6ba41', light: '#c2d656', dark: '#8a9e2e', hi: '#d9eb6c', border: '#4a4f16' },
  },
];

const LEGACY_ESTATE_NAMES: Record<string, string> = {
  'clover-creek': 'Clover Creek',
  'willow-hollow': 'Willow Hollow',
  'amber-ridge': 'Amber Ridge',
  'applewood-orchard': 'Applewood Orchard',
  'misty-glen': 'Misty Glen',
  'honeycomb-meadow': 'Honeycomb Meadow',
  'starlight-terrace': 'Starlight Terrace',
  'emerald-basin': 'Emerald Basin',
  'golden-crown-estate': 'Golden Crown Estate',
};

function resolvePlotName(rawName: unknown, estate: FarmEstateDefinition): string {
  const trimmed = String(rawName || '').trim();
  if (!trimmed || trimmed === LEGACY_ESTATE_NAMES[estate.id]) {
    return estate.name.slice(0, 60);
  }
  return trimmed.slice(0, 60);
}

export const VALID_FARM_ESTATE_IDS = new Set(FARM_ESTATES.map((f) => f.id));

export const BARN_UNLOCK_FARM_COUNT = 3;

export const BARN_CATALOG: BarnDefinition[] = [
  {
    id: 'small_coop',
    name: 'Small Coop Barn',
    tagline: 'A cozy timber coop for small farmyard critters (Chickens, Ducks & Rabbits).',
    tier: 1,
    capacity: 4,
    cost: 75000,
    requiredPriorTierAnimalsSold: 0,
    accentColor: '#C47E3E',
  },
  {
    id: 'timber_barn',
    name: 'Timber Homestead Barn',
    tagline: 'Sturdy red-plank barn adding pens for Goats, Sheep & Pigs.',
    tier: 2,
    capacity: 8,
    cost: 280000,
    requiredPriorTierAnimalsSold: 4,
    accentColor: '#B83D2D',
  },
  {
    id: 'pasture_barn',
    name: 'Pasture Dairy Barn',
    tagline: 'Spacious gambrel-roof barn built for Cows, Alpacas & Donkeys.',
    tier: 3,
    capacity: 14,
    cost: 950000,
    requiredPriorTierAnimalsSold: 6,
    accentColor: '#962B24',
  },
  {
    id: 'grand_barn',
    name: 'Grand Estate Barn',
    tagline: 'Monumental ranch hall capable of housing Horses, Buffalo & Bulls.',
    tier: 4,
    capacity: 24,
    cost: 3500000,
    requiredPriorTierAnimalsSold: 8,
    accentColor: '#7A2034',
  },
];

export const ANIMAL_CATALOG: AnimalDefinition[] = [
  // Tier 1: Small Coop Barn+
  {
    id: 'chicken',
    name: 'Chicken',
    tagline: 'Cheerful speckled hen that grows plump on meadow grain.',
    minBarnTier: 1,
    buyCost: 8000,
    sellValue: 13500,
    growSeconds: 1800, // 30m
    accentColor: '#E59A2E',
  },
  {
    id: 'duck',
    name: 'Duck',
    tagline: 'Glossy-feathered pond duck prized at village markets.',
    minBarnTier: 1,
    buyCost: 14000,
    sellValue: 24000,
    growSeconds: 3600, // 1h
    accentColor: '#2E8A5E',
  },
  {
    id: 'rabbit',
    name: 'Rabbit',
    tagline: 'Fluffy heirloom rabbit yielding premium market coin.',
    minBarnTier: 1,
    buyCost: 24000,
    sellValue: 42000,
    growSeconds: 7200, // 2h
    accentColor: '#D699A8',
  },

  // Tier 2: Timber Homestead Barn+
  {
    id: 'goat',
    name: 'Goat',
    tagline: 'Nimble bearded goat prized by mountain creameries.',
    minBarnTier: 2,
    buyCost: 45000,
    sellValue: 81000,
    growSeconds: 14400, // 4h
    accentColor: '#9C8162',
  },
  {
    id: 'sheep',
    name: 'Sheep',
    tagline: 'Thick-fleeced heritage sheep fetching rich wool-fair coin.',
    minBarnTier: 2,
    buyCost: 78000,
    sellValue: 142000,
    growSeconds: 21600, // 6h
    accentColor: '#8B9AA6',
  },
  {
    id: 'pig',
    name: 'Pig',
    tagline: 'Hearty spotted hog raised for grand harvest auctions.',
    minBarnTier: 2,
    buyCost: 125000,
    sellValue: 230000,
    growSeconds: 28800, // 8h
    accentColor: '#E07E8E',
  },

  // Tier 3: Pasture Dairy Barn+
  {
    id: 'cow',
    name: 'Cow',
    tagline: 'Classic spotted cow — too large for small or timber barns.',
    minBarnTier: 3,
    buyCost: 220000,
    sellValue: 415000,
    growSeconds: 43200, // 12h
    accentColor: '#4A5568',
  },
  {
    id: 'alpaca',
    name: 'Alpaca',
    tagline: 'Velvety highland alpaca prized for luxury golden fleece.',
    minBarnTier: 3,
    buyCost: 340000,
    sellValue: 655000,
    growSeconds: 57600, // 16h
    accentColor: '#D69E3A',
  },
  {
    id: 'donkey',
    name: 'Donkey',
    tagline: 'Sturdy valley pack donkey commanding top livestock prices.',
    minBarnTier: 3,
    buyCost: 480000,
    sellValue: 940000,
    growSeconds: 72000, // 20h
    accentColor: '#767D8A',
  },

  // Tier 4: Grand Estate Barn
  {
    id: 'horse',
    name: 'Horse',
    tagline: 'Majestic chestnut draft horse worthy of a royal ranch.',
    minBarnTier: 4,
    buyCost: 750000,
    sellValue: 1500000,
    growSeconds: 86400, // 24h
    accentColor: '#8F4724',
  },
  {
    id: 'buffalo',
    name: 'Buffalo',
    tagline: 'Mighty horned meadow buffalo rewarding deep patience.',
    minBarnTier: 4,
    buyCost: 1200000,
    sellValue: 2450000,
    growSeconds: 115200, // 32h
    accentColor: '#3B4252',
  },
  {
    id: 'highlandbull',
    name: 'Bull',
    tagline: 'Legendary shaggy-coated champion bull of Mimi’s Valley.',
    minBarnTier: 4,
    buyCost: 2000000,
    sellValue: 4200000,
    growSeconds: 172800, // 48h
    accentColor: '#A84B1C',
  },
];

export const MAX_FEEDS_PER_ANIMAL = 1;

export const FEED_CATALOG: FeedDefinition[] = [
  {
    id: 'clover_pellets',
    name: 'Clover Pellets',
    description: 'Boosts one untreated animal to 1.35× growth speed (max 1 feed per animal).',
    price: 1200,
    speedMultiplier: 1.35,
    instantBoostPct: 0,
    appliesToAll: false,
    accentColor: '#439649',
  },
  {
    id: 'sweet_oats',
    name: 'Sweet Oat Mash',
    description: 'Accelerates one untreated animal to 1.75× speed with +5% instant growth.',
    price: 4800,
    speedMultiplier: 1.75,
    instantBoostPct: 5,
    appliesToAll: false,
    accentColor: '#D68923',
  },
  {
    id: 'meadow_hay_bale',
    name: 'Meadow Hay Bale',
    description: 'Feeds all untreated animals in this barn: 1.5× speed (+5% instant).',
    price: 18000,
    speedMultiplier: 1.5,
    instantBoostPct: 5,
    appliesToAll: true,
    accentColor: '#C99B2E',
  },
  {
    id: 'honey_grain',
    name: 'Honeyed Grain Mix',
    description: 'Boosts one untreated animal to 2.4× speed and leaps maturity by +12%.',
    price: 22000,
    speedMultiplier: 2.4,
    instantBoostPct: 12,
    appliesToAll: false,
    unlockCost: 35000,
    accentColor: '#E0921B',
  },
  {
    id: 'orchard_feast',
    name: 'Orchard Trough Feast',
    description: 'Treats all untreated animals in this barn: 2.0× speed and +10% instant.',
    price: 65000,
    speedMultiplier: 2.0,
    instantBoostPct: 10,
    appliesToAll: true,
    unlockCost: 95000,
    accentColor: '#C44536',
  },
  {
    id: 'golden_alfalfa',
    name: 'Golden Alfalfa Feast',
    description: 'Premium feast for all untreated barn animals: 2.8× speed and +15% instant.',
    price: 180000,
    speedMultiplier: 2.8,
    instantBoostPct: 15,
    appliesToAll: true,
    unlockCost: 280000,
    accentColor: '#D4A017',
  },
];

export const VALID_BARN_IDS = new Set(BARN_CATALOG.map((b) => b.id));
export const VALID_ANIMAL_IDS = new Set(ANIMAL_CATALOG.map((a) => a.id));
export const VALID_FEED_IDS = new Set(FEED_CATALOG.map((f) => f.id));

export function isFeedUnlocked(
  farm: Pick<PlayerFarm, 'unlockedFeeds' | 'feedInventory'>,
  feed: Pick<FeedDefinition, 'id' | 'unlockCost'>
): boolean {
  if (!feed.unlockCost || feed.unlockCost <= 0) return true;
  if (Array.isArray(farm.unlockedFeeds) && farm.unlockedFeeds.includes(feed.id)) return true;
  if ((farm.feedInventory?.[feed.id] || 0) > 0) return true;
  return false;
}

export function getEffectiveFeed(
  feed: FeedDefinition,
  settings: GlobalGameSettings
): EffectiveFeed {
  const price = Math.max(1, Math.round(feed.price * settings.globalSeedPriceMultiplier));
  const unlockCost = feed.unlockCost
    ? Math.max(1, Math.round(feed.unlockCost * settings.globalSeedPriceMultiplier))
    : 0;
  return {
    ...feed,
    price,
    unlockCost,
    basePrice: feed.price,
    baseSpeedMultiplier: feed.speedMultiplier,
  };
}

export function getEffectiveFeeds(settings: GlobalGameSettings): EffectiveFeed[] {
  return FEED_CATALOG.map((f) => getEffectiveFeed(f, settings));
}

export function getEffectiveFeedById(
  feedId: string,
  settings: GlobalGameSettings
): EffectiveFeed | undefined {
  const found = FEED_CATALOG.find((f) => f.id === feedId);
  return found ? getEffectiveFeed(found, settings) : undefined;
}

export function getBarnById(barnId: string | null | undefined): BarnDefinition | undefined {
  if (!barnId) return undefined;
  return BARN_CATALOG.find((b) => b.id === barnId);
}

export function getMinBarnForTier(tier: BarnTier): BarnDefinition {
  return BARN_CATALOG.find((b) => b.tier === tier) || BARN_CATALOG[0];
}

export function getEffectiveBarnCost(
  barn: BarnDefinition,
  settings: GlobalGameSettings
): number {
  return Math.max(1, Math.round(barn.cost * settings.landCostMultiplier));
}

export function getEffectiveAnimal(
  animal: AnimalDefinition,
  settings: GlobalGameSettings
): EffectiveAnimal {
  const buyCost = Math.max(1, Math.round(animal.buyCost * settings.globalSeedPriceMultiplier));
  const sellValue = Math.max(
    1,
    Math.round(animal.sellValue * settings.globalHarvestPayoutMultiplier)
  );
  const growSeconds = Math.max(
    5,
    Math.round(animal.growSeconds / Math.max(0.1, settings.globalGrowthRate))
  );
  return {
    ...animal,
    buyCost,
    sellValue,
    growSeconds,
    baseBuyCost: animal.buyCost,
    baseSellValue: animal.sellValue,
    baseGrowSeconds: animal.growSeconds,
  };
}

export function getEffectiveAnimals(settings: GlobalGameSettings): EffectiveAnimal[] {
  return ANIMAL_CATALOG.map((a) => getEffectiveAnimal(a, settings));
}

export function getEffectiveAnimalById(
  animalId: string,
  settings: GlobalGameSettings
): EffectiveAnimal | undefined {
  const found = ANIMAL_CATALOG.find((a) => a.id === animalId);
  return found ? getEffectiveAnimal(found, settings) : undefined;
}

export function getAnimalGrowthState(
  animal: RaisedAnimal,
  settings: GlobalGameSettings,
  now: number
): {
  progress: number;
  isMature: boolean;
  remainingMs: number;
  stage: 'baby' | 'growing' | 'mature';
  effectiveTotalMs: number;
} {
  const def = getEffectiveAnimalById(animal.animalId, settings);
  const effectiveGrowSeconds = def ? def.growSeconds : 1800;
  const speed = Math.max(1, Math.min(10, Number(animal.speedMultiplier) || 1));
  const effectiveTotalMs = Math.max(1000, (effectiveGrowSeconds * 1000) / speed);
  const bankedProgress = Math.max(0, Math.min(1, Number(animal.bonusProgress) || 0));
  const remainingToMature = (1 - bankedProgress) * effectiveTotalMs;
  const maturedAt = animal.boughtAt + remainingToMature;
  const elapsedMs = Math.max(0, now - animal.boughtAt);
  const progress = Math.min(1, bankedProgress + elapsedMs / effectiveTotalMs);
  const isMature = progress >= 1 || now >= maturedAt;
  const remainingMs = isMature ? 0 : Math.max(0, Math.ceil(maturedAt - now));

  let stage: 'baby' | 'growing' | 'mature' = 'baby';
  if (isMature) {
    stage = 'mature';
  } else if (progress >= 0.45) {
    stage = 'growing';
  }

  return {
    progress,
    isMature,
    remainingMs,
    stage,
    effectiveTotalMs,
  };
}

export function areBarnsUnlocked(farm: Pick<PlayerFarm, 'farmPlots'>): boolean {
  return (farm.farmPlots?.length || 1) >= BARN_UNLOCK_FARM_COUNT;
}

export function getOwnedBarnPlots(
  farm: Pick<PlayerFarm, 'farmPlots'>
): { plotIndex: number; plot: FarmPlot; barn: BarnDefinition }[] {
  const results: { plotIndex: number; plot: FarmPlot; barn: BarnDefinition }[] = [];
  (farm.farmPlots || []).forEach((plot, plotIndex) => {
    const barn = getBarnById(plot.barnId);
    if (barn) {
      results.push({ plotIndex, plot, barn });
    }
  });
  return results;
}

export function hasAnyBarn(farm: Pick<PlayerFarm, 'farmPlots'>): boolean {
  return getOwnedBarnPlots(farm).length > 0;
}

export function getHighestOwnedBarnTier(farm: Pick<PlayerFarm, 'farmPlots'>): number {
  let maxTier = 0;
  for (const entry of getOwnedBarnPlots(farm)) {
    if (entry.barn.tier > maxTier) maxTier = entry.barn.tier;
  }
  return maxTier;
}

export function canBarnHouseAnimal(
  barn: BarnDefinition | undefined,
  animal: Pick<AnimalDefinition, 'minBarnTier'>
): boolean {
  if (!barn) return false;
  return barn.tier >= animal.minBarnTier;
}

// =========================================================
// MASTERY & ESTATE MILESTONE PROGRESSION
// =========================================================
export function createEmptyMastery(): FarmMastery {
  return { h1x1: 0, h1x2: 0, h2x2: 0, a1: 0, a2: 0, a3: 0, a4: 0 };
}

export function normalizeMastery(raw: Partial<FarmMastery> | undefined): FarmMastery {
  const clamp = (v: unknown) => Math.max(0, Math.min(10000000, Math.trunc(Number(v) || 0)));
  return {
    h1x1: clamp(raw?.h1x1),
    h1x2: clamp(raw?.h1x2),
    h2x2: clamp(raw?.h2x2),
    a1: clamp(raw?.a1),
    a2: clamp(raw?.a2),
    a3: clamp(raw?.a3),
    a4: clamp(raw?.a4),
  };
}

export function getTotalAnimalsSold(mastery: Partial<FarmMastery> | undefined): number {
  const m = normalizeMastery(mastery);
  return m.a1 + m.a2 + m.a3 + m.a4;
}

export function getSeedRequiredFarms(
  seed: Pick<SeedDefinition, 'requiredFarms' | 'unlockCost'>
): number {
  if (!seed.unlockCost || seed.unlockCost <= 0) return 1;
  return Math.max(1, Math.min(FARM_ESTATES.length, Math.trunc(seed.requiredFarms || 1)));
}

export function getSeedsUnlockedByFarmCount(farmCount: number): SeedDefinition[] {
  return SEED_CATALOG.filter(
    (s) => (s.unlockCost || 0) > 0 && getSeedRequiredFarms(s) === farmCount
  );
}

export function getSeedMasteryRequirement(
  seed: Pick<SeedDefinition, 'footprint' | 'unlockCost' | 'requiredFarms'>
): { footprint: '1x1' | '1x2' | '2x2'; required: number } {
  const cost = seed.unlockCost || 0;
  if (cost <= 0) return { footprint: seed.footprint, required: 0 };
  const reqFarms = getSeedRequiredFarms(seed);
  const tierIdx = reqFarms <= 1 ? 0 : reqFarms <= 3 ? 1 : reqFarms <= 6 ? 2 : 3;
  const table: Record<'1x1' | '1x2' | '2x2', [number, number, number, number]> = {
    '1x1': [8, 20, 45, 85],
    '1x2': [6, 14, 30, 60],
    '2x2': [4, 10, 22, 45],
  };
  return { footprint: seed.footprint, required: table[seed.footprint][tierIdx] };
}

export function checkSeedUnlockMilestones(
  farm: Pick<PlayerFarm, 'mastery' | 'totalHarvests' | 'farmPlots'>,
  seed: Pick<SeedDefinition, 'footprint' | 'unlockCost' | 'requiredFarms'>
): {
  met: boolean;
  farmsMet: boolean;
  ownedFarms: number;
  requiredFarms: number;
  requiredFarmName: string;
  harvestsMet: boolean;
  current: number;
  required: number;
  footprint: '1x1' | '1x2' | '2x2';
} {
  const ownedFarms = Math.max(1, farm.farmPlots?.length || 1);
  const requiredFarms = getSeedRequiredFarms(seed);
  const requiredEstate = FARM_ESTATES[requiredFarms - 1] || FARM_ESTATES[0];
  const farmsMet = ownedFarms >= requiredFarms;
  const req = getSeedMasteryRequirement(seed);
  if (req.required <= 0 && requiredFarms <= 1) {
    return {
      met: true,
      farmsMet: true,
      ownedFarms,
      requiredFarms: 1,
      requiredFarmName: requiredEstate.name,
      harvestsMet: true,
      current: 0,
      required: 0,
      footprint: req.footprint,
    };
  }
  const m = normalizeMastery(farm.mastery);
  const footprintCount =
    req.footprint === '1x1' ? m.h1x1 : req.footprint === '1x2' ? m.h1x2 : m.h2x2;
  // Backwards-compatibility credit: if mastery tracking is fresh on an older save, credit totalHarvests
  const trackedTotal = m.h1x1 + m.h1x2 + m.h2x2 + m.a1 + m.a2 + m.a3 + m.a4;
  const legacyCredit = trackedTotal === 0 ? Math.max(0, farm.totalHarvests || 0) : 0;
  const current = Math.max(footprintCount, legacyCredit);
  const harvestsMet = current >= req.required;
  return {
    met: farmsMet && harvestsMet,
    farmsMet,
    ownedFarms,
    requiredFarms,
    requiredFarmName: requiredEstate.name,
    harvestsMet,
    current,
    required: req.required,
    footprint: req.footprint,
  };
}

export function checkEstateMilestones(
  farm: Pick<PlayerFarm, 'farmPlots' | 'totalHarvests' | 'mastery'>,
  estate: FarmEstateDefinition
): {
  met: boolean;
  prevFarmOwned: boolean;
  prevExpansionMet: boolean;
  prevExpansionLabel: string;
  harvestsMet: boolean;
  currentHarvests: number;
  requiredHarvests: number;
  animalsMet: boolean;
  currentAnimals: number;
  requiredAnimals: number;
} {
  if (estate.index === 0) {
    return {
      met: true,
      prevFarmOwned: true,
      prevExpansionMet: true,
      prevExpansionLabel: '',
      harvestsMet: true,
      currentHarvests: farm.totalHarvests || 0,
      requiredHarvests: 0,
      animalsMet: true,
      currentAnimals: getTotalAnimalsSold(farm.mastery),
      requiredAnimals: 0,
    };
  }

  const plots = farm.farmPlots || [];
  const prevEstate = FARM_ESTATES[estate.index - 1];
  const prevOwnedPlot = prevEstate ? plots.find((p) => p.id === prevEstate.id) : undefined;
  const maxOwnedExpansion = plots.reduce((max, p) => Math.max(max, p.expansionLevel || 0), 0);
  const reqTier = EXPANSION_TIERS[estate.requiredPrevExpansionLevel] || EXPANSION_TIERS[0];
  const prevFarmOwned = Boolean(prevOwnedPlot) || plots.length >= estate.index;
  const prevExpansionMet =
    prevFarmOwned &&
    (prevOwnedPlot
      ? prevOwnedPlot.expansionLevel >= estate.requiredPrevExpansionLevel
      : maxOwnedExpansion >= estate.requiredPrevExpansionLevel);

  const currentHarvests = Math.max(0, farm.totalHarvests || 0);
  const harvestsMet = currentHarvests >= estate.requiredHarvests;

  const currentAnimals = getTotalAnimalsSold(farm.mastery);
  const animalsMet = currentAnimals >= estate.requiredAnimalsSold;

  return {
    met: prevExpansionMet && harvestsMet && animalsMet,
    prevFarmOwned,
    prevExpansionMet,
    prevExpansionLabel: `${prevEstate ? prevEstate.name : 'Previous farm'} expanded to ${
      reqTier.width
    }×${reqTier.height}`,
    harvestsMet,
    currentHarvests,
    requiredHarvests: estate.requiredHarvests,
    animalsMet,
    currentAnimals,
    requiredAnimals: estate.requiredAnimalsSold,
  };
}

export function checkBarnMasteryMilestones(
  farm: Pick<PlayerFarm, 'farmPlots' | 'mastery'>,
  barn: BarnDefinition
): {
  met: boolean;
  farmsMet: boolean;
  currentFarms: number;
  requiredFarms: number;
  priorTierMet: boolean;
  priorTier: number;
  currentSold: number;
  requiredSold: number;
} {
  const currentFarms = farm.farmPlots?.length || 1;
  const farmsMet = currentFarms >= BARN_UNLOCK_FARM_COUNT;
  if (barn.tier <= 1 || barn.requiredPriorTierAnimalsSold <= 0) {
    return {
      met: farmsMet,
      farmsMet,
      currentFarms,
      requiredFarms: BARN_UNLOCK_FARM_COUNT,
      priorTierMet: true,
      priorTier: 0,
      currentSold: 0,
      requiredSold: 0,
    };
  }
  const m = normalizeMastery(farm.mastery);
  const priorTier = barn.tier - 1;
  const currentSold =
    priorTier === 1 ? m.a1 : priorTier === 2 ? m.a2 : m.a3;
  const priorTierMet = currentSold >= barn.requiredPriorTierAnimalsSold;
  return {
    met: farmsMet && priorTierMet,
    farmsMet,
    currentFarms,
    requiredFarms: BARN_UNLOCK_FARM_COUNT,
    priorTierMet,
    priorTier,
    currentSold,
    requiredSold: barn.requiredPriorTierAnimalsSold,
  };
}

// =========================================================
// DYNAMIC MARKET DEMAND (HIGH-DEMAND SURGES)
// =========================================================
export const MARKET_CYCLE_MS = 30 * 60 * 1000; // Trending items rotate every 30 minutes

function seededPick<T>(items: T[], seed: number, offset: number): T {
  const h = Math.abs((seed * 2654435761 + offset * 1597334677) | 0);
  return items[h % items.length];
}

export function getMarketTrendingItems(now: number): {
  cycleIndex: number;
  cycleEndAt: number;
  remainingMs: number;
  trendingSeeds: { id: string; name: string; multiplier: number }[];
  trendingAnimals: { id: string; name: string; multiplier: number }[];
  multiplierById: Map<string, number>;
} {
  const cycleIndex = Math.floor(now / MARKET_CYCLE_MS);
  const cycleEndAt = (cycleIndex + 1) * MARKET_CYCLE_MS;
  const remainingMs = Math.max(0, cycleEndAt - now);

  const seeds1x1 = SEED_CATALOG.filter((s) => s.footprint === '1x1');
  const seeds1x2 = SEED_CATALOG.filter((s) => s.footprint === '1x2');
  const seeds2x2 = SEED_CATALOG.filter((s) => s.footprint === '2x2');

  const pick1 = seededPick(seeds1x1, cycleIndex, 11);
  const pick2 = seededPick(seeds1x2, cycleIndex, 23);
  const pick3 = seededPick(seeds2x2, cycleIndex, 37);

  const animalsLow = ANIMAL_CATALOG.filter((a) => a.minBarnTier <= 2);
  const animalsHigh = ANIMAL_CATALOG.filter((a) => a.minBarnTier >= 3);
  const pickA1 = seededPick(animalsLow, cycleIndex, 53);
  const pickA2 = seededPick(animalsHigh, cycleIndex, 71);

  const trendingSeeds = [
    { id: pick1.id, name: pick1.name, multiplier: 1.3 },
    { id: pick2.id, name: pick2.name, multiplier: 1.3 },
    { id: pick3.id, name: pick3.name, multiplier: 1.35 },
  ];
  const trendingAnimals = [
    { id: pickA1.id, name: pickA1.name, multiplier: 1.25 },
    { id: pickA2.id, name: pickA2.name, multiplier: 1.3 },
  ];

  const multiplierById = new Map<string, number>();
  for (const s of trendingSeeds) multiplierById.set(s.id, s.multiplier);
  for (const a of trendingAnimals) multiplierById.set(a.id, a.multiplier);

  return {
    cycleIndex,
    cycleEndAt,
    remainingMs,
    trendingSeeds,
    trendingAnimals,
    multiplierById,
  };
}

export function getItemMarketInfo(
  itemId: string,
  now: number
): {
  multiplier: number;
  pct: number;
  trend: 'surge' | 'normal';
} {
  const trending = getMarketTrendingItems(now);
  const rawMult = Math.max(1, Math.min(1.35, Number((trending.multiplierById.get(itemId) || 1).toFixed(2))));
  const pct = Math.round(rawMult * 100);
  const trend: 'surge' | 'normal' = rawMult >= 1.1 ? 'surge' : 'normal';
  return { multiplier: rawMult, pct, trend };
}

// =========================================================
// SOIL FERTILITY, RESTING & COMPOSTING
// =========================================================
export const SOIL_FULL_RECOVERY_MS = 20 * 60 * 1000; // 20m from 0% to 100% rich soil
export const SOIL_HARVEST_FATIGUE_MS = 5 * 60 * 1000; // Each harvest adds 5m (-25% fertility)

export function getTileFertility(
  soilFatigue: Record<string, number> | undefined,
  x: number,
  y: number,
  now: number
): {
  pct: number;
  state: 'rich' | 'tired' | 'depleted';
  speedFactor: number;
  yieldFactor: number;
  recoverMs: number;
} {
  const recoverAt = soilFatigue?.[`${x},${y}`] || 0;
  const recoverMs = Math.max(0, recoverAt - now);
  if (recoverMs <= 0) {
    return { pct: 100, state: 'rich', speedFactor: 1.0, yieldFactor: 1.0, recoverMs: 0 };
  }
  const fatigueRatio = Math.min(1, recoverMs / SOIL_FULL_RECOVERY_MS);
  const pct = Math.max(10, Math.round((1 - fatigueRatio) * 100));
  if (pct >= 75) {
    return { pct, state: 'rich', speedFactor: 1.0, yieldFactor: 1.0, recoverMs };
  }
  if (pct >= 40) {
    return { pct, state: 'tired', speedFactor: 0.85, yieldFactor: 0.9, recoverMs };
  }
  return { pct, state: 'depleted', speedFactor: 0.65, yieldFactor: 0.75, recoverMs };
}

export function getFootprintSoilQuality(
  soilFatigue: Record<string, number> | undefined,
  x: number,
  y: number,
  width: number,
  height: number,
  now: number
): {
  avgPct: number;
  state: 'rich' | 'tired' | 'depleted';
  speedFactor: number;
  yieldFactor: number;
} {
  let sumPct = 0;
  let tiles = 0;
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) {
      sumPct += getTileFertility(soilFatigue, x + dx, y + dy, now).pct;
      tiles++;
    }
  }
  const avgPct = tiles > 0 ? Math.round(sumPct / tiles) : 100;
  if (avgPct >= 75) {
    return { avgPct, state: 'rich', speedFactor: 1.0, yieldFactor: 1.0 };
  }
  if (avgPct >= 40) {
    return { avgPct, state: 'tired', speedFactor: 0.85, yieldFactor: 0.9 };
  }
  return { avgPct, state: 'depleted', speedFactor: 0.65, yieldFactor: 0.75 };
}

export function applyHarvestSoilFatigue(
  currentFatigue: Record<string, number> | undefined,
  x: number,
  y: number,
  width: number,
  height: number,
  now: number,
  fatigueFactor = 1
): Record<string, number> {
  const next: Record<string, number> = {};
  if (currentFatigue) {
    for (const [k, ts] of Object.entries(currentFatigue)) {
      if (ts > now) next[k] = ts;
    }
  }
  const maxRecoverAt = now + SOIL_FULL_RECOVERY_MS;
  const addedFatigueMs = Math.round(SOIL_HARVEST_FATIGUE_MS * Math.max(0.25, Math.min(1, fatigueFactor)));
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) {
      const key = `${x + dx},${y + dy}`;
      const base = Math.max(now, next[key] || now);
      next[key] = Math.min(maxRecoverAt, base + addedFatigueMs);
    }
  }
  return next;
}

export function getCompostPlotInfo(
  plot: Pick<FarmPlot, 'gridWidth' | 'gridHeight' | 'expansionLevel' | 'soilFatigue'>,
  now: number,
  discountFactor = 1
): { tiredTiles: number; depletedTiles: number; totalCost: number } {
  let tiredTiles = 0;
  let depletedTiles = 0;
  for (let y = 0; y < plot.gridHeight; y++) {
    for (let x = 0; x < plot.gridWidth; x++) {
      const f = getTileFertility(plot.soilFatigue, x, y, now);
      if (f.state === 'depleted') depletedTiles++;
      else if (f.state === 'tired') tiredTiles++;
    }
  }
  const costPerTile = 25 * (plot.expansionLevel + 1);
  const rawCost = tiredTiles * costPerTile + depletedTiles * costPerTile * 2;
  const totalCost =
    rawCost > 0 ? Math.max(1, Math.round(rawCost * Math.max(0.25, Math.min(1, discountFactor)))) : 0;
  return { tiredTiles, depletedTiles, totalCost };
}

export function getLiveCropHarvestPayout(
  crop: Pick<PlantedCrop, 'seedId' | 'x' | 'y' | 'width' | 'height'>,
  soilFatigue: Record<string, number> | undefined,
  settings: GlobalGameSettings,
  now: number,
  perkBonuses?: { payoutMultiplier?: number; extraSurgeBonus?: number }
): {
  payout: number;
  basePayout: number;
  marketPct: number;
  marketTrend: 'surge' | 'normal';
  soilState: 'rich' | 'tired' | 'depleted';
  soilYieldFactor: number;
} {
  const seed = getEffectiveSeedById(crop.seedId, settings);
  const basePayout = seed ? seed.harvestValue : 0;
  const market = getItemMarketInfo(crop.seedId, now);
  const soil = getFootprintSoilQuality(soilFatigue, crop.x, crop.y, crop.width, crop.height, now);
  const effectiveMarketMult =
    market.trend === 'surge'
      ? market.multiplier + Math.max(0, perkBonuses?.extraSurgeBonus || 0)
      : market.multiplier;
  const villageMult = Math.max(1, perkBonuses?.payoutMultiplier || 1);
  const payout = Math.max(
    1,
    Math.round(basePayout * effectiveMarketMult * soil.yieldFactor * villageMult)
  );
  return {
    payout,
    basePayout,
    marketPct: Math.round(effectiveMarketMult * 100),
    marketTrend: market.trend,
    soilState: soil.state,
    soilYieldFactor: soil.yieldFactor,
  };
}

export function getLiveAnimalSellPayout(
  animalId: string,
  settings: GlobalGameSettings,
  now: number,
  perkBonuses?: { payoutMultiplier?: number; extraSurgeBonus?: number }
): {
  payout: number;
  basePayout: number;
  marketPct: number;
  marketTrend: 'surge' | 'normal';
} {
  const animal = getEffectiveAnimalById(animalId, settings);
  const basePayout = animal ? animal.sellValue : 0;
  const market = getItemMarketInfo(animalId, now);
  const effectiveMarketMult =
    market.trend === 'surge'
      ? market.multiplier + Math.max(0, perkBonuses?.extraSurgeBonus || 0)
      : market.multiplier;
  const villageMult = Math.max(1, perkBonuses?.payoutMultiplier || 1);
  const payout = Math.max(1, Math.round(basePayout * effectiveMarketMult * villageMult));
  return {
    payout,
    basePayout,
    marketPct: Math.round(effectiveMarketMult * 100),
    marketTrend: market.trend,
  };
}

export function getEffectiveFarmUnlockCost(
  estate: FarmEstateDefinition,
  settings: GlobalGameSettings
): number {
  if (estate.unlockCost <= 0) return 0;
  return Math.max(1, Math.round(estate.unlockCost * settings.landCostMultiplier));
}

export function createPlotFromEstate(
  estate: FarmEstateDefinition,
  customName?: string
): FarmPlot {
  return {
    id: estate.id,
    index: estate.index,
    name: (customName?.trim() || estate.name).slice(0, 60),
    expansionLevel: 0,
    gridWidth: EXPANSION_TIERS[0].width,
    gridHeight: EXPANSION_TIERS[0].height,
    plantedCrops: [],
  };
}

export function normalizeFarmPlots(farm: PlayerFarm): PlayerFarm {
  let plots: FarmPlot[];
  if (Array.isArray(farm.farmPlots) && farm.farmPlots.length > 0) {
    plots = farm.farmPlots.map((p, idx) => {
      const estate =
        FARM_ESTATES.find((e) => e.id === p.id) ||
        FARM_ESTATES[p.index] ||
        FARM_ESTATES[idx] ||
        FARM_ESTATES[0];
      const barn = getBarnById(p.barnId);
      const basePlot: FarmPlot = {
        id: estate.id,
        index: estate.index,
        name: resolvePlotName(p.name, estate),
        expansionLevel: Math.max(
          0,
          Math.min(EXPANSION_TIERS.length - 1, Math.trunc(Number(p.expansionLevel) || 0))
        ),
        gridWidth: Math.max(4, Math.min(8, Math.trunc(Number(p.gridWidth) || 4))),
        gridHeight: Math.max(4, Math.min(8, Math.trunc(Number(p.gridHeight) || 4))),
        plantedCrops: Array.isArray(p.plantedCrops) ? p.plantedCrops : [],
      };
      if (barn) {
        basePlot.barnId = barn.id;
        basePlot.raisedAnimals = Array.isArray(p.raisedAnimals)
          ? p.raisedAnimals.slice(0, barn.capacity)
          : [];
      }
      if (p.soilFatigue && typeof p.soilFatigue === 'object' && Object.keys(p.soilFatigue).length > 0) {
        basePlot.soilFatigue = p.soilFatigue;
      }
      return basePlot;
    });
  } else {
    plots = [
      {
        id: FARM_ESTATES[0].id,
        index: 0,
        name: resolvePlotName(farm.farmName, FARM_ESTATES[0]),
        expansionLevel: Math.max(
          0,
          Math.min(EXPANSION_TIERS.length - 1, Math.trunc(Number(farm.expansionLevel) || 0))
        ),
        gridWidth: Math.max(4, Math.min(8, Math.trunc(Number(farm.gridWidth) || 4))),
        gridHeight: Math.max(4, Math.min(8, Math.trunc(Number(farm.gridHeight) || 4))),
        plantedCrops: Array.isArray(farm.plantedCrops) ? farm.plantedCrops : [],
      },
    ];
  }

  const safeActiveIdx = Math.max(
    0,
    Math.min(plots.length - 1, Math.trunc(Number(farm.activeFarmIndex) || 0))
  );
  const active = plots[safeActiveIdx];

  return {
    ...farm,
    activeFarmIndex: safeActiveIdx,
    farmPlots: plots,
    farmName: active.name,
    expansionLevel: active.expansionLevel,
    gridWidth: active.gridWidth,
    gridHeight: active.gridHeight,
    plantedCrops: active.plantedCrops,
    mastery: normalizeMastery(farm.mastery),
  };
}

/**
 * Mirrors top-level active plot edits (farmName, expansionLevel, gridWidth, gridHeight, plantedCrops)
 * back into farmPlots[activeFarmIndex] so every gameplay action works seamlessly on the active farm.
 */
export function syncActivePlotToFarm(farm: PlayerFarm): PlayerFarm {
  const base = normalizeFarmPlots(farm);
  const activeIdx = base.activeFarmIndex;
  const currentPlot = base.farmPlots[activeIdx];
  const currentEstate =
    FARM_ESTATES.find((e) => e.id === currentPlot.id) ||
    FARM_ESTATES[currentPlot.index] ||
    FARM_ESTATES[0];
  const updatedPlot: FarmPlot = {
    ...currentPlot,
    name: resolvePlotName(farm.farmName || currentPlot.name, currentEstate),
    expansionLevel: Math.max(
      0,
      Math.min(EXPANSION_TIERS.length - 1, Math.trunc(Number(farm.expansionLevel) || 0))
    ),
    gridWidth: Math.max(4, Math.min(8, Math.trunc(Number(farm.gridWidth) || 4))),
    gridHeight: Math.max(4, Math.min(8, Math.trunc(Number(farm.gridHeight) || 4))),
    plantedCrops: Array.isArray(farm.plantedCrops) ? farm.plantedCrops : [],
  };
  const nextPlots = base.farmPlots.map((p, idx) => (idx === activeIdx ? updatedPlot : p));
  return {
    ...farm,
    activeFarmIndex: activeIdx,
    farmPlots: nextPlots,
    farmName: updatedPlot.name,
    expansionLevel: updatedPlot.expansionLevel,
    gridWidth: updatedPlot.gridWidth,
    gridHeight: updatedPlot.gridHeight,
    plantedCrops: updatedPlot.plantedCrops,
  };
}

export function createDefaultFarm(ownerId: string, displayName?: string | null): PlayerFarm {
  const firstName = displayName?.trim().split(/\s+/)[0];
  const farmName = firstName ? `${firstName}'s Sunmeadow` : FARM_ESTATES[0].name;
  const dateKey = getTodayDateKey();
  const starterPlot = createPlotFromEstate(FARM_ESTATES[0], farmName);
  return {
    ownerId,
    farmName: starterPlot.name,
    money: 120,
    totalEarned: 0,
    totalHarvests: 0,
    expansionLevel: starterPlot.expansionLevel,
    gridWidth: starterPlot.gridWidth,
    gridHeight: starterPlot.gridHeight,
    seedInventory: {
      radish: 3,
      carrot: 1,
      greenbean: 1,
    },
    chemicalInventory: {
      rootboost: 1,
    },
    unlockedSeeds: [],
    unlockedChemicals: [],
    plantedCrops: [],
    activeFarmIndex: 0,
    farmPlots: [starterPlot],
    dailyAdventure: createFreshAdventureProgress(dateKey),
    adventureStreak: 0,
    preferences: {
      soundEnabled: true,
      showTimers: true,
    },
    updatedAt: Date.now(),
  };
}

export function isSeedUnlocked(
  farm: Pick<PlayerFarm, 'unlockedSeeds' | 'seedInventory'>,
  seed: Pick<SeedDefinition, 'id' | 'unlockCost'>
): boolean {
  if (!seed.unlockCost || seed.unlockCost <= 0) return true;
  if (Array.isArray(farm.unlockedSeeds) && farm.unlockedSeeds.includes(seed.id)) return true;
  if ((farm.seedInventory?.[seed.id] || 0) > 0) return true;
  return false;
}

export function isChemicalUnlocked(
  farm: Pick<PlayerFarm, 'unlockedChemicals' | 'chemicalInventory'>,
  chem: Pick<ChemicalDefinition, 'id' | 'unlockCost'>
): boolean {
  if (!chem.unlockCost || chem.unlockCost <= 0) return true;
  if (Array.isArray(farm.unlockedChemicals) && farm.unlockedChemicals.includes(chem.id)) return true;
  if ((farm.chemicalInventory?.[chem.id] || 0) > 0) return true;
  return false;
}

export function getEffectiveSeed(
  seed: SeedDefinition,
  settings: GlobalGameSettings
): EffectiveSeed {
  const override = settings.plantOverrides?.[seed.id];
  const baseSeedCost =
    typeof override?.seedCost === 'number' && override.seedCost > 0
      ? override.seedCost
      : seed.seedCost;
  const baseHarvestValue =
    typeof override?.harvestValue === 'number' && override.harvestValue > 0
      ? override.harvestValue
      : seed.harvestValue;
  const baseGrowSeconds =
    typeof override?.growSeconds === 'number' && override.growSeconds >= 3
      ? override.growSeconds
      : seed.growSeconds;

  const seedCost = Math.max(1, Math.round(baseSeedCost * settings.globalSeedPriceMultiplier));
  const harvestValue = Math.max(
    1,
    Math.round(baseHarvestValue * settings.globalHarvestPayoutMultiplier)
  );
  const growSeconds = Math.max(
    3,
    Math.round(baseGrowSeconds / Math.max(0.1, settings.globalGrowthRate))
  );

  return {
    ...seed,
    seedCost,
    harvestValue,
    growSeconds,
    unlockCost: Math.max(0, Math.round(seed.unlockCost || 0)),
    requiredFarms: getSeedRequiredFarms(seed),
    enabled: override?.enabled !== false,
    baseSeedCost,
    baseHarvestValue,
    baseGrowSeconds,
  };
}

export function getEffectiveSeeds(settings: GlobalGameSettings): EffectiveSeed[] {
  return SEED_CATALOG.map((seed) => getEffectiveSeed(seed, settings));
}

export function getEffectiveSeedById(
  seedId: string,
  settings: GlobalGameSettings
): EffectiveSeed | undefined {
  const found = SEED_CATALOG.find((s) => s.id === seedId);
  return found ? getEffectiveSeed(found, settings) : undefined;
}

export function getEffectiveChemical(
  chem: ChemicalDefinition,
  settings: GlobalGameSettings
): EffectiveChemical {
  const override = settings.chemicalOverrides?.[chem.id];
  const price =
    typeof override?.price === 'number' && override.price > 0
      ? Math.round(override.price)
      : chem.price;
  const speedMultiplier =
    typeof override?.speedMultiplier === 'number' && override.speedMultiplier >= 1.1
      ? Number(override.speedMultiplier.toFixed(2))
      : chem.speedMultiplier;

  return {
    ...chem,
    price,
    speedMultiplier,
    unlockCost: Math.max(0, Math.round(chem.unlockCost || 0)),
    basePrice: chem.price,
    baseSpeedMultiplier: chem.speedMultiplier,
  };
}

export function getEffectiveChemicals(settings: GlobalGameSettings): EffectiveChemical[] {
  return CHEMICAL_CATALOG.map((c) => getEffectiveChemical(c, settings));
}

export function getEffectiveExpansionCost(
  tier: ExpansionTier,
  settings: GlobalGameSettings
): number {
  return Math.max(0, Math.round(tier.baseCost * settings.landCostMultiplier));
}

export const CROP_WITHER_AFTER_MATURE_MS = 24 * 60 * 60 * 1000; // Crops wither 24h after reaching maturity

export function getCropGrowthState(
  crop: PlantedCrop,
  settings: GlobalGameSettings,
  now: number,
  extraWitherMs = 0
): {
  progress: number;
  isMature: boolean;
  isWithered: boolean;
  remainingMs: number;
  witherRemainingMs: number;
  maturedAt: number;
  stage: 'seed' | 'sprout' | 'growing' | 'mature' | 'withered';
  effectiveTotalMs: number;
} {
  const seed = getEffectiveSeedById(crop.seedId, settings);
  const effectiveGrowSeconds = seed ? seed.growSeconds : 60;
  const effectiveTotalMs = Math.max(
    1000,
    (effectiveGrowSeconds * 1000) / Math.max(0.5, crop.speedMultiplier || 1)
  );
  const bankedProgress = Math.max(0, Math.min(1, crop.bonusProgress || 0));
  const remainingToMatureFromPlant = (1 - bankedProgress) * effectiveTotalMs;
  const maturedAt = crop.plantedAt + remainingToMatureFromPlant;
  const elapsedMs = Math.max(0, now - crop.plantedAt);
  const rawProgress = Math.min(1, bankedProgress + elapsedMs / effectiveTotalMs);
  const hasReachedMaturity = rawProgress >= 1 || now >= maturedAt;
  const witherLimitMs = CROP_WITHER_AFTER_MATURE_MS + Math.max(0, extraWitherMs);
  const msPastMaturity = hasReachedMaturity ? Math.max(0, now - maturedAt) : 0;
  const isWithered = hasReachedMaturity && msPastMaturity >= witherLimitMs;
  const isMature = hasReachedMaturity && !isWithered;
  const remainingMs = hasReachedMaturity ? 0 : Math.max(0, Math.ceil(maturedAt - now));
  const witherRemainingMs = isMature
    ? Math.max(0, Math.ceil(maturedAt + witherLimitMs - now))
    : 0;

  let stage: 'seed' | 'sprout' | 'growing' | 'mature' | 'withered' = 'seed';
  if (isWithered) {
    stage = 'withered';
  } else if (isMature) {
    stage = 'mature';
  } else if (rawProgress >= 0.55) {
    stage = 'growing';
  } else if (rawProgress >= 0.2) {
    stage = 'sprout';
  }

  return {
    progress: rawProgress,
    isMature,
    isWithered,
    remainingMs,
    witherRemainingMs,
    maturedAt,
    stage,
    effectiveTotalMs,
  };
}

export function canPlaceCrop(
  gridWidth: number,
  gridHeight: number,
  plantedCrops: PlantedCrop[],
  x: number,
  y: number,
  width: number,
  height: number
): boolean {
  if (x < 0 || y < 0 || x + width > gridWidth || y + height > gridHeight) {
    return false;
  }
  for (const crop of plantedCrops) {
    const overlapX = x < crop.x + crop.width && x + width > crop.x;
    const overlapY = y < crop.y + crop.height && y + height > crop.y;
    if (overlapX && overlapY) {
      return false;
    }
  }
  return true;
}

export interface CropPlacementSlot {
  x: number;
  y: number;
  width: 1 | 2;
  height: 1 | 2;
}

/**
 * Finds the best valid placement containing (tapX, tapY).
 * For 1x2 and 2x2 crops, automatically snaps inward from edges/obstacles
 * (and tries the rotated orientation for 1x2 when allowRotate is true).
 */
export function findSmartCropPlacement(
  gridWidth: number,
  gridHeight: number,
  plantedCrops: PlantedCrop[],
  tapX: number,
  tapY: number,
  width: 1 | 2,
  height: 1 | 2,
  allowRotate = false
): CropPlacementSlot | null {
  if (tapX < 0 || tapY < 0 || tapX >= gridWidth || tapY >= gridHeight) {
    return null;
  }

  const tryOrientation = (w: 1 | 2, h: 1 | 2): CropPlacementSlot | null => {
    const candidates: [number, number][] = [[tapX, tapY]];
    if (w === 2) candidates.push([tapX - 1, tapY]);
    if (h === 2) candidates.push([tapX, tapY - 1]);
    if (w === 2 && h === 2) candidates.push([tapX - 1, tapY - 1]);

    for (const [cx, cy] of candidates) {
      if (canPlaceCrop(gridWidth, gridHeight, plantedCrops, cx, cy, w, h)) {
        return { x: cx, y: cy, width: w, height: h };
      }
    }
    return null;
  };

  const primary = tryOrientation(width, height);
  if (primary) return primary;

  if (allowRotate && width !== height) {
    return tryOrientation(height, width);
  }
  return null;
}

/**
 * Computes up to maxCount non-overlapping open slots across the grid for one-tap Plant All.
 */
export function computeAutoPlantPlacements(
  gridWidth: number,
  gridHeight: number,
  plantedCrops: PlantedCrop[],
  width: 1 | 2,
  height: 1 | 2,
  maxCount: number,
  allowRotate = false
): CropPlacementSlot[] {
  const limit = Math.max(0, Math.min(maxCount, 64 - plantedCrops.length));
  if (limit === 0) return [];

  const placements: CropPlacementSlot[] = [];
  const occupied: PlantedCrop[] = [...plantedCrops];

  const fillOrientation = (w: 1 | 2, h: 1 | 2) => {
    for (let y = 0; y <= gridHeight - h && placements.length < limit; y++) {
      for (let x = 0; x <= gridWidth - w && placements.length < limit; x++) {
        if (canPlaceCrop(gridWidth, gridHeight, occupied, x, y, w, h)) {
          const slot: CropPlacementSlot = { x, y, width: w, height: h };
          placements.push(slot);
          occupied.push({
            id: `tmp_${placements.length}`,
            seedId: 'tmp',
            x,
            y,
            width: w,
            height: h,
            plantedAt: 0,
            speedMultiplier: 1,
            bonusProgress: 0,
            chemicalsApplied: [],
          });
        }
      }
    }
  };

  fillOrientation(width, height);
  if (allowRotate && width !== height && placements.length < limit) {
    fillOrientation(height, width);
  }

  return placements;
}

export function applyAdventureAction(
  currentProgress: DailyAdventureProgress,
  action: GameActionEvent
): {
  nextProgress: DailyAdventureProgress;
  stepCompletedTitle: string | null;
  allStepsCompletedNow: boolean;
} {
  const todayKey = getTodayDateKey();
  const base = ensureTodayAdventure(currentProgress, todayKey);
  const adventure = getDailyAdventureForDate(todayKey);

  if (base.rewardClaimed) {
    return { nextProgress: base, stepCompletedTitle: null, allStepsCompletedNow: false };
  }

  // STRICT IN-ORDER CHECK: only the first incomplete step can advance
  const activeIdx = base.completedSteps.findIndex((done) => !done);
  if (activeIdx === -1) {
    return { nextProgress: base, stepCompletedTitle: null, allStepsCompletedNow: false };
  }

  const step = adventure.steps[activeIdx];
  let increment = 0;

  switch (step.actionType) {
    case 'buy_seed':
      if (action.type === 'buy_seed') increment = action.quantity;
      break;
    case 'buy_seed_size':
      if (action.type === 'buy_seed' && action.footprint === step.requiredFootprint) {
        increment = action.quantity;
      }
      break;
    case 'buy_chemical':
      if (action.type === 'buy_chemical') increment = action.quantity;
      break;
    case 'plant_any':
      if (action.type === 'plant') increment = 1;
      break;
    case 'plant_size':
      if (action.type === 'plant' && action.footprint === step.requiredFootprint) {
        increment = 1;
      }
      break;
    case 'apply_chemical':
      if (action.type === 'apply_chemical' && action.cropsAffected > 0) increment = 1;
      break;
    case 'harvest_mature':
      if (action.type === 'harvest') increment = 1;
      break;
    case 'earn_coins':
      if (action.type === 'harvest') increment = action.earned;
      break;
  }

  if (increment <= 0) {
    return { nextProgress: base, stepCompletedTitle: null, allStepsCompletedNow: false };
  }

  const nextCounts = [...base.stepCounts];
  const nextCompleted = [...base.completedSteps];
  nextCounts[activeIdx] = Math.min(step.target, (nextCounts[activeIdx] || 0) + increment);

  let stepCompletedTitle: string | null = null;
  if (nextCounts[activeIdx] >= step.target) {
    nextCompleted[activeIdx] = true;
    stepCompletedTitle = step.title;
  }

  const allStepsCompletedNow =
    stepCompletedTitle !== null && nextCompleted.every((done) => done);

  return {
    nextProgress: {
      ...base,
      stepCounts: nextCounts,
      completedSteps: nextCompleted,
    },
    stepCompletedTitle,
    allStepsCompletedNow,
  };
}

export function formatCurrency(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins < 60) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${secs}s`;
}

export const VALID_SEED_IDS = new Set(SEED_CATALOG.map((s) => s.id));
export const VALID_CHEMICAL_IDS = new Set(CHEMICAL_CATALOG.map((c) => c.id));

function sanitizePlantedCropsList(
  crops: unknown,
  gridWidth: number,
  gridHeight: number
): PlantedCrop[] {
  return (Array.isArray(crops) ? crops : [])
    .filter((c) => c && typeof c === 'object' && VALID_SEED_IDS.has((c as PlantedCrop).seedId))
    .slice(0, 64)
    .map((raw) => {
      const c = raw as PlantedCrop;
      const width: 1 | 2 = c.width === 2 ? 2 : 1;
      const height: 1 | 2 = c.height === 2 ? 2 : 1;
      const x = Math.max(0, Math.min(gridWidth - width, Math.trunc(Number(c.x) || 0)));
      const y = Math.max(0, Math.min(gridHeight - height, Math.trunc(Number(c.y) || 0)));
      return {
        id: String(c.id || `crop_${Date.now()}`).slice(0, 64),
        seedId: c.seedId,
        x,
        y,
        width,
        height,
        plantedAt: Math.max(1, Math.trunc(Number(c.plantedAt) || Date.now())),
        speedMultiplier: Math.max(0.5, Math.min(10, Number(c.speedMultiplier) || 1)),
        bonusProgress: Math.max(0, Math.min(1, Number(c.bonusProgress) || 0)),
        chemicalsApplied: (Array.isArray(c.chemicalsApplied) ? c.chemicalsApplied : [])
          .filter((cid) => VALID_CHEMICAL_IDS.has(cid))
          .slice(0, 7),
      };
    });
}

function sanitizeRaisedAnimalsList(
  animals: unknown,
  barn: BarnDefinition
): RaisedAnimal[] {
  return (Array.isArray(animals) ? animals : [])
    .filter((raw) => {
      if (!raw || typeof raw !== 'object') return false;
      const a = raw as RaisedAnimal;
      const def = ANIMAL_CATALOG.find((item) => item.id === a.animalId);
      return Boolean(def && def.minBarnTier <= barn.tier);
    })
    .slice(0, barn.capacity)
    .map((raw) => {
      const a = raw as RaisedAnimal;
      const speed = Math.max(1, Math.min(10, Number(a.speedMultiplier) || 1));
      const bonus = Math.max(0, Math.min(1, Number(a.bonusProgress) || 0));
      const feedsApplied = (Array.isArray(a.feedsApplied) ? a.feedsApplied : [])
        .filter((fid) => VALID_FEED_IDS.has(fid))
        .slice(0, 6);
      const out: RaisedAnimal = {
        id: String(a.id || `animal_${Date.now()}`).slice(0, 64),
        animalId: a.animalId,
        boughtAt: Math.max(1, Math.trunc(Number(a.boughtAt) || Date.now())),
      };
      if (speed > 1 || bonus > 0 || feedsApplied.length > 0) {
        out.speedMultiplier = speed;
        out.bonusProgress = bonus;
        out.feedsApplied = feedsApplied;
      }
      return out;
    });
}

function sanitizeSoilFatigue(
  raw: unknown,
  gridWidth: number,
  gridHeight: number,
  now: number
): Record<string, number> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const maxRecoverAt = now + SOIL_FULL_RECOVERY_MS + 60_000;
  const out: Record<string, number> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= 64) break;
    const match = /^([0-7]),([0-7])$/.exec(k);
    if (!match) continue;
    const tx = Number(match[1]);
    const ty = Number(match[2]);
    if (tx >= gridWidth || ty >= gridHeight) continue;
    const ts = Math.trunc(Number(v) || 0);
    if (ts > now) {
      out[k] = Math.min(maxRecoverAt, ts);
      count++;
    }
  }
  return count > 0 ? out : undefined;
}

export function sanitizeFarmForFirestore(farm: PlayerFarm, ownerId: string): PlayerFarm {
  const synced = syncActivePlotToFarm(farm);
  const now = Date.now();

  const safeSeedInventory: Record<string, number> = {};
  for (const [key, val] of Object.entries(synced.seedInventory || {})) {
    if (VALID_SEED_IDS.has(key)) {
      const n = Math.max(0, Math.min(100000, Math.trunc(Number(val) || 0)));
      safeSeedInventory[key] = n;
    }
  }

  const safeChemInventory: Record<string, number> = {};
  for (const [key, val] of Object.entries(synced.chemicalInventory || {})) {
    if (VALID_CHEMICAL_IDS.has(key)) {
      const n = Math.max(0, Math.min(100000, Math.trunc(Number(val) || 0)));
      safeChemInventory[key] = n;
    }
  }

  const safeFeedInventory: Record<string, number> = {};
  let feedInvCount = 0;
  for (const [key, val] of Object.entries(synced.feedInventory || {})) {
    if (VALID_FEED_IDS.has(key)) {
      const n = Math.max(0, Math.min(100000, Math.trunc(Number(val) || 0)));
      if (n > 0) {
        safeFeedInventory[key] = n;
        feedInvCount++;
      }
    }
  }

  const safeUnlockedSeeds = Array.from(
    new Set(
      (Array.isArray(synced.unlockedSeeds) ? synced.unlockedSeeds : []).filter((id) =>
        VALID_SEED_IDS.has(id)
      )
    )
  ).slice(0, VALID_SEED_IDS.size);

  const safeUnlockedChemicals = Array.from(
    new Set(
      (Array.isArray(synced.unlockedChemicals) ? synced.unlockedChemicals : []).filter((id) =>
        VALID_CHEMICAL_IDS.has(id)
      )
    )
  ).slice(0, VALID_CHEMICAL_IDS.size);

  const safeUnlockedFeeds = Array.from(
    new Set(
      (Array.isArray(synced.unlockedFeeds) ? synced.unlockedFeeds : []).filter((id) =>
        VALID_FEED_IDS.has(id)
      )
    )
  ).slice(0, VALID_FEED_IDS.size);

  const seenPlotIds = new Set<string>();
  const rawUniquePlots: FarmPlot[] = [];
  for (const plot of synced.farmPlots.slice(0, FARM_ESTATES.length)) {
    const estate =
      FARM_ESTATES.find((e) => e.id === plot.id) ||
      FARM_ESTATES[plot.index] ||
      FARM_ESTATES[0];
    if (seenPlotIds.has(estate.id)) continue;
    seenPlotIds.add(estate.id);
    rawUniquePlots.push(plot);
  }

  const canHaveBarns = rawUniquePlots.length >= BARN_UNLOCK_FARM_COUNT;
  const safeFarmPlots: FarmPlot[] = [];
  for (const plot of rawUniquePlots) {
    const estate =
      FARM_ESTATES.find((e) => e.id === plot.id) ||
      FARM_ESTATES[plot.index] ||
      FARM_ESTATES[0];
    const pGridWidth = Math.max(4, Math.min(8, Math.trunc(Number(plot.gridWidth) || 4)));
    const pGridHeight = Math.max(4, Math.min(8, Math.trunc(Number(plot.gridHeight) || 4)));
    const pExpansionLevel = Math.max(
      0,
      Math.min(EXPANSION_TIERS.length - 1, Math.trunc(Number(plot.expansionLevel) || 0))
    );
    const safePlot: FarmPlot = {
      id: estate.id,
      index: estate.index,
      name: resolvePlotName(plot.name, estate),
      expansionLevel: pExpansionLevel,
      gridWidth: pGridWidth,
      gridHeight: pGridHeight,
      plantedCrops: sanitizePlantedCropsList(plot.plantedCrops, pGridWidth, pGridHeight),
    };
    const barn = canHaveBarns ? getBarnById(plot.barnId) : undefined;
    if (barn) {
      safePlot.barnId = barn.id;
      safePlot.raisedAnimals = sanitizeRaisedAnimalsList(plot.raisedAnimals, barn);
    }
    const safeSoil = sanitizeSoilFatigue(plot.soilFatigue, pGridWidth, pGridHeight, now);
    if (safeSoil) {
      safePlot.soilFatigue = safeSoil;
    }
    safeFarmPlots.push(safePlot);
  }

  if (safeFarmPlots.length === 0) {
    safeFarmPlots.push(createPlotFromEstate(FARM_ESTATES[0], synced.farmName));
  }

  const activeFarmIndex = Math.max(
    0,
    Math.min(safeFarmPlots.length - 1, Math.trunc(Number(synced.activeFarmIndex) || 0))
  );
  const activePlot = safeFarmPlots[activeFarmIndex];

  const adv = ensureTodayAdventure(synced.dailyAdventure);
  const safeAdventure: DailyAdventureProgress = {
    dateKey: adv.dateKey,
    adventureId: String(adv.adventureId || 'morning-market-rush').slice(0, 60),
    stepCounts: [0, 1, 2, 3].map((i) =>
      Math.max(0, Math.min(100000, Math.trunc(Number(adv.stepCounts?.[i]) || 0)))
    ),
    completedSteps: [0, 1, 2, 3].map((i) => Boolean(adv.completedSteps?.[i])),
    rewardClaimed: Boolean(adv.rewardClaimed),
  };

  const safeMastery = normalizeMastery(synced.mastery);

  const result: PlayerFarm = {
    ownerId: String(ownerId).slice(0, 128),
    farmName: activePlot.name,
    money: Math.max(0, Math.min(1000000000, Math.round(Number(synced.money) || 0))),
    totalEarned: Math.max(0, Math.min(10000000000, Math.round(Number(synced.totalEarned) || 0))),
    totalHarvests: Math.max(0, Math.min(10000000, Math.trunc(Number(synced.totalHarvests) || 0))),
    expansionLevel: activePlot.expansionLevel,
    gridWidth: activePlot.gridWidth,
    gridHeight: activePlot.gridHeight,
    seedInventory: safeSeedInventory,
    chemicalInventory: safeChemInventory,
    unlockedSeeds: safeUnlockedSeeds,
    unlockedChemicals: safeUnlockedChemicals,
    plantedCrops: activePlot.plantedCrops,
    activeFarmIndex,
    farmPlots: safeFarmPlots,
    mastery: safeMastery,
    dailyAdventure: safeAdventure,
    adventureStreak: Math.max(0, Math.min(100000, Math.trunc(Number(synced.adventureStreak) || 0))),
    preferences: {
      soundEnabled: Boolean(synced.preferences?.soundEnabled ?? true),
      showTimers: Boolean(synced.preferences?.showTimers ?? true),
    },
    updatedAt: Math.max(1, Math.trunc(now)),
  };

  if (feedInvCount > 0) {
    result.feedInventory = safeFeedInventory;
  }

  if (safeUnlockedFeeds.length > 0) {
    result.unlockedFeeds = safeUnlockedFeeds;
  }

  const safeClaimedAchievements = Array.from(
    new Set(
      (Array.isArray(synced.claimedAchievements) ? synced.claimedAchievements : []).filter(
        (id): id is string => typeof id === 'string' && /^[a-z0-9_]{1,40}$/.test(id)
      )
    )
  ).slice(0, 80);
  if (safeClaimedAchievements.length > 0) {
    result.claimedAchievements = safeClaimedAchievements;
  }

  if (synced.achievementStats && typeof synced.achievementStats === 'object') {
    const clampStat = (v: unknown) => Math.max(0, Math.min(10000000, Math.trunc(Number(v) || 0)));
    const safeStats = {
      seedsPlanted: clampStat(synced.achievementStats.seedsPlanted),
      seedsBought: clampStat(synced.achievementStats.seedsBought),
      tonicsUsed: clampStat(synced.achievementStats.tonicsUsed),
      feedsUsed: clampStat(synced.achievementStats.feedsUsed),
      compostsUsed: clampStat(synced.achievementStats.compostsUsed),
      surgeSales: clampStat(synced.achievementStats.surgeSales),
    };
    if (
      safeStats.seedsPlanted > 0 ||
      safeStats.seedsBought > 0 ||
      safeStats.tonicsUsed > 0 ||
      safeStats.feedsUsed > 0 ||
      safeStats.compostsUsed > 0 ||
      safeStats.surgeSales > 0
    ) {
      result.achievementStats = safeStats;
    }
  }

  if (synced.townOrders && typeof synced.townOrders === 'object') {
    const rawTo = synced.townOrders;
    const safeOrders = (Array.isArray(rawTo.orders) ? rawTo.orders : [])
      .filter((o) => o && typeof o === 'object' && Array.isArray(o.requirements))
      .slice(0, 3)
      .map((o, idx) => {
        const safeReqs = o.requirements
          .filter(
            (r) =>
              r &&
              typeof r === 'object' &&
              (r.kind === 'crop' || r.kind === 'animal') &&
              typeof r.itemId === 'string' &&
              (r.kind === 'crop' ? VALID_SEED_IDS.has(r.itemId) : VALID_ANIMAL_IDS.has(r.itemId))
          )
          .slice(0, 2)
          .map((r) => {
            const target = Math.max(1, Math.min(50, Math.trunc(Number(r.target) || 1)));
            const current = Math.max(0, Math.min(target, Math.trunc(Number(r.current) || 0)));
            return {
              kind: r.kind,
              itemId: r.itemId,
              target,
              current,
            };
          });

        const safeOrder: PlayerFarm['townOrders'] extends infer T
          ? T extends { orders: (infer O)[] }
            ? O
            : never
          : never = {
          id: String(o.id || `ord_${idx + 1}`).slice(0, 40),
          neighborId: String(o.neighborId || 'baker_betty').slice(0, 30),
          title: String(o.title || 'Village Order').slice(0, 80),
          quote: String(o.quote || 'Fresh valley goods needed!').slice(0, 200),
          requirements: safeReqs,
          rewardMoney: Math.max(0, Math.min(50000000, Math.trunc(Number(o.rewardMoney) || 0))),
          rewardStars: Math.max(1, Math.min(10, Math.trunc(Number(o.rewardStars) || 1))),
        };

        if (
          (o.rewardItemKind === 'chemical' &&
            typeof o.rewardItemId === 'string' &&
            VALID_CHEMICAL_IDS.has(o.rewardItemId)) ||
          (o.rewardItemKind === 'feed' &&
            typeof o.rewardItemId === 'string' &&
            VALID_FEED_IDS.has(o.rewardItemId))
        ) {
          safeOrder.rewardItemKind = o.rewardItemKind;
          safeOrder.rewardItemId = o.rewardItemId;
          safeOrder.rewardItemQty = Math.max(
            1,
            Math.min(10, Math.trunc(Number(o.rewardItemQty) || 1))
          );
        }

        return safeOrder;
      })
      .filter((o) => o.requirements.length >= 1);

    result.townOrders = {
      stars: Math.max(0, Math.min(100000, Math.trunc(Number(rawTo.stars) || 0))),
      completedCount: Math.max(0, Math.min(100000, Math.trunc(Number(rawTo.completedCount) || 0))),
      nextSeq: Math.max(1, Math.min(1000000, Math.trunc(Number(rawTo.nextSeq) || 1))),
      orders: safeOrders,
    };
  }

  return result;
}

export interface FarmNetWorthBreakdown {
  total: number;
  cash: number;
  land: number;
  barns: number;
  crops: number;
  livestock: number;
  inventory: number;
  unlocks: number;
}

/**
 * Calculates a player's full farm Net Worth across cash on hand, land & soil
 * expansions, barns, growing/ripe crops, livestock, bags/supplies, and paid unlocks.
 */
export function computeFarmNetWorth(
  farm: PlayerFarm,
  settings: GlobalGameSettings,
  now = Date.now(),
  extraWitherMs = 0
): FarmNetWorthBreakdown {
  const synced = syncActivePlotToFarm(farm);
  const cash = Math.max(0, Math.round(Number(synced.money) || 0));

  let land = 0;
  let barns = 0;
  let crops = 0;
  let livestock = 0;

  for (const plot of synced.farmPlots || []) {
    const estate =
      FARM_ESTATES[plot.index] || FARM_ESTATES.find((e) => e.id === plot.id);
    if (estate && estate.unlockCost > 0) {
      land += getEffectiveFarmUnlockCost(estate, settings);
    }

    const expLvl = Math.max(
      0,
      Math.min(EXPANSION_TIERS.length - 1, Math.trunc(Number(plot.expansionLevel) || 0))
    );
    for (let lvl = 1; lvl <= expLvl; lvl++) {
      land += getEffectiveExpansionCost(EXPANSION_TIERS[lvl], settings);
    }

    if (plot.barnId) {
      const barn = getBarnById(plot.barnId);
      if (barn) {
        barns += getEffectiveBarnCost(barn, settings);
      }
    }

    for (const crop of plot.plantedCrops || []) {
      const seed = getEffectiveSeedById(crop.seedId, settings);
      if (!seed) continue;
      const growth = getCropGrowthState(crop, settings, now, extraWitherMs);
      if (growth.isWithered) continue;
      crops += growth.isMature ? seed.harvestValue : seed.seedCost;
    }

    for (const animal of plot.raisedAnimals || []) {
      const def = getEffectiveAnimalById(animal.animalId, settings);
      if (!def) continue;
      const growth = getAnimalGrowthState(animal, settings, now);
      livestock += growth.isMature ? def.sellValue : def.buyCost;
    }
  }

  let inventory = 0;
  for (const [seedId, rawQty] of Object.entries(synced.seedInventory || {})) {
    const qty = Math.max(0, Math.trunc(Number(rawQty) || 0));
    if (qty <= 0) continue;
    const seed = getEffectiveSeedById(seedId, settings);
    if (seed) inventory += qty * seed.seedCost;
  }

  for (const [chemId, rawQty] of Object.entries(synced.chemicalInventory || {})) {
    const qty = Math.max(0, Math.trunc(Number(rawQty) || 0));
    if (qty <= 0) continue;
    const chemDef = CHEMICAL_CATALOG.find((c) => c.id === chemId);
    if (chemDef) {
      const chem = getEffectiveChemical(chemDef, settings);
      inventory += qty * chem.price;
    }
  }

  for (const [feedId, rawQty] of Object.entries(synced.feedInventory || {})) {
    const qty = Math.max(0, Math.trunc(Number(rawQty) || 0));
    if (qty <= 0) continue;
    const feed = getEffectiveFeedById(feedId, settings);
    if (feed) inventory += qty * feed.price;
  }

  let unlocks = 0;
  for (const seedId of new Set(synced.unlockedSeeds || [])) {
    const seed = getEffectiveSeedById(seedId, settings);
    if (seed && seed.unlockCost > 0) unlocks += seed.unlockCost;
  }
  for (const chemId of new Set(synced.unlockedChemicals || [])) {
    const chemDef = CHEMICAL_CATALOG.find((c) => c.id === chemId);
    if (chemDef) {
      const chem = getEffectiveChemical(chemDef, settings);
      if (chem.unlockCost > 0) unlocks += chem.unlockCost;
    }
  }
  for (const feedId of new Set(synced.unlockedFeeds || [])) {
    const feed = getEffectiveFeedById(feedId, settings);
    if (feed && feed.unlockCost > 0) unlocks += feed.unlockCost;
  }

  const total = cash + land + barns + crops + livestock + inventory + unlocks;
  return {
    total,
    cash,
    land,
    barns,
    crops,
    livestock,
    inventory,
    unlocks,
  };
}

/**
 * Daily Tasks cash reward: 1/50 of the player's current Net Worth
 * (scaled by the global dailyRewardMultiplier, minimum $10).
 */
export function computeDailyRewardMoney(
  netWorthTotal: number,
  settings: GlobalGameSettings
): number {
  const mult = Math.max(0.1, Number(settings.dailyRewardMultiplier) || 1);
  return Math.max(10, Math.round((Math.max(0, netWorthTotal) / 50) * mult));
}


