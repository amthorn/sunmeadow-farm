import React, { useMemo, useRef, useState } from 'react';
import {
  Clock,
  FlaskConical,
  Home,
  Leaf,
  Maximize2,
  Paintbrush,
  Plus,
  RotateCw,
  Sparkles,
  Sprout,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  ANIMAL_CATALOG,
  computeAutoPlantPlacements,
  EXPANSION_TIERS,
  FARM_ESTATES,
  findSmartCropPlacement,
  formatCountdown,
  formatCurrency,
  formatDuration,
  getAnimalGrowthState,
  getBarnById,
  getCompostPlotInfo,
  getCropGrowthState,
  getEffectiveChemicals,
  getEffectiveExpansionCost,
  getEffectiveMarketSales,
  getEffectiveSeedById,
  getEffectiveSeeds,
  getFarmTonicCooldownRemainingMs,
  getFootprintSoilQuality,
  getItemMarketInfo,
  getLiveCropHarvestPayout,
  getMarketTrendingItems,
  getTileFertility,
  getUnlockedPlantCount,
  isMarketOversaturationActive,
  MARKET_OVERSATURATION_UNLOCK_THRESHOLD,
  MAX_TONICS_PER_CROP,
  SEED_CATALOG,
} from '../game/catalog';
import { getMimiSpriteUrl, getPlantSpriteUrl } from '../game/pixelSprites';
import {
  FarmTool,
  GlobalGameSettings,
  PlantedCrop,
  PlayerFarm,
  ShopSubTab,
} from '../game/types';
import { BarnYard } from './BarnYard';
import { ChemicalArtwork, MimiArtwork, PlantArtwork } from './PlantArtwork';

interface FloatingCoin {
  id: string;
  x: number;
  y: number;
  amount: number;
}

interface FarmGridProps {
  farm: PlayerFarm;
  settings: GlobalGameSettings;
  now: number;
  activeTool: FarmTool;
  onSelectTool: (tool: FarmTool) => void;
  selectedSeedId: string;
  onSelectSeedId: (seedId: string) => void;
  selectedChemicalId: string;
  onSelectChemicalId: (chemicalId: string) => void;
  selectedFeedId: string;
  onSelectFeedId: (feedId: string) => void;
  rotated: boolean;
  onToggleRotate: () => void;
  onPlant: (x: number, y: number, width: 1 | 2, height: 1 | 2, seedId: string) => void;
  onPlantAll: (seedId: string, width: 1 | 2, height: 1 | 2) => void;
  onHarvest: (cropId: string) => void;
  onHarvestAll: () => void;
  onUproot: (cropId: string) => void;
  onClearWithered: (cropId: string) => void;
  onClearAllWithered: () => void;
  onApplyChemical: (chemicalId: string, cropId?: string) => void;
  onCompostSoil: () => void;
  onApplyFeed: (plotIndex: number, feedId: string, animalInstanceId?: string) => void;
  onSellAnimal: (plotIndex: number, animalInstanceId: string) => void;
  onSellAllMatureAnimals: (plotIndex: number) => void;
  onReleaseAnimal: (plotIndex: number, animalInstanceId: string) => void;
  onSwitchFarm: (plotIndex: number) => void;
  onOpenShop: (subTab?: ShopSubTab) => void;
  onOpenGuide?: () => void;
  floatingCoins: FloatingCoin[];
}

// Crisp 32-bit retro top-down farm grid constants
const TILE_SIZE = 96;
const GRASS_PAD = 38;

export const FarmGrid: React.FC<FarmGridProps> = ({
  farm,
  settings,
  now,
  activeTool,
  onSelectTool,
  selectedSeedId,
  onSelectSeedId,
  selectedChemicalId,
  onSelectChemicalId,
  selectedFeedId,
  onSelectFeedId,
  rotated,
  onToggleRotate,
  onPlant,
  onPlantAll,
  onHarvest,
  onHarvestAll,
  onUproot,
  onClearWithered,
  onClearAllWithered,
  onApplyChemical,
  onCompostSoil,
  onApplyFeed,
  onSellAnimal,
  onSellAllMatureAnimals,
  onReleaseAnimal,
  onSwitchFarm,
  onOpenShop,
  onOpenGuide,
  floatingCoins,
}) => {
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [inspectedCropId, setInspectedCropId] = useState<string | null>(null);
  const [swipePlantMode, setSwipePlantMode] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const isPointerPlantingRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const strokeRemainingSeedsRef = useRef(0);
  const strokeOccupiedRef = useRef<PlantedCrop[]>([]);

  const effectiveSeeds = useMemo(() => getEffectiveSeeds(settings), [settings]);
  const effectiveChemicals = useMemo(() => getEffectiveChemicals(settings), [settings]);

  const plots = farm.farmPlots && farm.farmPlots.length > 0 ? farm.farmPlots : [];
  const activePlot = plots[farm.activeFarmIndex] || plots[0];
  const activeSoilFatigue = activePlot?.soilFatigue;

  const selectedSeed = useMemo(
    () => effectiveSeeds.find((s) => s.id === selectedSeedId) || effectiveSeeds[0],
    [effectiveSeeds, selectedSeedId]
  );

  const selectedChemical = useMemo(
    () =>
      effectiveChemicals.find((c) => c.id === selectedChemicalId) || effectiveChemicals[0],
    [effectiveChemicals, selectedChemicalId]
  );

  const placementDims = useMemo<{ width: 1 | 2; height: 1 | 2 }>(() => {
    if (!selectedSeed) return { width: 1, height: 1 };
    if (selectedSeed.footprint === '1x2') {
      return rotated ? { width: 1, height: 2 } : { width: 2, height: 1 };
    }
    return { width: selectedSeed.width, height: selectedSeed.height };
  }, [selectedSeed, rotated]);

  const ownedSeeds = useMemo(
    () => effectiveSeeds.filter((s) => (farm.seedInventory[s.id] || 0) > 0),
    [effectiveSeeds, farm.seedInventory]
  );

  const ownedChemicals = useMemo(
    () => effectiveChemicals.filter((c) => (farm.chemicalInventory[c.id] || 0) > 0),
    [effectiveChemicals, farm.chemicalInventory]
  );

  const cropStates = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getCropGrowthState>>();
    for (const crop of farm.plantedCrops) {
      map.set(crop.id, getCropGrowthState(crop, settings, now));
    }
    return map;
  }, [farm.plantedCrops, settings, now]);

  const {
    matureCount,
    maturePayout,
    witheredCount,
    growingCount,
    untreatedGrowingCount,
    nextHarvestCrop,
  } = useMemo(() => {
    let count = 0;
    let payout = 0;
    let withered = 0;
    let growing = 0;
    let untreated = 0;
    let soonest: {
      crop: PlantedCrop;
      seedName: string;
      remainingMs: number;
    } | null = null;
    for (const crop of farm.plantedCrops) {
      const st = cropStates.get(crop.id);
      if (st?.isWithered) {
        withered++;
      } else if (st?.isMature) {
        count++;
        payout += getLiveCropHarvestPayout(crop, activeSoilFatigue, farm, settings, now).payout;
      } else {
        growing++;
        if ((crop.chemicalsApplied?.length || 0) < MAX_TONICS_PER_CROP) {
          untreated++;
        }
        if (st && st.remainingMs > 0 && (!soonest || st.remainingMs < soonest.remainingMs)) {
          const seed = getEffectiveSeedById(crop.seedId, settings);
          soonest = {
            crop,
            seedName: seed?.name || crop.seedId,
            remainingMs: st.remainingMs,
          };
        }
      }
    }
    return {
      matureCount: count,
      maturePayout: payout,
      witheredCount: withered,
      growingCount: growing,
      untreatedGrowingCount: untreated,
      nextHarvestCrop: soonest,
    };
  }, [farm.plantedCrops, cropStates, activeSoilFatigue, farm, settings, now]);

  const nextOtherFarmCrop = useMemo(() => {
    if (plots.length <= 1) return null;
    let soonest: {
      plotIndex: number;
      plotName: string;
      seedId: string;
      seedName: string;
      remainingMs: number;
    } | null = null;
    for (let idx = 0; idx < plots.length; idx++) {
      if (idx === farm.activeFarmIndex) continue;
      const plot = plots[idx];
      for (const crop of plot.plantedCrops) {
        const st = getCropGrowthState(crop, settings, now);
        if (!st.isMature && !st.isWithered && st.remainingMs > 0) {
          if (!soonest || st.remainingMs < soonest.remainingMs) {
            const seed = getEffectiveSeedById(crop.seedId, settings);
            soonest = {
              plotIndex: idx,
              plotName: plot.name,
              seedId: crop.seedId,
              seedName: seed?.name || crop.seedId,
              remainingMs: st.remainingMs,
            };
          }
        }
      }
    }
    return soonest;
  }, [plots, farm.activeFarmIndex, settings, now]);

  const farmTonicCooldownMs = getFarmTonicCooldownRemainingMs(farm, now);
  const compostInfo = useMemo(
    () =>
      getCompostPlotInfo(
        {
          gridWidth: farm.gridWidth,
          gridHeight: farm.gridHeight,
          expansionLevel: farm.expansionLevel,
          soilFatigue: activeSoilFatigue,
        },
        now
      ),
    [farm.gridWidth, farm.gridHeight, farm.expansionLevel, activeSoilFatigue, now]
  );

  const marketTrending = useMemo(() => getMarketTrendingItems(now), [now]);
  const oversuppliedItems = useMemo(() => {
    const sales = getEffectiveMarketSales(farm, now);
    const items: { id: string; name: string; pct: number }[] = [];
    for (const [id, sat] of Object.entries(sales)) {
      if (sat <= 0) continue;
      const info = getItemMarketInfo(id, farm, now);
      if (info.trend !== 'oversupplied') continue;
      const seed = SEED_CATALOG.find((s) => s.id === id);
      const animal = ANIMAL_CATALOG.find((a) => a.id === id);
      const name = seed?.name || animal?.name;
      if (name) items.push({ id, name, pct: info.pct });
    }
    return items.sort((a, b) => a.pct - b.pct).slice(0, 3);
  }, [farm, now]);

  // Painter's algorithm sort: back-to-front along isometric depth (x + y)
  const sortedCrops = useMemo(() => {
    return [...farm.plantedCrops].sort((a, b) => {
      const depthA = a.x + a.width + a.y + a.height;
      const depthB = b.x + b.width + b.y + b.height;
      if (depthA !== depthB) return depthA - depthB;
      return a.x - b.x;
    });
  }, [farm.plantedCrops]);

  const inspectedCrop = useMemo(
    () => farm.plantedCrops.find((c) => c.id === inspectedCropId) || null,
    [farm.plantedCrops, inspectedCropId]
  );

  const nextTier = EXPANSION_TIERS[farm.expansionLevel + 1] || null;
  const nextTierCost = nextTier ? getEffectiveExpansionCost(nextTier, settings) : 0;

  const selectedSeedOwned = selectedSeed ? farm.seedInventory[selectedSeed.id] || 0 : 0;
  const selectedChemOwned = selectedChemical
    ? farm.chemicalInventory[selectedChemical.id] || 0
    : 0;

  // Top-down farm board geometry bounds
  const gw = farm.gridWidth;
  const gh = farm.gridHeight;
  const boardW = gw * TILE_SIZE;
  const boardH = gh * TILE_SIZE;
  const minX = -GRASS_PAD;
  const minY = -GRASS_PAD;
  const vbWidth = boardW + GRASS_PAD * 2;
  const vbHeight = boardH + GRASS_PAD * 2;

  const autoPlantCount = useMemo(() => {
    if (activeTool !== 'plant' || !selectedSeed || selectedSeedOwned <= 0) return 0;
    return computeAutoPlantPlacements(
      farm.gridWidth,
      farm.gridHeight,
      farm.plantedCrops,
      placementDims.width,
      placementDims.height,
      selectedSeedOwned,
      selectedSeed.footprint === '1x2'
    ).length;
  }, [
    activeTool,
    selectedSeed,
    selectedSeedOwned,
    farm.gridWidth,
    farm.gridHeight,
    farm.plantedCrops,
    placementDims,
  ]);

  const previewInfo = useMemo(() => {
    if (activeTool !== 'plant' || !hoverCell || !selectedSeed) return null;
    const qty = farm.seedInventory[selectedSeed.id] || 0;
    const snapped = findSmartCropPlacement(
      farm.gridWidth,
      farm.gridHeight,
      farm.plantedCrops,
      hoverCell.x,
      hoverCell.y,
      placementDims.width,
      placementDims.height,
      selectedSeed.footprint === '1x2'
    );
    const slot = snapped || {
      x: hoverCell.x,
      y: hoverCell.y,
      width: placementDims.width,
      height: placementDims.height,
    };
    const cells = new Set<string>();
    for (let dy = 0; dy < slot.height; dy++) {
      for (let dx = 0; dx < slot.width; dx++) {
        const cx = slot.x + dx;
        const cy = slot.y + dy;
        if (cx >= 0 && cy >= 0 && cx < farm.gridWidth && cy < farm.gridHeight) {
          cells.add(`${cx},${cy}`);
        }
      }
    }
    return { cells, slot, valid: Boolean(snapped) && qty > 0 };
  }, [
    activeTool,
    hoverCell,
    selectedSeed,
    farm.seedInventory,
    farm.gridWidth,
    farm.gridHeight,
    farm.plantedCrops,
    placementDims,
  ]);

  const getCellFromClientPoint = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const svgX = minX + ((clientX - rect.left) / rect.width) * vbWidth;
    const svgY = minY + ((clientY - rect.top) / rect.height) * vbHeight;
    const gx = Math.floor(svgX / TILE_SIZE);
    const gy = Math.floor(svgY / TILE_SIZE);
    if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) return null;
    return { x: gx, y: gy };
  };

  const plantAtCellDuringStroke = (x: number, y: number): boolean => {
    if (activeTool !== 'plant' || !selectedSeed) return false;
    if (strokeRemainingSeedsRef.current <= 0) return false;
    const slot = findSmartCropPlacement(
      farm.gridWidth,
      farm.gridHeight,
      strokeOccupiedRef.current,
      x,
      y,
      placementDims.width,
      placementDims.height,
      selectedSeed.footprint === '1x2'
    );
    if (!slot) return false;

    strokeOccupiedRef.current = [
      ...strokeOccupiedRef.current,
      {
        id: `stroke_${slot.x}_${slot.y}`,
        seedId: selectedSeed.id,
        x: slot.x,
        y: slot.y,
        width: slot.width,
        height: slot.height,
        plantedAt: 0,
        speedMultiplier: 1,
        bonusProgress: 0,
        chemicalsApplied: [],
      },
    ];
    strokeRemainingSeedsRef.current -= 1;
    onPlant(slot.x, slot.y, slot.width, slot.height, selectedSeed.id);
    return true;
  };

  const handleBoardPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activeTool !== 'plant' || !selectedSeed) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const canDragPlant = e.pointerType === 'mouse' || swipePlantMode;
    if (!canDragPlant) return;

    const cell = getCellFromClientPoint(e.clientX, e.clientY);
    if (!cell) return;

    const qty = farm.seedInventory[selectedSeed.id] || 0;
    if (qty <= 0) return;

    setInspectedCropId(null);
    isPointerPlantingRef.current = true;
    strokeRemainingSeedsRef.current = qty;
    strokeOccupiedRef.current = [...farm.plantedCrops];
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }

    const planted = plantAtCellDuringStroke(cell.x, cell.y);
    if (planted) {
      suppressNextClickRef.current = true;
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 250);
    }
  };

  const handleBoardPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isPointerPlantingRef.current) return;
    const cell = getCellFromClientPoint(e.clientX, e.clientY);
    if (!cell) return;
    setHoverCell(cell);
    if (plantAtCellDuringStroke(cell.x, cell.y)) {
      suppressNextClickRef.current = true;
    }
  };

  const handleBoardPointerEnd = () => {
    isPointerPlantingRef.current = false;
    strokeOccupiedRef.current = [];
  };

  const handleEmptyTileClick = (x: number, y: number) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    setInspectedCropId(null);
    if (activeTool !== 'plant' || !selectedSeed) return;
    const qty = farm.seedInventory[selectedSeed.id] || 0;
    if (qty <= 0) {
      onOpenShop('seeds');
      return;
    }
    const slot = findSmartCropPlacement(
      farm.gridWidth,
      farm.gridHeight,
      farm.plantedCrops,
      x,
      y,
      placementDims.width,
      placementDims.height,
      selectedSeed.footprint === '1x2'
    );
    if (slot) {
      onPlant(slot.x, slot.y, slot.width, slot.height, selectedSeed.id);
    }
  };

  const handleCropClick = (crop: PlantedCrop) => {
    const state = cropStates.get(crop.id);
    if (state?.isWithered) {
      setInspectedCropId(null);
      onClearWithered(crop.id);
      return;
    }
    if (state?.isMature) {
      setInspectedCropId(null);
      onHarvest(crop.id);
      return;
    }
    if (activeTool === 'chemical' && selectedChemical) {
      const chemQty = farm.chemicalInventory[selectedChemical.id] || 0;
      if (chemQty > 0) {
        onApplyChemical(selectedChemical.id, crop.id);
        return;
      }
    }
    setInspectedCropId((prev) => (prev === crop.id ? null : crop.id));
  };

  // Deterministic meadow wildflowers & pebbles outside the perimeter fence
  const grassDecor = useMemo(() => {
    const items: { x: number; y: number; kind: 'flower' | 'pebble'; color: string }[] = [];
    for (let i = 0; i < gw; i++) {
      const cx = i * TILE_SIZE + TILE_SIZE * 0.5;
      items.push({
        x: cx + (i % 2 === 0 ? -12 : 14),
        y: -GRASS_PAD + 11,
        kind: i % 2 === 0 ? 'flower' : 'pebble',
        color: i % 3 === 0 ? '#ffe066' : '#ff99aa',
      });
      if (Math.abs(cx - boardW / 2) > 42) {
        items.push({
          x: cx + (i % 2 === 0 ? 10 : -10),
          y: boardH + GRASS_PAD - 11,
          kind: i % 2 === 1 ? 'flower' : 'pebble',
          color: i % 3 === 0 ? '#fff6cc' : '#85d6ff',
        });
      }
    }
    for (let j = 0; j < gh; j++) {
      const cy = j * TILE_SIZE + TILE_SIZE * 0.5;
      items.push({
        x: -GRASS_PAD + 11,
        y: cy + (j % 2 === 0 ? -8 : 8),
        kind: j % 2 === 1 ? 'flower' : 'pebble',
        color: j % 3 === 0 ? '#ffe066' : '#fff6cc',
      });
      items.push({
        x: boardW + GRASS_PAD - 11,
        y: cy + (j % 2 === 0 ? 10 : -8),
        kind: j % 2 === 0 ? 'flower' : 'pebble',
        color: j % 3 === 0 ? '#ff99aa' : '#85d6ff',
      });
    }
    return items;
  }, [gw, gh, boardW, boardH]);

  const activeEstate =
    FARM_ESTATES.find((e) => e.id === activePlot?.id) || FARM_ESTATES[0];
  const grassTheme = activeEstate.grassTheme;

  const plotSummaries = useMemo(() => {
    return plots.map((plot) => {
      let ready = 0;
      let withered = 0;
      let growing = 0;
      for (const c of plot.plantedCrops) {
        const st = getCropGrowthState(c, settings, now);
        if (st.isWithered) withered++;
        else if (st.isMature) ready++;
        else growing++;
      }
      const barn = getBarnById(plot.barnId);
      let animalsReady = 0;
      let animalsGrowing = 0;
      if (barn && Array.isArray(plot.raisedAnimals)) {
        for (const a of plot.raisedAnimals) {
          if (getAnimalGrowthState(a, settings, now).isMature) animalsReady++;
          else animalsGrowing++;
        }
      }
      const estate = FARM_ESTATES.find((e) => e.id === plot.id) || FARM_ESTATES[0];
      return { plot, ready, withered, growing, barn, animalsReady, animalsGrowing, estate };
    });
  }, [plots, settings, now]);

  const activeBarn = getBarnById(activePlot?.barnId);
  const activeAnimalCount = activePlot?.raisedAnimals?.length || 0;
  const fatiguedTileCount = compostInfo.tiredTiles + compostInfo.depletedTiles;

  return (
    <section className="farm-workspace" aria-label="Top-Down 32-Bit Farm Workspace">
      {/* Multi-Farm Switcher Strip */}
      <div className="farm-switcher-bar" role="tablist" aria-label="Your Farms">
        {plotSummaries.map(
          ({ plot, ready, withered, growing, barn, animalsReady, animalsGrowing, estate }, idx) => {
            const isActive = idx === farm.activeFarmIndex;
            const totalReady = ready + animalsReady;
            const totalActive = growing + animalsGrowing;
            return (
              <button
                key={plot.id}
                id={`farm-switch-tab-${plot.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`farm-plot-tab ${isActive ? 'active' : ''}`}
                onClick={() => {
                  if (!isActive) {
                    setInspectedCropId(null);
                    setHoverCell(null);
                    onSwitchFarm(idx);
                  }
                }}
              >
                <span className="farm-plot-tab-head">
                  <span
                    className="farm-plot-dot"
                    style={{ backgroundColor: estate.grassTheme.base }}
                    aria-hidden="true"
                  />
                  <span className="farm-plot-tab-name">{plot.name}</span>
                </span>
                <span className="farm-plot-tab-meta">
                  <span className="farm-plot-tab-size">
                    {plot.gridWidth}×{plot.gridHeight}
                  </span>
                  {barn && (
                    <span className="farm-plot-barn-tag" title={barn.name}>
                      <Home size={11} />
                    </span>
                  )}
                  {totalReady > 0 ? (
                    <span className="farm-plot-badge ready">{totalReady} ready</span>
                  ) : withered > 0 ? (
                    <span className="farm-plot-badge withered">{withered} dead</span>
                  ) : totalActive > 0 ? (
                    <span className="farm-plot-badge">{totalActive}</span>
                  ) : null}
                </span>
              </button>
            );
          }
        )}

        {plots.length < FARM_ESTATES.length && (
          <button
            id="btn-buy-more-farms"
            type="button"
            className={`farm-plot-buy-tab ${plots.length % 2 === 0 ? 'buy-tab-full-row' : ''}`}
            onClick={() => onOpenShop('farms')}
          >
            <Plus size={15} />
            <span>
              Buy Farm ({plots.length}/{FARM_ESTATES.length})
            </span>
          </button>
        )}
      </div>

      {/* Live Village Market Supply & Demand Ticker */}
      <div className="market-ticker-bar" aria-label="Village Market Demand">
        <div className="market-ticker-group">
          <span className="market-ticker-label surge">
            <TrendingUp size={13} /> High Demand
          </span>
          {marketTrending.trendingSeeds.map((item) => (
            <span key={item.id} className="market-chip surge">
              {item.name} +{Math.round((item.multiplier - 1) * 100)}%
            </span>
          ))}
          {plots.length >= 3 &&
            marketTrending.trendingAnimals.map((item) => (
              <span key={item.id} className="market-chip surge">
                {item.name} +{Math.round((item.multiplier - 1) * 100)}%
              </span>
            ))}
        </div>

        <div className="market-ticker-right">
          {!isMarketOversaturationActive(farm) ? (
            <span
              className="market-shift-timer"
              title={`Market oversaturation begins once you unlock ${MARKET_OVERSATURATION_UNLOCK_THRESHOLD} plants in the Garden Shop.`}
            >
              No oversupply ({getUnlockedPlantCount(farm)}/{MARKET_OVERSATURATION_UNLOCK_THRESHOLD}{' '}
              plants)
            </span>
          ) : (
            oversuppliedItems.length > 0 && (
              <div className="market-ticker-group">
                <span className="market-ticker-label dip">
                  <TrendingDown size={13} /> Oversupplied
                </span>
                {oversuppliedItems.map((item) => (
                  <span key={item.id} className="market-chip dip">
                    {item.name} {item.pct}%
                  </span>
                ))}
              </div>
            )
          )}
          <span className="market-shift-timer">
            Shifts in {formatDuration(marketTrending.remainingMs)}
          </span>
        </div>
      </div>

      <div className="farm-header-bar">
        <div>
          <h1 className="farm-title">{farm.farmName}</h1>
          <p className="farm-subtitle">
            Farm #{activeEstate.index + 1} · {farm.gridWidth}×{farm.gridHeight} Plot ·{' '}
            {growingCount} growing
            {matureCount > 0 ? ` · ${matureCount} ready to harvest` : ''}
            {witheredCount > 0 ? ` · ${witheredCount} withered` : ''}
            {activeBarn ? ` · ${activeBarn.name} (${activeAnimalCount}/${activeBarn.capacity})` : ''}
            {fatiguedTileCount > 0 ? ` · ${fatiguedTileCount} resting soil` : ''}
          </p>
        </div>

        <div className="farm-header-actions">
          {nextTier && (
            <button
              id="btn-expand-land-chip"
              type="button"
              className={`btn ${farm.money >= nextTierCost ? 'btn-primary' : 'btn-soft'}`}
              onClick={() => onOpenShop('land')}
            >
              <Maximize2 size={15} />
              <span>
                Expand {nextTier.width}×{nextTier.height} ({formatCurrency(nextTierCost)})
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Tool Bar */}
      <div className="farm-toolbar" role="toolbar" aria-label="Farming tools">
        <div className="tool-segmented">
          <button
            id="tool-plant"
            type="button"
            className={`tool-btn ${activeTool === 'plant' ? 'active' : ''}`}
            onClick={() => onSelectTool('plant')}
          >
            <Sprout size={16} />
            <span>Plant</span>
          </button>
          <button
            id="tool-chemical"
            type="button"
            className={`tool-btn ${activeTool === 'chemical' ? 'active' : ''}`}
            onClick={() => onSelectTool('chemical')}
          >
            <FlaskConical size={16} />
            <span>Tonics</span>
          </button>
        </div>

        <div className="toolbar-right-controls">
          {fatiguedTileCount > 0 && (
            <button
              id="btn-compost-soil"
              type="button"
              className={`btn btn-sm ${
                farm.money >= compostInfo.totalCost ? 'btn-secondary' : 'btn-soft'
              }`}
              disabled={farm.money < compostInfo.totalCost}
              onClick={onCompostSoil}
              title="Restore all tired and depleted soil squares on this farm to 100% Rich Soil"
            >
              <Leaf size={15} />
              <span>
                Compost Soil ({fatiguedTileCount}) · {formatCurrency(compostInfo.totalCost)}
              </span>
            </button>
          )}

          {activeTool === 'plant' && selectedSeed && autoPlantCount > 0 && (
            <button
              id="btn-plant-all"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() =>
                onPlantAll(selectedSeed.id, placementDims.width, placementDims.height)
              }
              title={`Fill all open spots on ${farm.farmName} with ${selectedSeed.name}`}
            >
              <Sprout size={15} />
              <span>
                Plant All ({autoPlantCount})
              </span>
            </button>
          )}

          {activeTool === 'plant' && selectedSeedOwned > 0 && (
            <button
              id="btn-swipe-plant"
              type="button"
              className={`btn btn-soft btn-sm btn-swipe-toggle ${swipePlantMode ? 'active' : ''}`}
              aria-pressed={swipePlantMode}
              onClick={() => setSwipePlantMode((prev) => !prev)}
              title="Toggle Swipe Plant mode to drag across squares on touchscreens without scrolling"
            >
              <Paintbrush size={15} />
              <span>{swipePlantMode ? 'Swipe Plant: ON' : 'Swipe Plant'}</span>
            </button>
          )}

          {activeTool === 'plant' && selectedSeed?.footprint === '1x2' && (
            <button
              id="btn-rotate-seed"
              type="button"
              className="btn btn-soft btn-sm"
              onClick={onToggleRotate}
              title="Rotate 1×2 crop orientation (R)"
            >
              <RotateCw size={15} />
              <span>
                Rotate ({placementDims.width}×{placementDims.height})
              </span>
            </button>
          )}

          {activeTool === 'chemical' && selectedChemical?.appliesToAll && (
            <button
              id="btn-apply-all-mist"
              type="button"
              className="btn btn-primary btn-sm"
              disabled={
                selectedChemOwned <= 0 ||
                untreatedGrowingCount <= 0 ||
                farmTonicCooldownMs > 0
              }
              onClick={() => onApplyChemical(selectedChemical.id)}
            >
              <FlaskConical size={15} />
              <span>
                {farmTonicCooldownMs > 0
                  ? `Cooldown ${formatDuration(farmTonicCooldownMs)}`
                  : `Mist Untreated (${untreatedGrowingCount}) · ×${selectedChemOwned}`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Satchel Picker */}
      {activeTool === 'plant' && (
        <div className="satchel-strip" aria-label="Seed Satchel">
          {ownedSeeds.length === 0 ? (
            <div className="satchel-empty">
              <span>Your seed satchel is empty.</span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenShop('seeds')}
              >
                Buy Seeds in Shop
              </button>
            </div>
          ) : (
            ownedSeeds.map((seed) => {
              const count = farm.seedInventory[seed.id] || 0;
              const isSelected = seed.id === selectedSeed?.id;
              return (
                <button
                  key={seed.id}
                  id={`satchel-seed-${seed.id}`}
                  type="button"
                  className={`satchel-chip ${isSelected ? 'selected' : ''}`}
                  onClick={() => onSelectSeedId(seed.id)}
                >
                  <PlantArtwork seedId={seed.id} stage="mature" size={34} />
                  <div className="satchel-chip-text">
                    <span className="satchel-chip-name">{seed.name}</span>
                    <span className="satchel-chip-meta">
                      {seed.footprint.replace('x', '×')} ·{' '}
                      {formatDuration(seed.growSeconds * 1000)}
                    </span>
                  </div>
                  <span className="satchel-count">×{count}</span>
                </button>
              );
            })
          )}
        </div>
      )}

      {activeTool === 'chemical' && (
        <div className="satchel-strip" aria-label="Growth Chemicals">
          {ownedChemicals.length === 0 ? (
            <div className="satchel-empty">
              <span>No growth tonics in stock.</span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenShop('chemicals')}
              >
                Buy Tonics in Shop
              </button>
            </div>
          ) : (
            ownedChemicals.map((chem) => {
              const count = farm.chemicalInventory[chem.id] || 0;
              const isSelected = chem.id === selectedChemical?.id;
              return (
                <button
                  key={chem.id}
                  id={`satchel-chem-${chem.id}`}
                  type="button"
                  className={`satchel-chip ${isSelected ? 'selected' : ''}`}
                  onClick={() => onSelectChemicalId(chem.id)}
                >
                  <ChemicalArtwork chemicalId={chem.id} size={32} />
                  <div className="satchel-chip-text">
                    <span className="satchel-chip-name">{chem.name}</span>
                    <span className="satchel-chip-meta">
                      {chem.speedMultiplier}× speed
                      {chem.appliesToAll ? ' · All plots' : ''}
                    </span>
                  </div>
                  <span className="satchel-count">×{count}</span>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* Prominent Harvest Now Bar right above the game board */}
      {matureCount > 0 && (
        <div className="harvest-now-bar">
          <button
            id="btn-harvest-all"
            type="button"
            className="btn btn-harvest btn-harvest-hero"
            onClick={onHarvestAll}
          >
            <Sparkles size={22} />
            <span className="harvest-hero-label">
              Harvest Now ({matureCount})
            </span>
            <span className="harvest-hero-payout">
              +{formatCurrency(maturePayout)}
            </span>
          </button>
        </div>
      )}

      {/* Clear Withered / Dead Plants Bar */}
      {witheredCount > 0 && (
        <div className="clear-withered-bar">
          <button
            id="btn-clear-withered"
            type="button"
            className="btn btn-clear-withered-hero"
            onClick={onClearAllWithered}
          >
            <Trash2 size={18} />
            <span>
              Clear Withered ({witheredCount})
            </span>
            <span className="withered-hero-tag">$0 · Free soil</span>
          </button>
        </div>
      )}

      {/* Next Crop Harvest Countdown Timer */}
      {(nextHarvestCrop || nextOtherFarmCrop) && (
        <div
          id="next-harvest-countdown"
          className="next-harvest-timer-bar"
          aria-live="off"
          aria-label="Countdown until next crop is ready to harvest"
        >
          {nextHarvestCrop && (
            <button
              type="button"
              className={`next-harvest-pill ${nextHarvestCrop.remainingMs <= 10_000 ? 'soon' : ''}`}
              onClick={() => setInspectedCropId(nextHarvestCrop.crop.id)}
              title="Tap to inspect the next crop ready to harvest"
            >
              <Clock size={14} className="next-harvest-icon" />
              <PlantArtwork seedId={nextHarvestCrop.crop.seedId} stage="mature" size={20} />
              <span className="next-harvest-label">Next harvest:</span>
              <span className="next-harvest-crop-name">{nextHarvestCrop.seedName}</span>
              <span className="next-harvest-clock">
                {formatCountdown(nextHarvestCrop.remainingMs)}
              </span>
            </button>
          )}

          {nextOtherFarmCrop &&
            (!nextHarvestCrop || nextOtherFarmCrop.remainingMs < nextHarvestCrop.remainingMs) && (
              <button
                type="button"
                className={`next-harvest-pill other-farm ${
                  nextOtherFarmCrop.remainingMs <= 10_000 ? 'soon' : ''
                }`}
                onClick={() => {
                  setInspectedCropId(null);
                  setHoverCell(null);
                  onSwitchFarm(nextOtherFarmCrop.plotIndex);
                }}
                title={`Switch to ${nextOtherFarmCrop.plotName}`}
              >
                <Clock size={14} className="next-harvest-icon" />
                <PlantArtwork seedId={nextOtherFarmCrop.seedId} stage="mature" size={20} />
                <span className="next-harvest-label">
                  {nextHarvestCrop ? `Sooner on ${nextOtherFarmCrop.plotName}:` : `Next on ${nextOtherFarmCrop.plotName}:`}
                </span>
                <span className="next-harvest-crop-name">{nextOtherFarmCrop.seedName}</span>
                <span className="next-harvest-clock">
                  {formatCountdown(nextOtherFarmCrop.remainingMs)}
                </span>
              </button>
            )}
        </div>
      )}

      {/* 32-Bit Retro Top-Down Farm Board */}
      <div
        className={`farm-stage-frame ${
          activeTool === 'plant' && swipePlantMode && selectedSeedOwned > 0 ? 'is-swipe-plant' : ''
        }`}
      >
        <div className="farm-viewport-scroll">
          <svg
            ref={svgRef}
            className="topdown-svg"
            viewBox={`${minX} ${minY} ${vbWidth} ${vbHeight}`}
            style={{
              width: `${Math.round(Math.min(vbWidth * 1.12, 760))}px`,
              maxWidth: '100%',
            }}
            shapeRendering="crispEdges"
            onPointerDown={handleBoardPointerDown}
            onPointerMove={handleBoardPointerMove}
            onPointerUp={handleBoardPointerEnd}
            onPointerCancel={handleBoardPointerEnd}
            onLostPointerCapture={handleBoardPointerEnd}
            onMouseLeave={() => {
              setHoverCell(null);
              handleBoardPointerEnd();
            }}
            role="img"
            aria-label={`${farm.gridWidth} by ${farm.gridHeight} top-down farm plot`}
          >
            <defs>
              {/* Pixelated top-down tilled soil furrow patterns */}
              <pattern
                id="topSoilFurrow"
                width="16"
                height="16"
                patternUnits="userSpaceOnUse"
              >
                <rect width="16" height="16" fill="#7d4e32" />
                <rect x="0" y="3" width="16" height="2" fill="#683d24" />
                <rect x="0" y="11" width="16" height="2" fill="#683d24" />
                <rect x="3" y="6" width="3" height="2" fill="#926040" />
                <rect x="11" y="13" width="2" height="2" fill="#59331d" />
              </pattern>

              <pattern
                id="topSoilFurrowAlt"
                width="16"
                height="16"
                patternUnits="userSpaceOnUse"
              >
                <rect width="16" height="16" fill="#74462c" />
                <rect x="0" y="4" width="16" height="2" fill="#5e361f" />
                <rect x="0" y="12" width="16" height="2" fill="#5e361f" />
                <rect x="8" y="7" width="3" height="2" fill="#895738" />
                <rect x="2" y="1" width="2" height="2" fill="#54301b" />
              </pattern>

              {/* Tired Soil (40-74% fertility — paler dusty earth) */}
              <pattern
                id="topSoilTired"
                width="16"
                height="16"
                patternUnits="userSpaceOnUse"
              >
                <rect width="16" height="16" fill="#9c7552" />
                <rect x="0" y="3" width="16" height="2" fill="#856140" />
                <rect x="0" y="11" width="16" height="2" fill="#856140" />
                <rect x="4" y="6" width="3" height="2" fill="#b38c68" />
                <rect x="11" y="13" width="2" height="2" fill="#755336" />
              </pattern>

              {/* Depleted Soil (<40% fertility — pale dry cracked earth) */}
              <pattern
                id="topSoilDepleted"
                width="16"
                height="16"
                patternUnits="userSpaceOnUse"
              >
                <rect width="16" height="16" fill="#bda07c" />
                <rect x="2" y="3" width="6" height="1" fill="#8c6f4d" />
                <rect x="8" y="4" width="1" height="4" fill="#8c6f4d" />
                <rect x="1" y="11" width="9" height="1" fill="#8c6f4d" />
                <rect x="10" y="12" width="4" height="1" fill="#8c6f4d" />
                <rect x="12" y="2" width="2" height="2" fill="#cfb695" />
              </pattern>

              {/* Pixelated sunlit meadow grass pattern (per-farm theme) */}
              <pattern
                id="topGrassTex"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <rect width="20" height="20" fill={grassTheme.base} />
                <rect x="3" y="4" width="4" height="2" fill={grassTheme.light} />
                <rect x="13" y="12" width="4" height="2" fill={grassTheme.dark} />
                <rect x="14" y="3" width="2" height="2" fill={grassTheme.hi} />
                <rect x="5" y="15" width="2" height="2" fill={grassTheme.dark} />
              </pattern>
            </defs>

            {/* Full Top-Down Meadow Grass Background */}
            <rect
              x={minX}
              y={minY}
              width={vbWidth}
              height={vbHeight}
              rx="6"
              fill="url(#topGrassTex)"
              stroke={grassTheme.border}
              strokeWidth="3"
            />

            {/* Stepping Stone Path Leading Out the Bottom Gate */}
            <g aria-hidden="true">
              <rect
                x={boardW / 2 - 22}
                y={boardH + 10}
                width="44"
                height="12"
                fill="#c7b89c"
                stroke="#4a3d2f"
                strokeWidth="2"
              />
              <rect
                x={boardW / 2 - 18}
                y={boardH + 26}
                width="36"
                height="11"
                fill="#b8a88b"
                stroke="#4a3d2f"
                strokeWidth="2"
              />
            </g>

            {/* Rustic 32-Bit Wooden Perimeter Fence */}
            <g className="topdown-fence" aria-hidden="true">
              {/* Top rail */}
              <rect
                x={-22}
                y={-26}
                width={boardW + 44}
                height="8"
                fill="#a97447"
                stroke="#2a1a10"
                strokeWidth="2"
              />
              <rect x={-20} y={-25} width={boardW + 40} height="2" fill="#d4a36e" />

              {/* Left rail */}
              <rect
                x={-26}
                y={-22}
                width="8"
                height={boardH + 44}
                fill="#966339"
                stroke="#2a1a10"
                strokeWidth="2"
              />
              <rect x={-25} y={-20} width="2" height={boardH + 40} fill="#bd8958" />

              {/* Right rail */}
              <rect
                x={boardW + 18}
                y={-22}
                width="8"
                height={boardH + 44}
                fill="#966339"
                stroke="#2a1a10"
                strokeWidth="2"
              />
              <rect x={boardW + 19} y={-20} width="2" height={boardH + 40} fill="#bd8958" />

              {/* Bottom left & right rails (open gate in center) */}
              <rect
                x={-22}
                y={boardH + 18}
                width={Math.max(16, boardW / 2 - 14)}
                height="8"
                fill="#9e693d"
                stroke="#2a1a10"
                strokeWidth="2"
              />
              <rect
                x={boardW / 2 + 36}
                y={boardH + 18}
                width={Math.max(16, boardW / 2 - 14)}
                height="8"
                fill="#9e693d"
                stroke="#2a1a10"
                strokeWidth="2"
              />

              {/* Fence Posts along Top & Bottom */}
              {Array.from({ length: gw + 1 }).map((_, i) => {
                const px = i * TILE_SIZE;
                const nearGate = Math.abs(px - boardW / 2) < 34;
                return (
                  <g key={`post-tb-${i}`}>
                    <rect
                      x={px - 6}
                      y={-30}
                      width="12"
                      height="14"
                      fill="#7d4f2b"
                      stroke="#2a1a10"
                      strokeWidth="2"
                    />
                    <rect x={px - 4} y={-28} width="8" height="4" fill="#d9ab76" />
                    {!nearGate && (
                      <>
                        <rect
                          x={px - 6}
                          y={boardH + 15}
                          width="12"
                          height="14"
                          fill="#7d4f2b"
                          stroke="#2a1a10"
                          strokeWidth="2"
                        />
                        <rect x={px - 4} y={boardH + 17} width="8" height="4" fill="#cfa06b" />
                      </>
                    )}
                  </g>
                );
              })}

              {/* Gate Posts flanking center opening */}
              <rect
                x={boardW / 2 - 42}
                y={boardH + 14}
                width="12"
                height="16"
                fill="#7d4f2b"
                stroke="#2a1a10"
                strokeWidth="2"
              />
              <rect x={boardW / 2 - 40} y={boardH + 16} width="8" height="4" fill="#e2b782" />
              <rect
                x={boardW / 2 + 30}
                y={boardH + 14}
                width="12"
                height="16"
                fill="#7d4f2b"
                stroke="#2a1a10"
                strokeWidth="2"
              />
              <rect x={boardW / 2 + 32} y={boardH + 16} width="8" height="4" fill="#e2b782" />

              {/* Side Fence Posts */}
              {Array.from({ length: gh - 1 }).map((_, j) => {
                const py = (j + 1) * TILE_SIZE;
                return (
                  <g key={`post-lr-${j}`}>
                    <rect
                      x={-29}
                      y={py - 6}
                      width="14"
                      height="12"
                      fill="#7d4f2b"
                      stroke="#2a1a10"
                      strokeWidth="2"
                    />
                    <rect x={-27} y={py - 4} width="4" height="8" fill="#cfa06b" />
                    <rect
                      x={boardW + 15}
                      y={py - 6}
                      width="14"
                      height="12"
                      fill="#7d4f2b"
                      stroke="#2a1a10"
                      strokeWidth="2"
                    />
                    <rect x={boardW + 17} y={py - 4} width="4" height="8" fill="#cfa06b" />
                  </g>
                );
              })}
            </g>

            {/* Decorative Meadow Wildflowers & Pebbles */}
            {grassDecor.map((d, i) =>
              d.kind === 'flower' ? (
                <g key={`decor-${i}`} pointerEvents="none">
                  <rect x={d.x - 1} y={d.y + 1} width="2" height="4" fill="#3a7528" />
                  <rect x={d.x - 3} y={d.y - 2} width="6" height="4" fill={d.color} />
                  <rect x={d.x - 1} y={d.y - 1} width="2" height="2" fill="#e69b22" />
                </g>
              ) : (
                <g key={`decor-${i}`} pointerEvents="none">
                  <rect x={d.x - 4} y={d.y - 1} width="8" height="5" fill="#706b61" />
                  <rect x={d.x - 3} y={d.y - 1} width="4" height="2" fill="#9c9689" />
                </g>
              )
            )}

            {/* Recessed Tilled Farmland Timber Border */}
            <rect
              x={-8}
              y={-8}
              width={boardW + 16}
              height={boardH + 16}
              rx="4"
              fill="#4a2a17"
              stroke="#2a180d"
              strokeWidth="3"
            />
            <rect
              x={-5}
              y={-5}
              width={boardW + 10}
              height={boardH + 10}
              rx="2"
              fill="none"
              stroke="#8c5a34"
              strokeWidth="2"
            />

            {/* Individual Top-Down Soil Grid Squares */}
            {Array.from({ length: gw * gh }).map((_, idx) => {
              const x = idx % gw;
              const y = Math.floor(idx / gw);
              const key = `${x},${y}`;
              const isPreview = previewInfo?.cells.has(key);
              const fertility = getTileFertility(activeSoilFatigue, x, y, now);
              const fillUrl =
                fertility.state === 'depleted'
                  ? 'url(#topSoilDepleted)'
                  : fertility.state === 'tired'
                  ? 'url(#topSoilTired)'
                  : (x + y) % 2 === 0
                  ? 'url(#topSoilFurrow)'
                  : 'url(#topSoilFurrowAlt)';
              const tx = x * TILE_SIZE;
              const ty = y * TILE_SIZE;

              return (
                <g
                  key={key}
                  className="topdown-soil-tile-group"
                  onMouseEnter={() => setHoverCell({ x, y })}
                  onClick={() => handleEmptyTileClick(x, y)}
                >
                  <rect
                    className="soil-tile-rect"
                    x={tx + 2}
                    y={ty + 2}
                    width={TILE_SIZE - 4}
                    height={TILE_SIZE - 4}
                    rx="3"
                    fill={fillUrl}
                    stroke={
                      isPreview
                        ? previewInfo?.valid
                          ? '#7dff87'
                          : '#ff6b6b'
                        : fertility.state === 'depleted'
                        ? '#8f6b43'
                        : '#4a2c19'
                    }
                    strokeWidth={isPreview ? 3 : 2}
                  />
                  {/* Subtle top-left sunlit soil bevel */}
                  <rect
                    x={tx + 4}
                    y={ty + 4}
                    width={TILE_SIZE - 8}
                    height="2"
                    fill="rgba(255, 226, 185, 0.14)"
                    pointerEvents="none"
                  />
                  {/* Resting soil indicator on tired/depleted tiles */}
                  {fertility.state !== 'rich' && (
                    <g pointerEvents="none" transform={`translate(${tx + TILE_SIZE - 20}, ${ty + TILE_SIZE - 12})`}>
                      <rect
                        x="-16"
                        y="-7"
                        width="32"
                        height="13"
                        rx="2"
                        fill={
                          fertility.state === 'depleted'
                            ? 'rgba(130, 56, 26, 0.88)'
                            : 'rgba(92, 62, 28, 0.82)'
                        }
                      />
                      <text
                        x="0"
                        y="2.5"
                        textAnchor="middle"
                        fill={fertility.state === 'depleted' ? '#ffd4b8' : '#ffe9b8'}
                        fontSize="8.5"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {fertility.pct}%
                      </text>
                    </g>
                  )}
                  {isPreview && (
                    <rect
                      x={tx + 4}
                      y={ty + 4}
                      width={TILE_SIZE - 8}
                      height={TILE_SIZE - 8}
                      rx="2"
                      fill={
                        previewInfo?.valid
                          ? 'rgba(116, 245, 128, 0.36)'
                          : 'rgba(245, 86, 86, 0.44)'
                      }
                      pointerEvents="none"
                    />
                  )}
                </g>
              );
            })}

            {/* Ghost Footprint & Sprite Preview While Placing */}
            {activeTool === 'plant' && hoverCell && previewInfo && selectedSeed && (
              <g pointerEvents="none">
                {(() => {
                  const px = previewInfo.slot.x * TILE_SIZE + 3;
                  const py = previewInfo.slot.y * TILE_SIZE + 3;
                  const pw = previewInfo.slot.width * TILE_SIZE - 6;
                  const ph = previewInfo.slot.height * TILE_SIZE - 6;
                  const ghostSize = Math.min(pw, ph) * 0.78;
                  return (
                    <>
                      <rect
                        x={px}
                        y={py}
                        width={pw}
                        height={ph}
                        rx="4"
                        fill="none"
                        stroke={previewInfo.valid ? '#b8ffbc' : '#ff9494'}
                        strokeWidth="3"
                        strokeDasharray="6 4"
                      />
                      {previewInfo.valid && (
                        <image
                          href={getPlantSpriteUrl(selectedSeed.id, 'mature')}
                          x={px + (pw - ghostSize) / 2}
                          y={py + (ph - ghostSize) / 2}
                          width={ghostSize}
                          height={ghostSize}
                          opacity="0.72"
                          style={{ imageRendering: 'pixelated' }}
                        />
                      )}
                    </>
                  );
                })()}
              </g>
            )}

            {/* Multi-Tile Top-Down Planted Crops */}
            {sortedCrops.map((crop) => {
              const seed = getEffectiveSeedById(crop.seedId, settings);
              const state = cropStates.get(crop.id);
              if (!seed || !state) return null;

              const pct = Math.round(state.progress * 100);
              const isInspected = inspectedCropId === crop.id;
              const spriteUrl = getPlantSpriteUrl(crop.seedId, state.stage);

              const boxX = crop.x * TILE_SIZE + 3;
              const boxY = crop.y * TILE_SIZE + 3;
              const boxW = crop.width * TILE_SIZE - 6;
              const boxH = crop.height * TILE_SIZE - 6;
              const cx = boxX + boxW / 2;
              const cy = boxY + boxH / 2;

              const is2x2 = crop.width === 2 && crop.height === 2;
              const isWide = crop.width === 2 && crop.height === 1;
              const isTall = crop.width === 1 && crop.height === 2;
              const spriteW = is2x2 ? 138 : isWide ? 104 : isTall ? 84 : 70;
              const spriteH = is2x2 ? 138 : isWide ? 80 : isTall ? 108 : 70;
              const spriteY = state.isMature || state.isWithered ? cy - spriteH / 2 + 4 : cy - spriteH / 2 - 4;

              return (
                <g
                  key={crop.id}
                  className={`topdown-crop-entity ${
                    state.isWithered ? 'is-withered' : state.isMature ? 'is-mature' : ''
                  }`}
                  onMouseEnter={() => setHoverCell(null)}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCropClick(crop);
                  }}
                >
                  {/* Unified Raised Top-Down Garden Bed */}
                  <rect
                    x={boxX}
                    y={boxY}
                    width={boxW}
                    height={boxH}
                    rx="5"
                    fill={
                      state.isWithered
                        ? 'rgba(66, 48, 38, 0.64)'
                        : state.isMature
                        ? 'rgba(247, 206, 70, 0.30)'
                        : crop.speedMultiplier > 1
                        ? 'rgba(92, 224, 178, 0.24)'
                        : 'rgba(138, 86, 52, 0.42)'
                    }
                    stroke={
                      isInspected
                        ? '#ffffff'
                        : state.isWithered
                        ? '#b86c58'
                        : state.isMature
                        ? '#ffd447'
                        : crop.speedMultiplier > 1
                        ? '#6ee7b7'
                        : '#b37d4f'
                    }
                    strokeWidth={isInspected ? 3.5 : state.isMature || state.isWithered ? 3 : 2.2}
                  />

                  {/* Crisp 32-Bit Pixel Art Plant Sprite */}
                  <image
                    href={spriteUrl}
                    x={cx - spriteW / 2}
                    y={spriteY}
                    width={spriteW}
                    height={spriteH}
                    className={`topdown-plant-sprite ${state.isMature ? 'mature-bounce' : ''}`}
                    style={{ imageRendering: 'pixelated' }}
                  />

                  {/* Chemical Speed Badge (top-right corner) */}
                  {crop.speedMultiplier > 1 && !state.isMature && !state.isWithered && (
                    <g
                      transform={`translate(${boxX + boxW - 18}, ${boxY + 11})`}
                      pointerEvents="none"
                    >
                      <rect
                        x="-15"
                        y="-8"
                        width="30"
                        height="15"
                        rx="2"
                        fill="#184d3a"
                        stroke="#7ef2c2"
                        strokeWidth="1.5"
                      />
                      <text
                        x="0"
                        y="2.5"
                        textAnchor="middle"
                        fill="#c4ffe4"
                        fontSize="9.5"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {crop.speedMultiplier.toFixed(1)}×
                      </text>
                    </g>
                  )}

                  {/* Withered / Dead Plant Tag (top-center + tap-to-clear bottom hint) */}
                  {state.isWithered && (
                    <>
                      <g transform={`translate(${cx}, ${boxY + 13})`} pointerEvents="none">
                        <rect
                          x="-34"
                          y="-10"
                          width="68"
                          height="19"
                          rx="3"
                          fill="#471d14"
                          stroke="#d9826c"
                          strokeWidth="1.8"
                        />
                        <text
                          x="0"
                          y="3.5"
                          textAnchor="middle"
                          fill="#ffd9cc"
                          fontSize="9.5"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          WITHERED
                        </text>
                      </g>
                      <g transform={`translate(${cx}, ${boxY + boxH - 11})`} pointerEvents="none">
                        <rect
                          x="-32"
                          y="-7"
                          width="64"
                          height="14"
                          rx="2"
                          fill="rgba(42, 18, 12, 0.9)"
                        />
                        <text
                          x="0"
                          y="3"
                          textAnchor="middle"
                          fill="#f7c8b8"
                          fontSize="8.5"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          Tap to clear
                        </text>
                      </g>
                    </>
                  )}

                  {/* Mature Pixel Coin Tag (top-center) + optional Wilt Warning (bottom-center) */}
                  {state.isMature && (() => {
                    const live = getLiveCropHarvestPayout(crop, activeSoilFatigue, farm, settings, now);
                    const tagText = `+${formatCurrency(live.payout)}${
                      live.marketTrend === 'surge' ? '↑' : live.marketTrend === 'oversupplied' ? '↓' : ''
                    }`;
                    const tagW = Math.max(66, tagText.length * 7.6 + 10);
                    const showWiltSoon = state.witherRemainingMs <= 4 * 60 * 60 * 1000;
                    const wiltLabel = `Wilts ${formatDuration(state.witherRemainingMs)}`;
                    const wiltW = Math.max(64, wiltLabel.length * 5.8 + 10);
                    return (
                      <>
                        <g transform={`translate(${cx}, ${boxY + 13})`} pointerEvents="none">
                          <rect
                            x={-tagW / 2}
                            y="-10"
                            width={tagW}
                            height="19"
                            rx="3"
                            fill={live.marketTrend === 'surge' ? '#ffe052' : '#f7be2d'}
                            stroke="#382307"
                            strokeWidth="2"
                          />
                          <text
                            x="0"
                            y="3.5"
                            textAnchor="middle"
                            fill="#2d1b04"
                            fontSize="10.5"
                            fontWeight="700"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {tagText}
                          </text>
                        </g>
                        {showWiltSoon && (
                          <g transform={`translate(${cx}, ${boxY + boxH - 11})`} pointerEvents="none">
                            <rect
                              x={-wiltW / 2}
                              y="-7"
                              width={wiltW}
                              height="14"
                              rx="2"
                              fill="rgba(128, 36, 16, 0.92)"
                              stroke="#ffba9c"
                              strokeWidth="1"
                            />
                            <text
                              x="0"
                              y="3"
                              textAnchor="middle"
                              fill="#fff0e6"
                              fontSize="8.5"
                              fontWeight="700"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {wiltLabel}
                            </text>
                          </g>
                        )}
                      </>
                    );
                  })()}

                  {/* Pixel Progress Bar & Countdown Timer for Growing Crops (bottom-center) */}
                  {!state.isMature && !state.isWithered && (
                    <g
                      transform={`translate(${cx}, ${
                        boxY + boxH - (farm.preferences.showTimers ? 22 : 10)
                      })`}
                      pointerEvents="none"
                    >
                      <rect
                        x="-28"
                        y="-4"
                        width="56"
                        height="7"
                        fill="#24150d"
                        stroke="#e8d6b8"
                        strokeWidth="1.2"
                      />
                      <rect
                        x="-26.5"
                        y="-2.5"
                        width={Math.max(2, (53 * pct) / 100)}
                        height="4"
                        fill={
                          crop.speedMultiplier > 1
                            ? '#5ef2b8'
                            : crop.speedMultiplier < 1
                            ? '#e8a848'
                            : '#94e356'
                        }
                      />
                      {farm.preferences.showTimers && (
                        <>
                          <rect
                            x="-24"
                            y="5"
                            width="48"
                            height="14"
                            rx="2"
                            fill="rgba(34, 21, 13, 0.88)"
                          />
                          <text
                            x="0"
                            y="15"
                            textAnchor="middle"
                            fill="#fff5dc"
                            fontSize="9.5"
                            fontWeight="700"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {formatDuration(state.remainingMs)}
                          </text>
                        </>
                      )}
                    </g>
                  )}
                </g>
              );
            })}

            {/* Petite Farmer Mimi standing warmly by the front gate (tap to open Mimi's Guide) */}
            <g
              className="mimi-meadow-npc"
              transform={`translate(${boardW / 2 - 84}, ${boardH - 6})`}
              role="button"
              tabIndex={0}
              aria-label="Farmer Mimi — open Mimi's Farm Guide"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onOpenGuide?.();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenGuide?.();
                }
              }}
            >
              <title>Mimi — Tap to open Mimi&apos;s Farm Guide</title>
              <image
                href={getMimiSpriteUrl(matureCount > 0 ? 'cheer' : 'farm')}
                x="0"
                y="0"
                width="44"
                height="44"
                className="mimi-meadow-sprite"
                style={{ imageRendering: 'pixelated' }}
              />
              <g className="mimi-meadow-tag" transform="translate(22, 41)" pointerEvents="none">
                <rect
                  x="-17"
                  y="-7"
                  width="34"
                  height="12"
                  rx="3"
                  fill="rgba(42, 26, 16, 0.86)"
                  stroke="#f4d06f"
                  strokeWidth="1.2"
                />
                <text
                  x="0"
                  y="2"
                  textAnchor="middle"
                  fill="#fff7de"
                  fontSize="8"
                  fontWeight="700"
                  fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
                >
                  Mimi
                </text>
              </g>
            </g>

            {/* Floating Coin Bursts */}
            {floatingCoins.map((coin) => {
              const cx = (coin.x + 0.5) * TILE_SIZE;
              const cy = (coin.y + 0.5) * TILE_SIZE;
              return (
                <g
                  key={coin.id}
                  transform={`translate(${cx}, ${cy})`}
                  className="topdown-floating-coin"
                  pointerEvents="none"
                >
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    fill="#ffe56b"
                    stroke="#2e1b06"
                    strokeWidth="4"
                    paintOrder="stroke"
                    fontSize="18"
                    fontWeight="700"
                    fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
                  >
                    +{formatCurrency(coin.amount)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Mimi's Live Farm Coaching Bar */}
      <div className="farm-hint-line mimi-farm-hint">
        <div className="mimi-hint-avatar" aria-hidden="true">
          <MimiArtwork
            variant="portrait"
            mood={matureCount > 0 ? 'cheer' : activeTool === 'chemical' ? 'guide' : 'happy'}
            size={36}
          />
        </div>
        <div className="mimi-hint-copy">
          <span className="mimi-speaker-tag">Mimi</span>
          {activeTool === 'plant' && selectedSeed ? (
            selectedSeedOwned > 0 ? (() => {
              const market = getItemMarketInfo(selectedSeed.id, farm, now);
              const hoverSoil = hoverCell
                ? getFootprintSoilQuality(
                    activeSoilFatigue,
                    hoverCell.x,
                    hoverCell.y,
                    placementDims.width,
                    placementDims.height,
                    now
                  )
                : null;
              const estPayout = Math.max(
                1,
                Math.round(
                  selectedSeed.harvestValue *
                    market.multiplier *
                    (hoverSoil ? hoverSoil.yieldFactor : 1)
                )
              );
              return (
                <span>
                  {swipePlantMode ? (
                    <>
                      <strong>Swipe Plant ON:</strong> Drag across empty soil to plant{' '}
                      <strong>{selectedSeed.name}</strong> ({placementDims.width}×
                      {placementDims.height}) — tap <strong>Swipe Plant</strong> again to scroll.
                    </>
                  ) : (
                    <>
                      Tap or drag soil to plant <strong>{selectedSeed.name}</strong> (
                      {placementDims.width}×{placementDims.height}) · Live payout{' '}
                      <strong>{formatCurrency(estPayout)}</strong> ({market.pct}% market)
                      {autoPlantCount > 1 ? ` · or tap Plant All (${autoPlantCount})` : ''}
                      {hoverSoil && hoverSoil.state !== 'rich'
                        ? ` · ${
                            hoverSoil.state === 'depleted' ? 'Depleted' : 'Tired'
                          } soil (${hoverSoil.avgPct}% — ${hoverSoil.speedFactor}× speed, ${Math.round(
                            hoverSoil.yieldFactor * 100
                          )}% yield)`
                        : ''}
                      .
                    </>
                  )}
                </span>
              );
            })() : (
              <span>
                We&apos;re out of <strong>{selectedSeed.name}</strong> seeds, dear — pop over to
                the Garden Shop to restock!
              </span>
            )
          ) : activeTool === 'chemical' && selectedChemical ? (
            <span>
              {selectedChemical.appliesToAll
                ? `Use "${selectedChemical.name}" to boost untreated crops (${selectedChemical.speedMultiplier}× speed, max 1 tonic per crop, 5m cooldown).`
                : `Tap any untreated growing crop to apply ${selectedChemical.name} (${selectedChemical.speedMultiplier}× speed, max 1 tonic per crop).`}
            </span>
          ) : (
            <span>
              Tap any bouncing golden-tagged mature crop to harvest coins, or tap a growing crop
              to inspect or apply a tonic.
            </span>
          )}
        </div>
        {onOpenGuide && (
          <button
            type="button"
            className="btn btn-soft btn-sm mimi-hint-guide-btn"
            onClick={onOpenGuide}
          >
            Ask Mimi
          </button>
        )}
      </div>

      {/* Immature Crop Inspector */}
      {inspectedCrop && (() => {
        const seed = getEffectiveSeedById(inspectedCrop.seedId, settings);
        const state = cropStates.get(inspectedCrop.id);
        if (!seed || !state) return null;
        const live = getLiveCropHarvestPayout(inspectedCrop, activeSoilFatigue, farm, settings, now);
        const alreadyBoosted = (inspectedCrop.chemicalsApplied?.length || 0) >= MAX_TONICS_PER_CROP;
        return (
          <div className="crop-inspector-card" role="region" aria-label="Crop Inspector">
            <div className="inspector-header">
              <div className="inspector-title-group">
                <PlantArtwork seedId={seed.id} stage={state.stage} size={48} />
                <div>
                  <h3>{seed.name}</h3>
                  <p>
                    Footprint {inspectedCrop.width}×{inspectedCrop.height} ·{' '}
                    {state.isWithered
                      ? 'Withered — died 24h after maturing ($0)'
                      : state.isMature
                      ? `Ready to harvest · Wilts in ${formatDuration(state.witherRemainingMs)}`
                      : `${Math.round(state.progress * 100)}% grown · ${formatDuration(
                          state.remainingMs
                        )} left`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setInspectedCropId(null)}
                aria-label="Close inspector"
              >
                <X size={18} />
              </button>
            </div>

            <div className="inspector-stats">
              <div>
                <span className="label">Live Market Payout</span>
                <strong>
                  {state.isWithered
                    ? '$0 (Withered)'
                    : `${formatCurrency(live.payout)} (${live.marketPct}%)`}
                </strong>
              </div>
              <div>
                <span className="label">Current Speed</span>
                <strong>
                  {(inspectedCrop.speedMultiplier * settings.globalGrowthRate).toFixed(2)}×
                </strong>
              </div>
              <div>
                <span className="label">Soil Health</span>
                <strong>
                  {live.soilState === 'rich'
                    ? 'Rich (100%)'
                    : live.soilState === 'tired'
                    ? 'Tired (90% yield)'
                    : 'Depleted (75% yield)'}
                </strong>
              </div>
            </div>

            <div className="inspector-actions">
              {state.isWithered ? (
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={() => {
                    onClearWithered(inspectedCrop.id);
                    setInspectedCropId(null);
                  }}
                >
                  <Trash2 size={14} />
                  Clear Withered Plant ($0)
                </button>
              ) : state.isMature ? (
                <button
                  type="button"
                  className="btn btn-harvest btn-sm"
                  onClick={() => {
                    onHarvest(inspectedCrop.id);
                    setInspectedCropId(null);
                  }}
                >
                  <Sparkles size={14} />
                  Harvest Now (+{formatCurrency(live.payout)})
                </button>
              ) : (
                <>
                  {alreadyBoosted ? (
                    <span className="owned-pill">Tonic Applied (max 1 per crop)</span>
                  ) : ownedChemicals.length > 0 ? (
                    <div className="inspector-tonics">
                      <span className="label">Apply a Tonic (1 per crop):</span>
                      <div className="inspector-tonic-buttons">
                        {ownedChemicals.map((chem) => {
                          const onCooldown = chem.appliesToAll && farmTonicCooldownMs > 0;
                          return (
                            <button
                              key={chem.id}
                              type="button"
                              className="btn btn-soft btn-sm"
                              disabled={onCooldown}
                              onClick={() => onApplyChemical(chem.id, inspectedCrop.id)}
                            >
                              <FlaskConical size={14} />
                              {chem.name} (×{farm.chemicalInventory[chem.id]})
                              {onCooldown ? ` · ${formatDuration(farmTonicCooldownMs)}` : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => onOpenShop('chemicals')}
                    >
                      <FlaskConical size={14} />
                      Buy Growth Tonics in Shop
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    onClick={() => {
                      onUproot(inspectedCrop.id);
                      setInspectedCropId(null);
                    }}
                  >
                    <Trash2 size={14} />
                    Uproot Early ($0)
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* Barn & Livestock Yard for Active Farm */}
      <BarnYard
        farm={farm}
        settings={settings}
        now={now}
        selectedFeedId={selectedFeedId}
        onSelectFeedId={onSelectFeedId}
        onApplyFeed={onApplyFeed}
        onSellAnimal={onSellAnimal}
        onSellAllMatureAnimals={onSellAllMatureAnimals}
        onReleaseAnimal={onReleaseAnimal}
        onSwitchFarm={onSwitchFarm}
        onOpenShop={onOpenShop}
      />
    </section>
  );
};
