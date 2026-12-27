import {
  ANIMAL_CATALOG,
  CHEMICAL_CATALOG,
  FEED_CATALOG,
  getEffectiveAnimalById,
  getEffectiveSeedById,
  getHighestOwnedBarnTier,
  hasAnyBarn,
  isChemicalUnlocked,
  isFeedUnlocked,
  isSeedUnlocked,
  SEED_CATALOG,
} from './catalog';
import {
  GlobalGameSettings,
  PlayerFarm,
  TownOrder,
  TownOrderRequirement,
  TownOrdersState,
} from './types';

export interface TownNeighborDefinition {
  id: string;
  name: string;
  shopName: string;
  accentColor: string;
  badgeBg: string;
  initials: string;
  prefersAnimals?: boolean;
  titles: string[];
  quotes: string[];
}

export const TOWN_NEIGHBORS: TownNeighborDefinition[] = [
  {
    id: 'baker_betty',
    name: 'Baker Betty',
    shopName: 'Sunmeadow Bakery',
    accentColor: '#9C4D10',
    badgeBg: '#FCE2BE',
    initials: 'BB',
    titles: ['Morning Bake Basket', 'Country Pie Prep', 'Oven-Fresh Order'],
    quotes: [
      'The village ovens are warming up — fresh produce from your beds makes every loaf sing!',
      'Folks have been lining up since sunrise for a taste of homegrown valley baking.',
      'Whenever you have a few fresh harvests to spare, I’ll trade a generous tip for them!',
    ],
  },
  {
    id: 'florist_clara',
    name: 'Florist Clara',
    shopName: 'Meadow Petal Shop',
    accentColor: '#5B3687',
    badgeBg: '#EBDDFC',
    initials: 'FC',
    titles: ['Porch Bouquet Bundle', 'Festival Centerpieces', 'Garden Ribbon Request'],
    quotes: [
      'Nothing brightens the town square like fresh blooms and greenery straight from Mimi’s valley.',
      'I’m tying together welcome baskets for new neighbors — take all the time you need!',
      'Your garden always grows the brightest colors in the whole county.',
    ],
  },
  {
    id: 'chef_marco',
    name: 'Chef Marco',
    shopName: 'Valley Soup Kitchen',
    accentColor: '#9E2A1F',
    badgeBg: '#FAD8D4',
    initials: 'CM',
    titles: ['Simmering Supper Pot', 'Harvest Table Order', 'Chef’s Kitchen Basket'],
    quotes: [
      'A hearty stew starts with honest, sun-ripened ingredients from your fields!',
      'Tonight’s supper special is already the talk of the village — happy to pay extra for quality.',
      'Take your time out in the rows; good cooking is always worth waiting for.',
    ],
  },
  {
    id: 'innkeeper_ruth',
    name: 'Innkeeper Ruth',
    shopName: 'Willow Creek Inn',
    accentColor: '#1E615E',
    badgeBg: '#D1F0EE',
    initials: 'IR',
    titles: ['Sunday Brunch Table', 'Travelers’ Pantry', 'Cozy Porch Tea'],
    quotes: [
      'Our weekend guests always ask where the delicious valley produce comes from!',
      'Whenever your next harvest rolls in, we’d love to stock the inn’s breakfast pantry.',
      'No rush at all — we keep the kettle warm whenever you stop by to deliver.',
    ],
  },
  {
    id: 'grocer_sam',
    name: 'Grocer Sam',
    shopName: 'Corner Country Market',
    accentColor: '#256930',
    badgeBg: '#D7F2DA',
    initials: 'GS',
    titles: ['Fresh Produce Crate', 'Weekend Market Stand', 'Neighborhood Restock'],
    quotes: [
      'My front bins are looking empty — nothing sells faster than fresh harvests from your plots!',
      'Neighbors keep asking for your valley crops, so I’ve set aside a nice bonus purse.',
      'Bring these by whenever they’re ripe and I’ll have your bonus coins ready at the register.',
    ],
  },
  {
    id: 'teacher_nora',
    name: 'Teacher Nora',
    shopName: 'Village Schoolhouse',
    accentColor: '#244E87',
    badgeBg: '#D6E6FA',
    initials: 'TN',
    titles: ['Schoolhouse Lunchbox', 'Garden Lesson Basket', 'Community Picnic'],
    quotes: [
      'The children love learning how real valley crops grow — thank you for sharing your harvest!',
      'We’re putting together a sunny picnic on the green and would love a basket from your farm.',
      'Your farm is everyone’s favorite field trip in Sunmeadow Valley.',
    ],
  },
  {
    id: 'creamery_mae',
    name: 'Creamery Mae',
    shopName: 'Clover Dairy & Fleece',
    accentColor: '#8C6208',
    badgeBg: '#FAEBB9',
    initials: 'CM',
    prefersAnimals: true,
    titles: ['Barn & Creamery Run', 'Country Wool & Dairy', 'Pasture Pride Order'],
    quotes: [
      'Healthy barn animals make the finest goods in the county — I’ll pay a sweet bonus for them!',
      'Your barns are the pride of the valley. Drop by whenever your next group matures!',
      'Nothing beats well-cared-for livestock raised with patience.',
    ],
  },
  {
    id: 'rancher_walter',
    name: 'Rancher Walter',
    shopName: 'County Fairgrounds',
    accentColor: '#7D221B',
    badgeBg: '#F7D2CE',
    initials: 'RW',
    prefersAnimals: true,
    titles: ['Blue-Ribbon Showcase', 'Valley Auction Request', 'Grand Barn Delivery'],
    quotes: [
      'Folks from three towns over come to see livestock raised on Mimi’s estates!',
      'Take your time raising them right — quality barn care always earns a top bonus here.',
      'Whenever you’re ready to sell, I’ll toss in extra coins and village stars on top.',
    ],
  },
];

export const TOWN_NEIGHBORS_BY_ID = new Map(TOWN_NEIGHBORS.map((n) => [n.id, n]));

export interface VillagePerkDefinition {
  id: string;
  requiredStars: number;
  title: string;
  description: string;
}

export const VILLAGE_PERKS: VillagePerkDefinition[] = [
  {
    id: 'friendly_neighbor',
    requiredStars: 3,
    title: 'Friendly Neighbor',
    description: '+5% bonus coins on every crop harvest & animal sale.',
  },
  {
    id: 'gentle_soil',
    requiredStars: 8,
    title: 'Gentle Soil Care',
    description: 'Soil tires 25% slower after each harvest so rows stay rich longer.',
  },
  {
    id: 'extended_freshness',
    requiredStars: 16,
    title: 'Extended Freshness',
    description: '+12 extra hours before ripe crops wither (36 hours instead of 24 hours).',
  },
  {
    id: 'market_favorite',
    requiredStars: 28,
    title: 'Market Favorite',
    description: '+10% extra bonus payout on High Demand market surges.',
  },
  {
    id: 'valley_pillar',
    requiredStars: 45,
    title: 'Pillar of Mimi’s Valley',
    description: '+10% total harvest & animal sale coins + 25% off Compost Soil.',
  },
];

export interface VillagePerkBonuses {
  stars: number;
  payoutMultiplier: number;
  soilFatigueFactor: number;
  extraWitherMs: number;
  extraSurgeBonus: number;
  compostDiscountFactor: number;
}

export function getVillagePerkBonuses(
  farm: Pick<PlayerFarm, 'townOrders'> | undefined
): VillagePerkBonuses {
  const stars = Math.max(0, Math.trunc(Number(farm?.townOrders?.stars) || 0));
  return {
    stars,
    payoutMultiplier: stars >= 45 ? 1.1 : stars >= 3 ? 1.05 : 1,
    soilFatigueFactor: stars >= 8 ? 0.75 : 1,
    extraWitherMs: stars >= 16 ? 12 * 60 * 60 * 1000 : 0,
    extraSurgeBonus: stars >= 28 ? 0.1 : 0,
    compostDiscountFactor: stars >= 45 ? 0.75 : 1,
  };
}

export const MAX_ACTIVE_TOWN_ORDERS = 3;

function hashSeq(seq: number, salt: number): number {
  let h = (seq * 2654435761 + salt * 1597334677) | 0;
  h = ((h ^ (h >>> 16)) * 2246822519) | 0;
  h = (h ^ (h >>> 13)) | 0;
  return Math.abs(h);
}

function pickFrom<T>(arr: T[], seq: number, salt: number): T {
  return arr[hashSeq(seq, salt) % arr.length];
}

function getTargetQuantityForCrop(
  growSeconds: number,
  footprint: '1x1' | '1x2' | '2x2',
  farmCount: number,
  seq: number,
  salt: number
): number {
  const scale = farmCount >= 6 ? 1.4 : farmCount >= 3 ? 1.2 : 1;
  let min = 2;
  let max = 4;
  if (footprint === '1x1') {
    if (growSeconds <= 90) {
      min = 4;
      max = 8;
    } else if (growSeconds <= 900) {
      min = 3;
      max = 6;
    } else {
      min = 2;
      max = 4;
    }
  } else if (footprint === '1x2') {
    if (growSeconds <= 320) {
      min = 2;
      max = 5;
    } else {
      min = 1;
      max = 3;
    }
  } else {
    min = 1;
    max = growSeconds <= 600 ? 3 : 2;
  }
  const span = Math.max(1, max - min + 1);
  const raw = min + (hashSeq(seq, salt) % span);
  return Math.max(1, Math.min(12, Math.round(raw * scale)));
}

function getTargetQuantityForAnimal(minBarnTier: number, seq: number, salt: number): number {
  if (minBarnTier <= 1) return 1 + (hashSeq(seq, salt) % 3); // 1-3
  if (minBarnTier === 2) return 1 + (hashSeq(seq, salt) % 2); // 1-2
  return 1; // Tier 3-4 animals take 12h-48h, so 1 feels respectful & achievable
}

export function generateTownOrder(
  farm: PlayerFarm,
  settings: GlobalGameSettings,
  seq: number,
  excludeNeighborIds: Set<string> = new Set(),
  preferAnimalOrder = false
): TownOrder {
  const farmCount = Math.max(1, farm.farmPlots?.length || 1);
  const canDoAnimals = hasAnyBarn(farm);
  const highestBarnTier = getHighestOwnedBarnTier(farm);

  const unlockedSeeds = SEED_CATALOG.filter((s) => {
    const eff = getEffectiveSeedById(s.id, settings);
    return Boolean(eff?.enabled && isSeedUnlocked(farm, s));
  }).sort((a, b) => a.harvestValue - b.harvestValue);

  const availableAnimals = canDoAnimals
    ? ANIMAL_CATALOG.filter((a) => a.minBarnTier <= highestBarnTier).sort(
        (a, b) => a.sellValue - b.sellValue
      )
    : [];

  // Keep crop requests focused around the player's current comfort zone (top ~10 unlocked seeds + a couple classics)
  const cropPool =
    unlockedSeeds.length > 10
      ? [
          ...unlockedSeeds.slice(0, 3),
          ...unlockedSeeds.slice(Math.max(3, unlockedSeeds.length - 9)),
        ]
      : unlockedSeeds;

  const shouldIncludeAnimal =
    availableAnimals.length > 0 && (preferAnimalOrder || hashSeq(seq, 19) % 3 === 0);

  // Pick a friendly neighbor not currently on the board if possible
  const candidateNeighbors = TOWN_NEIGHBORS.filter((n) => {
    if (excludeNeighborIds.has(n.id)) return false;
    if (!shouldIncludeAnimal && n.prefersAnimals && farmCount < 3) return false;
    return true;
  });
  const animalNeighbors = candidateNeighbors.filter((n) => n.prefersAnimals);
  const chosenNeighbor =
    shouldIncludeAnimal && animalNeighbors.length > 0
      ? pickFrom(animalNeighbors, seq, 7)
      : candidateNeighbors.length > 0
      ? pickFrom(candidateNeighbors, seq, 11)
      : pickFrom(TOWN_NEIGHBORS, seq, 13);

  const requirements: TownOrderRequirement[] = [];
  let baseGrossValue = 0;

  if (shouldIncludeAnimal && availableAnimals.length > 0) {
    // Focus on top 4 houseable animals so barn orders feel worthwhile
    const animalPool =
      availableAnimals.length > 4
        ? availableAnimals.slice(availableAnimals.length - 4)
        : availableAnimals;
    const pickedAnimal = pickFrom(animalPool, seq, 29);
    const effAnimal = getEffectiveAnimalById(pickedAnimal.id, settings);
    const qty = getTargetQuantityForAnimal(pickedAnimal.minBarnTier, seq, 31);
    requirements.push({
      kind: 'animal',
      itemId: pickedAnimal.id,
      target: qty,
      current: 0,
    });
    baseGrossValue += (effAnimal?.sellValue || pickedAnimal.sellValue) * qty;

    // 50% of livestock orders also pair with 1 crop
    if (cropPool.length > 0 && hashSeq(seq, 37) % 2 === 0) {
      const pickedCrop = pickFrom(cropPool, seq, 41);
      const effCrop = getEffectiveSeedById(pickedCrop.id, settings);
      const cropQty = getTargetQuantityForCrop(
        effCrop?.growSeconds || pickedCrop.growSeconds,
        pickedCrop.footprint,
        farmCount,
        seq,
        43
      );
      requirements.push({
        kind: 'crop',
        itemId: pickedCrop.id,
        target: cropQty,
        current: 0,
      });
      baseGrossValue += (effCrop?.harvestValue || pickedCrop.harvestValue) * cropQty;
    }
  } else if (cropPool.length > 0) {
    const firstCrop = pickFrom(cropPool, seq, 53);
    const effFirst = getEffectiveSeedById(firstCrop.id, settings);
    const firstQty = getTargetQuantityForCrop(
      effFirst?.growSeconds || firstCrop.growSeconds,
      firstCrop.footprint,
      farmCount,
      seq,
      59
    );
    requirements.push({
      kind: 'crop',
      itemId: firstCrop.id,
      target: firstQty,
      current: 0,
    });
    baseGrossValue += (effFirst?.harvestValue || firstCrop.harvestValue) * firstQty;

    // 65% of crop orders ask for a second distinct crop for fun variety
    const otherCrops = cropPool.filter((s) => s.id !== firstCrop.id);
    if (otherCrops.length > 0 && hashSeq(seq, 61) % 3 !== 0) {
      const secondCrop = pickFrom(otherCrops, seq, 67);
      const effSecond = getEffectiveSeedById(secondCrop.id, settings);
      const secondQty = getTargetQuantityForCrop(
        effSecond?.growSeconds || secondCrop.growSeconds,
        secondCrop.footprint,
        farmCount,
        seq,
        71
      );
      requirements.push({
        kind: 'crop',
        itemId: secondCrop.id,
        target: secondQty,
        current: 0,
      });
      baseGrossValue += (effSecond?.harvestValue || secondCrop.harvestValue) * secondQty;
    }
  }

  // Reward scales cleanly: ~38%–52% bonus tip on top of normal harvest/sale payouts
  const bonusPct = requirements.length >= 2 ? 0.48 : 0.38;
  const rawReward = Math.max(
    45,
    Math.round(baseGrossValue * bonusPct * settings.dailyRewardMultiplier)
  );
  // Round neatly for readable coin numbers
  const rewardMoney =
    rawReward >= 10000
      ? Math.round(rawReward / 500) * 500
      : rawReward >= 1000
      ? Math.round(rawReward / 50) * 50
      : Math.round(rawReward / 5) * 5;

  const rewardStars =
    shouldIncludeAnimal || requirements.length >= 2 ? (hashSeq(seq, 79) % 2 === 0 ? 2 : 1) : 1;

  // ~50% of orders include a handy unlocked tonic or animal feed bonus
  let rewardItemKind: 'chemical' | 'feed' | undefined;
  let rewardItemId: string | undefined;
  let rewardItemQty: number | undefined;

  if (hashSeq(seq, 83) % 2 === 0) {
    if (shouldIncludeAnimal && canDoAnimals) {
      const unlockedFeeds = FEED_CATALOG.filter((f) => isFeedUnlocked(farm, f));
      if (unlockedFeeds.length > 0) {
        const pickedFeed = pickFrom(unlockedFeeds.slice(0, 3), seq, 89);
        rewardItemKind = 'feed';
        rewardItemId = pickedFeed.id;
        rewardItemQty = 1;
      }
    } else {
      const unlockedChems = CHEMICAL_CATALOG.filter((c) => isChemicalUnlocked(farm, c));
      if (unlockedChems.length > 0) {
        const pickedChem = pickFrom(unlockedChems.slice(0, 4), seq, 97);
        rewardItemKind = 'chemical';
        rewardItemId = pickedChem.id;
        rewardItemQty = 1;
      }
    }
  }

  const order: TownOrder = {
    id: `ord_${seq}`,
    neighborId: chosenNeighbor.id,
    title: pickFrom(chosenNeighbor.titles, seq, 101),
    quote: pickFrom(chosenNeighbor.quotes, seq, 103),
    requirements,
    rewardMoney: Math.max(25, Math.min(50000000, rewardMoney)),
    rewardStars,
  };

  if (rewardItemKind && rewardItemId && rewardItemQty) {
    order.rewardItemKind = rewardItemKind;
    order.rewardItemId = rewardItemId;
    order.rewardItemQty = rewardItemQty;
  }

  return order;
}

export function isOrderReadyToDeliver(order: TownOrder): boolean {
  return (
    Array.isArray(order.requirements) &&
    order.requirements.length > 0 &&
    order.requirements.every((req) => req.current >= req.target)
  );
}

export function ensureTownOrders(
  farm: PlayerFarm,
  settings: GlobalGameSettings
): TownOrdersState {
  const existing = farm.townOrders;
  const stars = Math.max(0, Math.trunc(Number(existing?.stars) || 0));
  const completedCount = Math.max(0, Math.trunc(Number(existing?.completedCount) || 0));
  let nextSeq = Math.max(1, Math.trunc(Number(existing?.nextSeq) || 1));

  const validExisting: TownOrder[] = (Array.isArray(existing?.orders) ? existing!.orders : [])
    .filter(
      (o) =>
        o &&
        typeof o.id === 'string' &&
        Array.isArray(o.requirements) &&
        o.requirements.length >= 1 &&
        o.requirements.length <= 2
    )
    .slice(0, MAX_ACTIVE_TOWN_ORDERS);

  if (validExisting.length >= MAX_ACTIVE_TOWN_ORDERS) {
    return { stars, completedCount, nextSeq, orders: validExisting };
  }

  const orders = [...validExisting];
  const usedNeighbors = new Set(orders.map((o) => o.neighborId));

  while (orders.length < MAX_ACTIVE_TOWN_ORDERS) {
    const preferAnimal = hasAnyBarn(farm) && orders.length === MAX_ACTIVE_TOWN_ORDERS - 1;
    const generated = generateTownOrder(farm, settings, nextSeq, usedNeighbors, preferAnimal);
    usedNeighbors.add(generated.neighborId);
    orders.push(generated);
    nextSeq += 1;
  }

  return { stars, completedCount, nextSeq, orders };
}

export function getReadyTownOrdersCount(
  farm: PlayerFarm,
  settings: GlobalGameSettings
): number {
  const state = ensureTownOrders(farm, settings);
  return state.orders.filter(isOrderReadyToDeliver).length;
}

export interface DeliveryCredit {
  kind: 'crop' | 'animal';
  itemId: string;
  count: number;
}

export function applyTownOrderDeliveries(
  farm: PlayerFarm,
  settings: GlobalGameSettings,
  deliveries: DeliveryCredit[]
): {
  nextTownOrders: TownOrdersState;
  changed: boolean;
  newlyReadyOrders: TownOrder[];
} {
  if (deliveries.length === 0) {
    return {
      nextTownOrders: ensureTownOrders(farm, settings),
      changed: false,
      newlyReadyOrders: [],
    };
  }

  const base = ensureTownOrders(farm, settings);
  const newlyReadyOrders: TownOrder[] = [];
  let changed = false;

  const nextOrders = base.orders.map((order) => {
    const wasReady = isOrderReadyToDeliver(order);
    let orderModified = false;

    const nextReqs = order.requirements.map((req) => {
      let add = 0;
      for (const d of deliveries) {
        if (d.kind === req.kind && d.itemId === req.itemId && d.count > 0) {
          add += d.count;
        }
      }
      if (add <= 0 || req.current >= req.target) return req;
      orderModified = true;
      return {
        ...req,
        current: Math.min(req.target, req.current + add),
      };
    });

    if (!orderModified) return order;
    changed = true;
    const updatedOrder: TownOrder = { ...order, requirements: nextReqs };
    if (!wasReady && isOrderReadyToDeliver(updatedOrder)) {
      newlyReadyOrders.push(updatedOrder);
    }
    return updatedOrder;
  });

  return {
    nextTownOrders: { ...base, orders: nextOrders },
    changed,
    newlyReadyOrders,
  };
}

export function skipTownOrderById(
  farm: PlayerFarm,
  settings: GlobalGameSettings,
  orderId: string
): TownOrdersState | null {
  const base = ensureTownOrders(farm, settings);
  const idx = base.orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return null;

  const excludedNeighbors = new Set(base.orders.map((o) => o.neighborId));
  const replacement = generateTownOrder(
    farm,
    settings,
    base.nextSeq,
    excludedNeighbors,
    hasAnyBarn(farm) && idx === MAX_ACTIVE_TOWN_ORDERS - 1
  );

  const nextOrders = base.orders.map((o, i) => (i === idx ? replacement : o));
  return {
    ...base,
    nextSeq: base.nextSeq + 1,
    orders: nextOrders,
  };
}
