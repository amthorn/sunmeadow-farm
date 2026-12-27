import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  FlaskConical,
  Grid2x2,
  Home,
  Lock,
  MapPin,
  Maximize2,
  PawPrint,
  Sprout,
  TrendingDown,
  TrendingUp,
  Unlock,
  Wheat,
} from 'lucide-react';
import {
  ANIMAL_CATALOG,
  areBarnsUnlocked,
  BARN_CATALOG,
  BARN_UNLOCK_FARM_COUNT,
  canBarnHouseAnimal,
  checkBarnMasteryMilestones,
  checkEstateMilestones,
  checkSeedUnlockMilestones,
  EXPANSION_TIERS,
  FARM_ESTATES,
  formatCurrency,
  formatDuration,
  getBarnById,
  getCropGrowthState,
  getEffectiveAnimals,
  getEffectiveBarnCost,
  getEffectiveChemicals,
  getEffectiveExpansionCost,
  getEffectiveFarmUnlockCost,
  getEffectiveFeeds,
  getEffectiveSeeds,
  getItemMarketInfo,
  getMinBarnForTier,
  getOwnedBarnPlots,
  getSeedsUnlockedByFarmCount,
  hasAnyBarn,
  isChemicalUnlocked,
  isFeedUnlocked,
  isSeedUnlocked,
} from '../game/catalog';
import {
  BarnTier,
  GlobalGameSettings,
  PlayerFarm,
  SeedFootprint,
  ShopSubTab,
} from '../game/types';
import { MimiMood } from '../game/pixelSprites';
import {
  AnimalArtwork,
  BarnArtwork,
  ChemicalArtwork,
  FeedArtwork,
  MimiArtwork,
  PlantArtwork,
} from './PlantArtwork';

interface GardenShopProps {
  farm: PlayerFarm;
  settings: GlobalGameSettings;
  now: number;
  initialSubTab?: ShopSubTab;
  onBuySeed: (seedId: string, quantity: number) => void;
  onUnlockSeed: (seedId: string) => void;
  onBuyChemical: (chemicalId: string, quantity: number) => void;
  onUnlockChemical: (chemicalId: string) => void;
  onBuyFeed: (feedId: string, quantity: number) => void;
  onUnlockFeed: (feedId: string) => void;
  onExpandLand: () => void;
  onBuyFarm: (estateId: string) => void;
  onBuyBarn: (plotIndex: number, barnId: string) => void;
  onBuyAnimal: (plotIndex: number, animalId: string, quantity: number) => void;
  onSwitchFarm: (plotIndex: number, jumpToFarmTab?: boolean) => void;
  onJumpToPlant: (seedId: string) => void;
  onJumpToChemical: (chemicalId: string) => void;
  onJumpToFeed: (feedId: string) => void;
}

export const GardenShop: React.FC<GardenShopProps> = ({
  farm,
  settings,
  now,
  initialSubTab = 'seeds',
  onBuySeed,
  onUnlockSeed,
  onBuyChemical,
  onUnlockChemical,
  onBuyFeed,
  onUnlockFeed,
  onExpandLand,
  onBuyFarm,
  onBuyBarn,
  onBuyAnimal,
  onSwitchFarm,
  onJumpToPlant,
  onJumpToChemical,
  onJumpToFeed,
}) => {
  const [subTab, setSubTab] = useState<ShopSubTab>(initialSubTab);
  const [footprintFilter, setFootprintFilter] = useState<'all' | SeedFootprint>('all');
  const [unlockFilter, setUnlockFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [animalTierFilter, setAnimalTierFilter] = useState<'all' | BarnTier>('all');
  const [barnTargetPlotIdx, setBarnTargetPlotIdx] = useState<number>(farm.activeFarmIndex || 0);
  const [animalTargetPlotIdx, setAnimalTargetPlotIdx] = useState<number>(
    farm.activeFarmIndex || 0
  );

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const plots = farm.farmPlots || [];
  const barnsUnlocked = areBarnsUnlocked(farm);
  const ownedBarnPlots = useMemo(() => getOwnedBarnPlots(farm), [farm]);
  const playerHasBarn = hasAnyBarn(farm);

  // Keep barn target plot valid
  useEffect(() => {
    if (barnTargetPlotIdx < 0 || barnTargetPlotIdx >= plots.length) {
      setBarnTargetPlotIdx(farm.activeFarmIndex || 0);
    }
  }, [barnTargetPlotIdx, plots.length, farm.activeFarmIndex]);

  // Keep animal target plot pointing to an owned barn (preferring active farm if it has one)
  useEffect(() => {
    if (ownedBarnPlots.length === 0) return;
    const stillValid = ownedBarnPlots.some((e) => e.plotIndex === animalTargetPlotIdx);
    if (!stillValid) {
      const activeHasBarn = ownedBarnPlots.find((e) => e.plotIndex === farm.activeFarmIndex);
      setAnimalTargetPlotIdx(activeHasBarn ? activeHasBarn.plotIndex : ownedBarnPlots[0].plotIndex);
    }
  }, [ownedBarnPlots, animalTargetPlotIdx, farm.activeFarmIndex]);

  // When switching into Animals or Barns tab from a specific farm, default to active farm
  useEffect(() => {
    if (subTab === 'barns') {
      setBarnTargetPlotIdx(farm.activeFarmIndex || 0);
    } else if (subTab === 'animals' && ownedBarnPlots.length > 0) {
      const activeHasBarn = ownedBarnPlots.find((e) => e.plotIndex === farm.activeFarmIndex);
      if (activeHasBarn) {
        setAnimalTargetPlotIdx(activeHasBarn.plotIndex);
      }
    }
  }, [subTab, farm.activeFarmIndex, ownedBarnPlots]);

  const seeds = useMemo(
    () => getEffectiveSeeds(settings).filter((s) => s.enabled),
    [settings]
  );
  const filteredSeeds = useMemo(
    () =>
      seeds.filter((s) => {
        if (footprintFilter !== 'all' && s.footprint !== footprintFilter) return false;
        const unlocked = isSeedUnlocked(farm, s);
        if (unlockFilter === 'unlocked' && !unlocked) return false;
        if (unlockFilter === 'locked' && unlocked) return false;
        return true;
      }),
    [seeds, footprintFilter, unlockFilter, farm]
  );

  const unlockedSeedCount = useMemo(
    () => seeds.filter((s) => isSeedUnlocked(farm, s)).length,
    [seeds, farm]
  );

  const chemicals = useMemo(() => getEffectiveChemicals(settings), [settings]);
  const unlockedChemCount = useMemo(
    () => chemicals.filter((c) => isChemicalUnlocked(farm, c)).length,
    [chemicals, farm]
  );

  const feeds = useMemo(() => getEffectiveFeeds(settings), [settings]);
  const unlockedFeedCount = useMemo(
    () => feeds.filter((f) => isFeedUnlocked(farm, f)).length,
    [feeds, farm]
  );

  const effectiveAnimals = useMemo(() => getEffectiveAnimals(settings), [settings]);
  const filteredAnimals = useMemo(
    () =>
      effectiveAnimals.filter((a) =>
        animalTierFilter === 'all' ? true : a.minBarnTier === animalTierFilter
      ),
    [effectiveAnimals, animalTierFilter]
  );

  const ownedPlotsById = useMemo(() => {
    const map = new Map<string, { plotIndex: number; plot: PlayerFarm['farmPlots'][number] }>();
    (farm.farmPlots || []).forEach((plot, idx) => {
      map.set(plot.id, { plotIndex: idx, plot });
    });
    return map;
  }, [farm.farmPlots]);

  const totalOwnedSquares = useMemo(
    () =>
      (farm.farmPlots || []).reduce((sum, p) => sum + p.gridWidth * p.gridHeight, 0) ||
      farm.gridWidth * farm.gridHeight,
    [farm.farmPlots, farm.gridWidth, farm.gridHeight]
  );

  const nextTier = EXPANSION_TIERS[farm.expansionLevel + 1] || null;
  const nextTierCost = nextTier ? getEffectiveExpansionCost(nextTier, settings) : 0;

  return (
    <section className="page-section" aria-label="Garden Shop">
      <div className="section-header">
        <div>
          <h1 className="page-title">Garden Shop</h1>
          <p className="page-subtitle">
            Stock seeds, unlock growth tonics, expand land, buy estates, build barns, and raise &amp;
            feed livestock.
          </p>
        </div>

        <div className="subtab-bar" role="tablist">
          <button
            id="shop-tab-seeds"
            type="button"
            role="tab"
            aria-selected={subTab === 'seeds'}
            className={`subtab-btn ${subTab === 'seeds' ? 'active' : ''}`}
            onClick={() => setSubTab('seeds')}
          >
            <Sprout size={16} />
            Seeds
          </button>
          <button
            id="shop-tab-chemicals"
            type="button"
            role="tab"
            aria-selected={subTab === 'chemicals'}
            className={`subtab-btn ${subTab === 'chemicals' ? 'active' : ''}`}
            onClick={() => setSubTab('chemicals')}
          >
            <FlaskConical size={16} />
            Tonics
          </button>
          <button
            id="shop-tab-land"
            type="button"
            role="tab"
            aria-selected={subTab === 'land'}
            className={`subtab-btn ${subTab === 'land' ? 'active' : ''}`}
            onClick={() => setSubTab('land')}
          >
            <Maximize2 size={16} />
            Expand Land
          </button>
          <button
            id="shop-tab-farms"
            type="button"
            role="tab"
            aria-selected={subTab === 'farms'}
            className={`subtab-btn ${subTab === 'farms' ? 'active' : ''}`}
            onClick={() => setSubTab('farms')}
          >
            <MapPin size={16} />
            Farms ({plots.length || 1}/{FARM_ESTATES.length})
          </button>
          <button
            id="shop-tab-barns"
            type="button"
            role="tab"
            aria-selected={subTab === 'barns'}
            className={`subtab-btn ${subTab === 'barns' ? 'active' : ''} ${
              !barnsUnlocked ? 'is-tab-locked' : ''
            }`}
            onClick={() => setSubTab('barns')}
          >
            {barnsUnlocked ? <Home size={16} /> : <Lock size={14} />}
            Barns{ownedBarnPlots.length > 0 ? ` (${ownedBarnPlots.length})` : ''}
          </button>
          <button
            id="shop-tab-animals"
            type="button"
            role="tab"
            aria-selected={subTab === 'animals'}
            className={`subtab-btn ${subTab === 'animals' ? 'active' : ''} ${
              !playerHasBarn ? 'is-tab-locked' : ''
            }`}
            onClick={() => setSubTab('animals')}
          >
            {playerHasBarn ? <PawPrint size={16} /> : <Lock size={14} />}
            Animals
          </button>
          <button
            id="shop-tab-feed"
            type="button"
            role="tab"
            aria-selected={subTab === 'feed'}
            className={`subtab-btn ${subTab === 'feed' ? 'active' : ''} ${
              !playerHasBarn ? 'is-tab-locked' : ''
            }`}
            onClick={() => setSubTab('feed')}
          >
            {playerHasBarn ? <Wheat size={16} /> : <Lock size={14} />}
            Feed
          </button>
        </div>
      </div>

      {(() => {
        const shopTips: Record<ShopSubTab, { mood: MimiMood; text: string }> = {
          seeds: {
            mood: 'happy',
            text: 'Larger 1×2 and 2×2 seeds bring in a much bigger net yield per square, dear — and every new estate we open unlocks fresh specialty seeds!',
          },
          chemicals: {
            mood: 'guide',
            text: 'My herbal tonics help slow crops sprout in a hurry! Each crop takes 1 tonic, and farm-wide mists need a short breather between uses.',
          },
          land: {
            mood: 'wave',
            text: 'Let’s push those fence posts outward whenever our coin jar allows — more rows mean bigger harvests for the whole valley!',
          },
          farms: {
            mood: 'cheer',
            text: `All ${FARM_ESTATES.length} family estates have been waiting for a helping hand! Every farm you add opens new crops, and barns unlock at ${BARN_UNLOCK_FARM_COUNT} farms.`,
          },
          barns: {
            mood: barnsUnlocked ? 'cheer' : 'wave',
            text: barnsUnlocked
              ? 'Oh, how I’ve missed hearing critters in the yard! Pick a farm and raise a cozy barn — you can upgrade it to bigger tiers anytime.'
              : `Once we’re caring for ${BARN_UNLOCK_FARM_COUNT} farms together, I’ll dust off the barn blueprints so we can bring animals home!`,
          },
          animals: {
            mood: playerHasBarn ? 'happy' : 'guide',
            text: playerHasBarn
              ? 'Each little critter grows steadily in its stall — keep an eye on the market ticker to sell mature livestock at peak prices!'
              : 'Build our first barn in the Barns tab, dear, and we’ll bring home some lively chicks and piglets right away.',
          },
          feed: {
            mood: 'happy',
            text: 'A warm scoop of grain or a full barn trough keeps every animal growing briskly! Single sacks boost one critter, and troughs feed the whole barn.',
          },
        };
        const tip = shopTips[subTab];
        return (
          <div className="mimi-shop-banner">
            <div className="mimi-avatar-frame" aria-hidden="true">
              <MimiArtwork variant="portrait" mood={tip.mood} size={40} />
            </div>
            <div className="mimi-speech-text">
              <span className="mimi-speaker-tag">Mimi at the Counter</span>
              <p>&ldquo;{tip.text}&rdquo;</p>
            </div>
          </div>
        );
      })()}

      {subTab === 'seeds' && (
        <>
          <div className="filter-row">
            <span className="filter-label">
              <Grid2x2 size={15} /> Size:
            </span>
            {(['all', '1x1', '1x2', '2x2'] as const).map((fp) => (
              <button
                key={fp}
                type="button"
                className={`filter-pill ${footprintFilter === fp ? 'active' : ''}`}
                onClick={() => setFootprintFilter(fp)}
              >
                {fp === 'all' ? 'All Sizes' : fp.replace('x', '×')}
              </button>
            ))}

            <span className="filter-label" style={{ marginLeft: 6 }}>
              <Lock size={14} /> Show:
            </span>
            {(['all', 'unlocked', 'locked'] as const).map((status) => (
              <button
                key={status}
                type="button"
                className={`filter-pill ${unlockFilter === status ? 'active' : ''}`}
                onClick={() => setUnlockFilter(status)}
              >
                {status === 'all' ? 'All' : status === 'unlocked' ? 'Unlocked' : 'Locked'}
              </button>
            ))}

            <span className="unlock-progress-pill">
              Unlocked: {unlockedSeedCount}/{seeds.length}
            </span>
          </div>

          <div className="catalog-grid">
            {filteredSeeds.map((seed) => {
              const unlocked = isSeedUnlocked(farm, seed);
              const owned = farm.seedInventory[seed.id] || 0;
              const market = getItemMarketInfo(seed.id, farm, now);
              const liveSell = Math.max(1, Math.round(seed.harvestValue * market.multiplier));
              const profit = liveSell - seed.seedCost;
              const tileCount = seed.width * seed.height;
              const profitPerTile = Math.round(profit / tileCount);
              const canBuy1 = farm.money >= seed.seedCost;
              const canBuy5 = farm.money >= seed.seedCost * 5;
              const masteryCheck = checkSeedUnlockMilestones(farm, seed);
              const canUnlock = masteryCheck.met && farm.money >= seed.unlockCost;

              return (
                <article
                  key={seed.id}
                  className={`catalog-card ${unlocked ? '' : 'is-locked'}`}
                >
                  <div className="catalog-card-top">
                    <div className="catalog-art-box">
                      <PlantArtwork seedId={seed.id} stage="mature" size={56} />
                      {!unlocked && (
                        <span className="catalog-art-lock" aria-hidden="true">
                          <Lock size={13} />
                        </span>
                      )}
                    </div>
                    <div className="catalog-info">
                      <div className="catalog-title-row">
                        <h3>{seed.name}</h3>
                        <div className="catalog-badge-cluster">
                          {market.trend !== 'normal' && (
                            <span className={`market-mini-badge ${market.trend}`}>
                              {market.trend === 'surge' ? (
                                <TrendingUp size={11} />
                              ) : (
                                <TrendingDown size={11} />
                              )}
                              {market.pct}%
                            </span>
                          )}
                          <span className={`footprint-tag fp-${seed.footprint}`}>
                            {seed.footprint.replace('x', '×')}
                          </span>
                        </div>
                      </div>
                      <p className="catalog-tagline">{seed.tagline}</p>
                      <div className="catalog-metrics">
                        <span>
                          <Clock size={13} /> {formatDuration(seed.growSeconds * 1000)}
                        </span>
                        <span>
                          Seed: <strong>{formatCurrency(seed.seedCost)}</strong>
                        </span>
                        <span>
                          Sells: <strong>{formatCurrency(liveSell)}</strong>
                        </span>
                        <span
                          className="metric-profit"
                          title={
                            tileCount > 1
                              ? `${profitPerTile >= 0 ? '+' : ''}${formatCurrency(
                                  profitPerTile
                                )} net per soil square (${tileCount} squares)`
                              : undefined
                          }
                        >
                          Net: {profit >= 0 ? '+' : ''}
                          {formatCurrency(profit)}
                          {tileCount > 1 ? ` (${formatCurrency(profitPerTile)}/sq)` : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="catalog-card-footer">
                    {unlocked ? (
                      <>
                        <span className="owned-pill">Owned: {owned}</span>
                        <div className="catalog-actions">
                          {owned > 0 && (
                            <button
                              type="button"
                              className="btn btn-soft btn-sm"
                              onClick={() => onJumpToPlant(seed.id)}
                            >
                              Plant <ArrowRight size={13} />
                            </button>
                          )}
                          <button
                            id={`buy-seed-${seed.id}-1`}
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={!canBuy1}
                            onClick={() => onBuySeed(seed.id, 1)}
                          >
                            Buy 1 · {formatCurrency(seed.seedCost)}
                          </button>
                          <button
                            id={`buy-seed-${seed.id}-5`}
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={!canBuy5}
                            onClick={() => onBuySeed(seed.id, 5)}
                          >
                            ×5 · {formatCurrency(seed.seedCost * 5)}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="seed-unlock-milestones">
                          {masteryCheck.requiredFarms > 1 &&
                            (masteryCheck.farmsMet ? (
                              <span className="locked-pill milestone-met">
                                <Check size={12} />
                                {masteryCheck.requiredFarms}/{masteryCheck.requiredFarms} farms
                              </span>
                            ) : (
                              <button
                                type="button"
                                className="locked-pill farm-gate-btn"
                                onClick={() => setSubTab('farms')}
                                title={`Buy up to Farm #${masteryCheck.requiredFarms} (${masteryCheck.requiredFarmName}) in the Farms tab`}
                              >
                                <Lock size={12} />
                                Own {masteryCheck.requiredFarms} farms ({masteryCheck.requiredFarmName})
                              </button>
                            ))}
                          <span
                            className={`locked-pill ${
                              masteryCheck.harvestsMet ? 'milestone-met' : ''
                            }`}
                          >
                            {masteryCheck.harvestsMet ? <Check size={12} /> : <Lock size={12} />}
                            {masteryCheck.required > 0
                              ? `${Math.min(masteryCheck.current, masteryCheck.required)}/${
                                  masteryCheck.required
                                } ${masteryCheck.footprint.replace('x', '×')} harvests`
                              : 'Unlockable Crop'}
                          </span>
                        </div>
                        <div className="catalog-actions">
                          <button
                            id={`unlock-seed-${seed.id}`}
                            type="button"
                            className={`btn btn-sm ${canUnlock ? 'btn-harvest' : 'btn-soft'}`}
                            disabled={!canUnlock}
                            onClick={() => onUnlockSeed(seed.id)}
                          >
                            {canUnlock ? <Unlock size={13} /> : <Lock size={13} />}
                            Unlock · {formatCurrency(seed.unlockCost)}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {subTab === 'chemicals' && (
        <>
          <div className="filter-row">
            <span className="filter-label">
              <FlaskConical size={15} /> Alchemy Shelf
            </span>
            <span className="unlock-progress-pill">
              Unlocked: {unlockedChemCount}/{chemicals.length}
            </span>
          </div>

          <div className="catalog-grid">
            {chemicals.map((chem) => {
              const unlocked = isChemicalUnlocked(farm, chem);
              const owned = farm.chemicalInventory[chem.id] || 0;
              const canBuy1 = farm.money >= chem.price;
              const canBuy3 = farm.money >= chem.price * 3;
              const canUnlock = farm.money >= chem.unlockCost;

              return (
                <article
                  key={chem.id}
                  className={`catalog-card ${unlocked ? '' : 'is-locked'}`}
                >
                  <div className="catalog-card-top">
                    <div className="catalog-art-box">
                      <ChemicalArtwork chemicalId={chem.id} size={52} />
                      {!unlocked && (
                        <span className="catalog-art-lock" aria-hidden="true">
                          <Lock size={13} />
                        </span>
                      )}
                    </div>
                    <div className="catalog-info">
                      <div className="catalog-title-row">
                        <h3>{chem.name}</h3>
                        <span className="boost-tag">{chem.speedMultiplier}× Speed</span>
                      </div>
                      <p className="catalog-tagline">{chem.description}</p>
                      <div className="catalog-metrics">
                        {chem.instantBoostPct > 0 && (
                          <span>+{chem.instantBoostPct}% instant growth</span>
                        )}
                        <span>
                          {chem.appliesToAll ? 'Affects all growing crops' : 'Single plot'}
                        </span>
                        {!unlocked && (
                          <span>
                            Bottle: <strong>{formatCurrency(chem.price)}</strong>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="catalog-card-footer">
                    {unlocked ? (
                      <>
                        <span className="owned-pill">Owned: {owned}</span>
                        <div className="catalog-actions">
                          {owned > 0 && (
                            <button
                              type="button"
                              className="btn btn-soft btn-sm"
                              onClick={() => onJumpToChemical(chem.id)}
                            >
                              Use <ArrowRight size={13} />
                            </button>
                          )}
                          <button
                            id={`buy-chem-${chem.id}-1`}
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={!canBuy1}
                            onClick={() => onBuyChemical(chem.id, 1)}
                          >
                            Buy 1 · {formatCurrency(chem.price)}
                          </button>
                          <button
                            id={`buy-chem-${chem.id}-3`}
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={!canBuy3}
                            onClick={() => onBuyChemical(chem.id, 3)}
                          >
                            ×3 · {formatCurrency(chem.price * 3)}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <span className="locked-pill">
                          <Lock size={12} /> Unlockable Tonic
                        </span>
                        <div className="catalog-actions">
                          <button
                            id={`unlock-chem-${chem.id}`}
                            type="button"
                            className={`btn btn-sm ${canUnlock ? 'btn-harvest' : 'btn-soft'}`}
                            disabled={!canUnlock}
                            onClick={() => onUnlockChemical(chem.id)}
                          >
                            {canUnlock ? <Unlock size={13} /> : <Lock size={13} />}
                            Unlock · {formatCurrency(chem.unlockCost)}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {subTab === 'land' && (
        <div className="land-panel">
          {nextTier ? (
            <div className="land-featured-card">
              <div className="land-featured-details">
                <span className="eyebrow">Expanding: {farm.farmName}</span>
                <h2>
                  {nextTier.label} ({nextTier.width}×{nextTier.height})
                </h2>
                <p>{nextTier.description}</p>
                <div className="land-savings-wrap">
                  <div className="land-savings-row">
                    <span>Savings Progress</span>
                    <strong>
                      {formatCurrency(Math.min(farm.money, nextTierCost))} /{' '}
                      {formatCurrency(nextTierCost)}
                    </strong>
                  </div>
                  <div className="progress-bar-track">
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${Math.min(
                          100,
                          nextTierCost > 0 ? (farm.money / nextTierCost) * 100 : 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                <button
                  id="btn-buy-land-expansion"
                  type="button"
                  className="btn btn-primary btn-lg"
                  disabled={farm.money < nextTierCost}
                  onClick={onExpandLand}
                >
                  <Maximize2 size={18} />
                  {farm.money >= nextTierCost
                    ? `Buy Land Expansion — ${formatCurrency(nextTierCost)}`
                    : `Save ${formatCurrency(nextTierCost - farm.money)} more to expand`}
                </button>
              </div>

              <div className="land-blueprint" aria-label="Top-down farm expansion preview">
                <div className="blueprint-grid-wrap">
                  <div
                    className="blueprint-grid"
                    style={
                      {
                        '--bcols': nextTier.width,
                        '--brows': nextTier.height,
                      } as React.CSSProperties
                    }
                  >
                    {Array.from({ length: nextTier.width * nextTier.height }).map((_, idx) => {
                      const x = idx % nextTier.width;
                      const y = Math.floor(idx / nextTier.width);
                      const isExisting = x < farm.gridWidth && y < farm.gridHeight;
                      return (
                        <div
                          key={`${x}-${y}`}
                          className={`blueprint-cell ${isExisting ? 'existing' : 'new-tile'}`}
                        />
                      );
                    })}
                  </div>
                </div>
                <div className="blueprint-legend">
                  <span>
                    <i className="swatch existing" /> Current ({farm.gridWidth * farm.gridHeight})
                  </span>
                  <span>
                    <i className="swatch new-tile" /> +
                    {nextTier.width * nextTier.height - farm.gridWidth * farm.gridHeight} New
                    Squares
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="land-max-banner">
              <h2>{farm.farmName} Fully Expanded!</h2>
              <p>
                You own all {farm.gridWidth * farm.gridHeight} fertile plots across this 8×8
                farm!
                {(farm.farmPlots || []).length < FARM_ESTATES.length &&
                  ' Ready for even more land? Unlock another farm plot in the Farms tab!'}
              </p>
              {(farm.farmPlots || []).length < FARM_ESTATES.length && (
                <button
                  type="button"
                  className="btn btn-harvest btn-sm"
                  style={{ marginTop: 10 }}
                  onClick={() => setSubTab('farms')}
                >
                  <MapPin size={15} /> Browse More Farms ({(farm.farmPlots || []).length}/
                  {FARM_ESTATES.length})
                </button>
              )}
            </div>
          )}

          <div className="land-roadmap">
            <h3>Estate Expansion Tiers</h3>
            <div className="roadmap-list">
              {EXPANSION_TIERS.map((tier) => {
                const owned = farm.expansionLevel >= tier.level;
                const isNext = farm.expansionLevel + 1 === tier.level;
                const cost = getEffectiveExpansionCost(tier, settings);
                return (
                  <div
                    key={tier.level}
                    className={`roadmap-item ${owned ? 'owned' : ''} ${
                      isNext ? 'is-next' : ''
                    }`}
                  >
                    <div className="roadmap-badge">
                      {owned ? <Check size={15} /> : tier.level + 1}
                    </div>
                    <div className="roadmap-info">
                      <strong>
                        {tier.label} · {tier.width}×{tier.height} ({tier.width * tier.height}{' '}
                        plots)
                      </strong>
                      <span>{tier.description}</span>
                    </div>
                    <div className="roadmap-price">
                      {owned ? 'Owned' : formatCurrency(cost)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subTab === 'farms' && (
        <>
          <div className="filter-row">
            <span className="filter-label">
              <MapPin size={15} /> Sunmeadow Valley Estates · {totalOwnedSquares} Total Squares
            </span>
            <span className="unlock-progress-pill">
              Owned: {(farm.farmPlots || []).length || 1}/{FARM_ESTATES.length} Farms
            </span>
          </div>

          <div className="catalog-grid">
            {FARM_ESTATES.map((estate) => {
              const ownedEntry = ownedPlotsById.get(estate.id);
              const isOwned = Boolean(ownedEntry);
              const isActive = isOwned && ownedEntry!.plotIndex === farm.activeFarmIndex;
              const unlockCost = getEffectiveFarmUnlockCost(estate, settings);
              const milestone = checkEstateMilestones(farm, estate);
              const canBuy = milestone.met && farm.money >= unlockCost;

              let readyCount = 0;
              let growingCount = 0;
              let witheredCount = 0;
              if (ownedEntry) {
                for (const crop of ownedEntry.plot.plantedCrops) {
                  const st = getCropGrowthState(crop, settings, now);
                  if (st.isWithered) {
                    witheredCount++;
                  } else if (st.isMature) {
                    readyCount++;
                  } else {
                    growingCount++;
                  }
                }
              }

              return (
                <article
                  key={estate.id}
                  className={`catalog-card ${isOwned ? (isActive ? 'is-active-farm' : '') : 'is-locked'}`}
                >
                  <div className="catalog-card-top">
                    <div
                      className="catalog-art-box farm-estate-swatch"
                      style={{
                        backgroundColor: estate.grassTheme.base,
                        borderColor: estate.grassTheme.border,
                      }}
                    >
                      <div className="estate-mini-grid" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                        <span />
                      </div>
                      <span className="estate-number-tag">#{estate.index + 1}</span>
                      {!isOwned && (
                        <span className="catalog-art-lock" aria-hidden="true">
                          <Lock size={13} />
                        </span>
                      )}
                    </div>

                    <div className="catalog-info">
                      <div className="catalog-title-row">
                        <h3>{ownedEntry ? ownedEntry.plot.name : estate.name}</h3>
                        <span className={`footprint-tag ${isOwned ? 'fp-1x1' : 'fp-2x2'}`}>
                          {ownedEntry
                            ? `${ownedEntry.plot.gridWidth}×${ownedEntry.plot.gridHeight}`
                            : '4×4 Start'}
                        </span>
                      </div>
                      <p className="catalog-tagline">{estate.description}</p>
                      <div className="catalog-metrics">
                        {ownedEntry ? (
                          <>
                            <span>
                              {ownedEntry.plot.gridWidth * ownedEntry.plot.gridHeight} squares
                            </span>
                            <span>{growingCount} growing</span>
                            {readyCount > 0 && (
                              <span className="metric-profit">
                                {readyCount} ready to harvest!
                              </span>
                            )}
                            {witheredCount > 0 && (
                              <span className="metric-withered">
                                {witheredCount} withered
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <span>Starts at 4×4 (16 squares)</span>
                            <span>Expandable up to 8×8</span>
                          </>
                        )}
                      </div>

                      {(() => {
                        const estateSeeds = getSeedsUnlockedByFarmCount(estate.index + 1);
                        if (estateSeeds.length === 0) return null;
                        return (
                          <div className="estate-seed-unlocks">
                            {isOwned ? 'Seeds available:' : `Unlocks ${estateSeeds.length} seeds:`}{' '}
                            {estateSeeds.map((s) => s.name).join(', ')}
                          </div>
                        );
                      })()}

                      {!isOwned && estate.index > 0 && (
                        <div className="milestone-checklist" aria-label="Estate unlock milestones">
                          <span className={`milestone-row ${milestone.prevExpansionMet ? 'done' : ''}`}>
                            {milestone.prevExpansionMet ? '✓' : '○'} {milestone.prevExpansionLabel}
                          </span>
                          <span className={`milestone-row ${milestone.harvestsMet ? 'done' : ''}`}>
                            {milestone.harvestsMet ? '✓' : '○'} Harvests:{' '}
                            {Math.min(milestone.currentHarvests, milestone.requiredHarvests)}/
                            {milestone.requiredHarvests}
                          </span>
                          {milestone.requiredAnimals > 0 && (
                            <span className={`milestone-row ${milestone.animalsMet ? 'done' : ''}`}>
                              {milestone.animalsMet ? '✓' : '○'} Animals sold:{' '}
                              {Math.min(milestone.currentAnimals, milestone.requiredAnimals)}/
                              {milestone.requiredAnimals}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="catalog-card-footer">
                    {isOwned ? (
                      <>
                        <span className={`owned-pill ${isActive ? 'farm-active-pill' : ''}`}>
                          {isActive ? 'Currently Active' : 'Owned Farm'}
                        </span>
                        <div className="catalog-actions">
                          <button
                            id={`switch-farm-${estate.id}`}
                            type="button"
                            className={`btn btn-sm ${isActive ? 'btn-soft' : 'btn-primary'}`}
                            onClick={() => onSwitchFarm(ownedEntry!.plotIndex, true)}
                          >
                            {isActive ? 'Open Farm' : 'Switch Here'} <ArrowRight size={13} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <span className={`locked-pill ${milestone.met ? 'milestone-met' : ''}`}>
                          {milestone.met ? <Check size={12} /> : <Lock size={12} />}
                          {milestone.met ? `Ready · Farm #${estate.index + 1}` : 'Milestones Needed'}
                        </span>
                        <div className="catalog-actions">
                          <button
                            id={`buy-farm-${estate.id}`}
                            type="button"
                            className={`btn btn-sm ${canBuy ? 'btn-harvest' : 'btn-soft'}`}
                            disabled={!canBuy}
                            onClick={() => onBuyFarm(estate.id)}
                          >
                            {canBuy ? <Unlock size={13} /> : <Lock size={13} />}
                            Buy Farm · {formatCurrency(unlockCost)}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {subTab === 'barns' && (
        <>
          {!barnsUnlocked ? (
            <div className="shop-unlock-banner" role="region" aria-label="Barns Locked">
              <div className="shop-unlock-banner-copy">
                <span className="eyebrow">
                  <Lock size={13} /> Unlock Milestone
                </span>
                <h2>Barns Unlock at Your 3rd Farm</h2>
                <p>
                  You currently own <strong>{plots.length}</strong> of{' '}
                  <strong>{BARN_UNLOCK_FARM_COUNT}</strong> required farms. Buy your third farm
                  estate to unlock barns of different sizes and start raising livestock!
                </p>
                <div className="land-savings-wrap" style={{ maxWidth: 360, marginTop: 12 }}>
                  <div className="land-savings-row">
                    <span>Farms Owned</span>
                    <strong>
                      {plots.length} / {BARN_UNLOCK_FARM_COUNT}
                    </strong>
                  </div>
                  <div className="progress-bar-track">
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${Math.min(100, (plots.length / BARN_UNLOCK_FARM_COUNT) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
              <button
                id="btn-shop-barns-go-farms"
                type="button"
                className="btn btn-harvest"
                onClick={() => setSubTab('farms')}
              >
                <MapPin size={16} />
                Browse Farms <ArrowRight size={15} />
              </button>
            </div>
          ) : (
            <div className="barn-target-strip" role="region" aria-label="Select Farm for Barn">
              <span className="filter-label">
                <Home size={15} /> Build / Upgrade on:
              </span>
              <div className="barn-target-pills">
                {plots.map((plot, idx) => {
                  const plotBarn = getBarnById(plot.barnId);
                  const isSelected = idx === barnTargetPlotIdx;
                  return (
                    <button
                      key={plot.id}
                      id={`barn-target-farm-${plot.id}`}
                      type="button"
                      className={`filter-pill ${isSelected ? 'active' : ''}`}
                      onClick={() => setBarnTargetPlotIdx(idx)}
                    >
                      {plot.name}
                      {plotBarn ? ` · T${plotBarn.tier}` : ' · No Barn'}
                    </button>
                  );
                })}
              </div>
              <span className="unlock-progress-pill">
                Barns Built: {ownedBarnPlots.length}/{plots.length}
              </span>
            </div>
          )}

          {(() => {
            const targetPlot = plots[barnTargetPlotIdx] || plots[0];
            const currentBarn = getBarnById(targetPlot?.barnId);
            const currentAnimalCount = targetPlot?.raisedAnimals?.length || 0;

            return (
              <div className="catalog-grid">
                {BARN_CATALOG.map((barn) => {
                  const cost = getEffectiveBarnCost(barn, settings);
                  const barnMilestone = checkBarnMasteryMilestones(farm, barn);
                  const canAfford = barnMilestone.met && farm.money >= cost;
                  const isCurrentOnPlot = barnsUnlocked && currentBarn?.id === barn.id;
                  const isSmallerThanOwned =
                    barnsUnlocked && Boolean(currentBarn && currentBarn.tier > barn.tier);
                  const isUpgrade =
                    barnsUnlocked && Boolean(currentBarn && barn.tier > currentBarn.tier);

                  const tierAnimals = ANIMAL_CATALOG.filter((a) => a.minBarnTier === barn.tier);
                  const lockedAboveAnimals = ANIMAL_CATALOG.filter(
                    (a) => a.minBarnTier > barn.tier
                  );

                  return (
                    <article
                      key={barn.id}
                      className={`catalog-card ${
                        !barnsUnlocked || (!isCurrentOnPlot && !isSmallerThanOwned && !barnMilestone.priorTierMet)
                          ? 'is-locked'
                          : isCurrentOnPlot
                          ? 'is-active-farm'
                          : ''
                      }`}
                    >
                      <div className="catalog-card-top">
                        <div className="catalog-art-box">
                          <BarnArtwork barnId={barn.id} size={60} />
                          {(!barnsUnlocked || (!isCurrentOnPlot && !isSmallerThanOwned && !barnMilestone.priorTierMet)) && (
                            <span className="catalog-art-lock" aria-hidden="true">
                              <Lock size={13} />
                            </span>
                          )}
                        </div>
                        <div className="catalog-info">
                          <div className="catalog-title-row">
                            <h3>{barn.name}</h3>
                            <span className={`footprint-tag barn-tier-badge-t${barn.tier}`}>
                              Tier {barn.tier}
                            </span>
                          </div>
                          <p className="catalog-tagline">{barn.tagline}</p>
                          <div className="catalog-metrics">
                            <span>
                              Capacity: <strong>{barn.capacity} animals</strong>
                            </span>
                            <span>
                              Price: <strong>{formatCurrency(cost)}</strong>
                            </span>
                          </div>
                          <div className="barn-compat-notes">
                            <span className="barn-compat-allow">
                              Unlocks: {tierAnimals.map((a) => a.name).join(', ')}
                            </span>
                            {lockedAboveAnimals.length > 0 && (
                              <span className="barn-compat-limit">
                                Cannot house:{' '}
                                {lockedAboveAnimals
                                  .slice(0, 3)
                                  .map((a) => a.name)
                                  .join(', ')}
                                {lockedAboveAnimals.length > 3 ? ' & more' : ''}
                              </span>
                            )}
                            {barnMilestone.requiredSold > 0 && (
                              <span
                                className={`milestone-row ${
                                  barnMilestone.priorTierMet ? 'done' : ''
                                }`}
                              >
                                {barnMilestone.priorTierMet ? '✓' : '○'} Mastery: Sell{' '}
                                {Math.min(barnMilestone.currentSold, barnMilestone.requiredSold)}/
                                {barnMilestone.requiredSold} Tier {barnMilestone.priorTier} animals
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="catalog-card-footer">
                        {!barnsUnlocked ? (
                          <>
                            <span className="locked-pill">
                              <Lock size={12} /> Requires {BARN_UNLOCK_FARM_COUNT} Farms
                            </span>
                            <div className="catalog-actions">
                              <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                disabled
                              >
                                <Lock size={13} /> {formatCurrency(cost)}
                              </button>
                            </div>
                          </>
                        ) : isCurrentOnPlot ? (
                          <>
                            <span className="owned-pill farm-active-pill">
                              Built on {targetPlot.name} ({currentAnimalCount}/{barn.capacity})
                            </span>
                            <div className="catalog-actions">
                              <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                onClick={() => onSwitchFarm(barnTargetPlotIdx, true)}
                              >
                                Open Barn <ArrowRight size={13} />
                              </button>
                            </div>
                          </>
                        ) : isSmallerThanOwned ? (
                          <>
                            <span className="owned-pill">
                              {targetPlot.name} already has {currentBarn?.name}
                            </span>
                            <div className="catalog-actions">
                              <button type="button" className="btn btn-soft btn-sm" disabled>
                                Bigger Barn Owned
                              </button>
                            </div>
                          </>
                        ) : !barnMilestone.priorTierMet ? (
                          <>
                            <span className="locked-pill">
                              <Lock size={12} /> Sell {barnMilestone.requiredSold} T
                              {barnMilestone.priorTier} animals ({barnMilestone.currentSold}/
                              {barnMilestone.requiredSold})
                            </span>
                            <div className="catalog-actions">
                              <button type="button" className="btn btn-soft btn-sm" disabled>
                                <Lock size={13} /> {formatCurrency(cost)}
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <span className="owned-pill">
                              {isUpgrade
                                ? `Keeps all ${currentAnimalCount} animals`
                                : `For ${targetPlot.name}`}
                            </span>
                            <div className="catalog-actions">
                              <button
                                id={`buy-barn-${barn.id}`}
                                type="button"
                                className={`btn btn-sm ${
                                  canAfford ? 'btn-harvest' : 'btn-soft'
                                }`}
                                disabled={!canAfford}
                                onClick={() => onBuyBarn(barnTargetPlotIdx, barn.id)}
                              >
                                <Home size={13} />
                                {isUpgrade ? 'Upgrade' : 'Build'} · {formatCurrency(cost)}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })()}
        </>
      )}

      {subTab === 'animals' && (
        <>
          {!playerHasBarn ? (
            <div className="shop-unlock-banner" role="region" aria-label="Animals Locked">
              <div className="shop-unlock-banner-copy">
                <span className="eyebrow">
                  <Lock size={13} /> Barn Required
                </span>
                <h2>Buy a Barn First to Unlock Animals</h2>
                <p>
                  {!barnsUnlocked
                    ? `Animals require a barn to live and grow in. Buy your ${BARN_UNLOCK_FARM_COUNT}rd farm first (${plots.length}/${BARN_UNLOCK_FARM_COUNT} owned), then build a barn!`
                    : 'Build any barn on one of your farms to start buying and raising livestock for big coin payouts.'}
                </p>
              </div>
              <button
                id="btn-shop-animals-unlock-cta"
                type="button"
                className="btn btn-harvest"
                onClick={() => setSubTab(barnsUnlocked ? 'barns' : 'farms')}
              >
                {barnsUnlocked ? (
                  <>
                    <Home size={16} /> Go to Barns <ArrowRight size={15} />
                  </>
                ) : (
                  <>
                    <MapPin size={16} /> Go to Farms ({plots.length}/{BARN_UNLOCK_FARM_COUNT}){' '}
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </div>
          ) : (
            <>
              <div className="barn-target-strip" role="region" aria-label="Select Target Barn">
                <span className="filter-label">
                  <Home size={15} /> Raising in:
                </span>
                <div className="barn-target-pills">
                  {ownedBarnPlots.map((entry) => {
                    const used = entry.plot.raisedAnimals?.length || 0;
                    const isSelected = entry.plotIndex === animalTargetPlotIdx;
                    return (
                      <button
                        key={entry.plot.id}
                        id={`animal-target-barn-${entry.plot.id}`}
                        type="button"
                        className={`filter-pill ${isSelected ? 'active' : ''}`}
                        onClick={() => setAnimalTargetPlotIdx(entry.plotIndex)}
                      >
                        {entry.plot.name} · T{entry.barn.tier} ({used}/{entry.barn.capacity})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="filter-row">
                <span className="filter-label">
                  <PawPrint size={15} /> Barn Tier:
                </span>
                {(['all', 1, 2, 3, 4] as const).map((tier) => (
                  <button
                    key={String(tier)}
                    type="button"
                    className={`filter-pill ${animalTierFilter === tier ? 'active' : ''}`}
                    onClick={() => setAnimalTierFilter(tier)}
                  >
                    {tier === 'all' ? 'All Tiers' : `Tier ${tier}`}
                  </button>
                ))}
              </div>
            </>
          )}

          {(() => {
            const targetEntry =
              ownedBarnPlots.find((e) => e.plotIndex === animalTargetPlotIdx) ||
              ownedBarnPlots[0] ||
              null;
            const targetBarn = targetEntry?.barn;
            const targetPlot = targetEntry?.plot;
            const targetAnimals = targetPlot?.raisedAnimals || [];
            const openStalls = targetBarn
              ? Math.max(0, targetBarn.capacity - targetAnimals.length)
              : 0;

            return (
              <div className="catalog-grid">
                {filteredAnimals.map((animal) => {
                  const minBarn = getMinBarnForTier(animal.minBarnTier);
                  const market = getItemMarketInfo(animal.id, farm, now);
                  const liveSell = Math.max(1, Math.round(animal.sellValue * market.multiplier));
                  const profit = liveSell - animal.buyCost;
                  const barnSupports = canBarnHouseAnimal(targetBarn, animal);
                  const compatibleOtherEntry = !barnSupports
                    ? ownedBarnPlots.find((e) => canBarnHouseAnimal(e.barn, animal))
                    : undefined;
                  const countInTarget = targetAnimals.filter(
                    (a) => a.animalId === animal.id
                  ).length;

                  const canBuy1 =
                    playerHasBarn &&
                    barnSupports &&
                    openStalls >= 1 &&
                    farm.money >= animal.buyCost;
                  const multiQty = Math.min(3, openStalls);
                  const canBuyMulti =
                    playerHasBarn &&
                    barnSupports &&
                    multiQty >= 2 &&
                    farm.money >= animal.buyCost * multiQty;

                  const isLockedCard = !playerHasBarn || (!barnSupports && !compatibleOtherEntry);

                  return (
                    <article
                      key={animal.id}
                      className={`catalog-card ${isLockedCard ? 'is-locked' : ''}`}
                    >
                      <div className="catalog-card-top">
                        <div className="catalog-art-box">
                          <AnimalArtwork animalId={animal.id} stage="mature" size={58} />
                          {isLockedCard && (
                            <span className="catalog-art-lock" aria-hidden="true">
                              <Lock size={13} />
                            </span>
                          )}
                        </div>
                        <div className="catalog-info">
                          <div className="catalog-title-row">
                            <h3>{animal.name}</h3>
                            <div className="catalog-badge-cluster">
                              {market.trend !== 'normal' && (
                                <span className={`market-mini-badge ${market.trend}`}>
                                  {market.trend === 'surge' ? (
                                    <TrendingUp size={11} />
                                  ) : (
                                    <TrendingDown size={11} />
                                  )}
                                  {market.pct}%
                                </span>
                              )}
                              <span
                                className={`footprint-tag barn-tier-badge-t${animal.minBarnTier}`}
                              >
                                Tier {animal.minBarnTier}+
                              </span>
                            </div>
                          </div>
                          <p className="catalog-tagline">{animal.tagline}</p>
                          <div className="catalog-metrics">
                            <span>
                              <Clock size={13} /> {formatDuration(animal.growSeconds * 1000)}
                            </span>
                            <span>
                              Cost: <strong>{formatCurrency(animal.buyCost)}</strong>
                            </span>
                            <span>
                              Sells: <strong>{formatCurrency(liveSell)}</strong>
                            </span>
                            <span className="metric-profit">
                              Net: {profit >= 0 ? '+' : ''}
                              {formatCurrency(profit)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="catalog-card-footer">
                        {!playerHasBarn ? (
                          <>
                            <span className="locked-pill">
                              <Lock size={12} /> Needs {minBarn.name}+
                            </span>
                            <div className="catalog-actions">
                              <button type="button" className="btn btn-soft btn-sm" disabled>
                                Build Barn First
                              </button>
                            </div>
                          </>
                        ) : !barnSupports ? (
                          compatibleOtherEntry ? (
                            <>
                              <span className="locked-pill">
                                Too large for {targetBarn?.name}
                              </span>
                              <div className="catalog-actions">
                                <button
                                  type="button"
                                  className="btn btn-soft btn-sm"
                                  onClick={() =>
                                    setAnimalTargetPlotIdx(compatibleOtherEntry.plotIndex)
                                  }
                                >
                                  Use {compatibleOtherEntry.plot.name} <ArrowRight size={13} />
                                </button>
                              </div>
                            </>
                          ) : (
                            <>
                              <span className="locked-pill">
                                <Lock size={12} /> Needs {minBarn.name} (T{animal.minBarnTier}+)
                              </span>
                              <div className="catalog-actions">
                                <button
                                  type="button"
                                  className="btn btn-soft btn-sm"
                                  onClick={() => setSubTab('barns')}
                                >
                                  Upgrade Barn <ArrowRight size={13} />
                                </button>
                              </div>
                            </>
                          )
                        ) : openStalls <= 0 ? (
                          <>
                            <span className="locked-pill">
                              {targetPlot?.name} Barn Full ({targetAnimals.length}/
                              {targetBarn?.capacity})
                            </span>
                            <div className="catalog-actions">
                              <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                onClick={() => setSubTab('barns')}
                              >
                                Bigger Barn <ArrowRight size={13} />
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <span className="owned-pill">
                              In Barn: {countInTarget} · {openStalls} open
                            </span>
                            <div className="catalog-actions">
                              <button
                                id={`buy-animal-${animal.id}-1`}
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={!canBuy1}
                                onClick={() =>
                                  onBuyAnimal(targetEntry!.plotIndex, animal.id, 1)
                                }
                              >
                                Buy 1 · {formatCurrency(animal.buyCost)}
                              </button>
                              {multiQty >= 2 && (
                                <button
                                  id={`buy-animal-${animal.id}-multi`}
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={!canBuyMulti}
                                  onClick={() =>
                                    onBuyAnimal(targetEntry!.plotIndex, animal.id, multiQty)
                                  }
                                >
                                  ×{multiQty} · {formatCurrency(animal.buyCost * multiQty)}
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })()}
        </>
      )}

      {subTab === 'feed' && (
        <>
          {!playerHasBarn && (
            <div className="barn-shop-lock-banner">
              <div className="barn-shop-lock-left">
                <Lock size={22} />
                <div>
                  <h3>
                    {barnsUnlocked
                      ? 'Build a Barn First to Buy Animal Feed'
                      : `Animal Feed Unlocks Once You Own a Barn (${plots.length}/${BARN_UNLOCK_FARM_COUNT} Farms)`}
                  </h3>
                  <p>
                    {barnsUnlocked
                      ? 'Feed works just like tonics for plants — accelerating livestock growth and jumping maturity. Build a barn on any farm first to buy and serve feed!'
                      : `Own ${BARN_UNLOCK_FARM_COUNT} farms to unlock barns, build a barn on any estate, and stock up on single-animal and barn-wide feed mixes.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setSubTab(barnsUnlocked ? 'barns' : 'farms')}
              >
                {barnsUnlocked ? 'Go to Barns' : 'View Farms'} <ArrowRight size={14} />
              </button>
            </div>
          )}

          <div className="filter-row">
            <span className="filter-label">
              <Wheat size={15} /> Livestock Feed Mill
            </span>
            <span className="unlock-progress-pill">
              Unlocked: {unlockedFeedCount}/{feeds.length}
            </span>
          </div>

          <div className="catalog-grid">
            {feeds.map((feed) => {
              const unlocked = isFeedUnlocked(farm, feed);
              const owned = farm.feedInventory?.[feed.id] || 0;
              const canBuy1 = playerHasBarn && farm.money >= feed.price;
              const canBuy3 = playerHasBarn && farm.money >= feed.price * 3;
              const canUnlock = playerHasBarn && farm.money >= feed.unlockCost;
              const isLockedCard = !playerHasBarn || !unlocked;

              return (
                <article
                  key={feed.id}
                  className={`catalog-card ${isLockedCard ? 'is-locked' : ''}`}
                >
                  <div className="catalog-card-top">
                    <div className="catalog-art-box">
                      <FeedArtwork feedId={feed.id} size={52} />
                      {isLockedCard && (
                        <span className="catalog-art-lock" aria-hidden="true">
                          <Lock size={13} />
                        </span>
                      )}
                    </div>
                    <div className="catalog-info">
                      <div className="catalog-title-row">
                        <h3>{feed.name}</h3>
                        <span className="boost-tag">{feed.speedMultiplier}× Speed</span>
                      </div>
                      <p className="catalog-tagline">{feed.description}</p>
                      <div className="catalog-metrics">
                        {feed.instantBoostPct > 0 && (
                          <span>+{feed.instantBoostPct}% instant growth</span>
                        )}
                        <span>
                          {feed.appliesToAll
                            ? 'Feeds all untreated animals in barn'
                            : 'Single animal'}
                        </span>
                        {!unlocked && (
                          <span>
                            Sack: <strong>{formatCurrency(feed.price)}</strong>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="catalog-card-footer">
                    {!playerHasBarn ? (
                      <>
                        <span className="locked-pill">
                          <Lock size={12} /> Requires a Barn
                        </span>
                        <div className="catalog-actions">
                          <button type="button" className="btn btn-soft btn-sm" disabled>
                            Build Barn First
                          </button>
                        </div>
                      </>
                    ) : unlocked ? (
                      <>
                        <span className="owned-pill">Owned: {owned}</span>
                        <div className="catalog-actions">
                          {owned > 0 && (
                            <button
                              type="button"
                              className="btn btn-soft btn-sm"
                              onClick={() => onJumpToFeed(feed.id)}
                            >
                              Use <ArrowRight size={13} />
                            </button>
                          )}
                          <button
                            id={`buy-feed-${feed.id}-1`}
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={!canBuy1}
                            onClick={() => onBuyFeed(feed.id, 1)}
                          >
                            Buy 1 · {formatCurrency(feed.price)}
                          </button>
                          <button
                            id={`buy-feed-${feed.id}-3`}
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={!canBuy3}
                            onClick={() => onBuyFeed(feed.id, 3)}
                          >
                            ×3 · {formatCurrency(feed.price * 3)}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <span className="locked-pill">
                          <Lock size={12} /> Unlockable Feed
                        </span>
                        <div className="catalog-actions">
                          <button
                            id={`unlock-feed-${feed.id}`}
                            type="button"
                            className={`btn btn-sm ${canUnlock ? 'btn-harvest' : 'btn-soft'}`}
                            disabled={!canUnlock}
                            onClick={() => onUnlockFeed(feed.id)}
                          >
                            {canUnlock ? <Unlock size={13} /> : <Lock size={13} />}
                            Unlock · {formatCurrency(feed.unlockCost)}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
