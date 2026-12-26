import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  FlaskConical,
  Grid2x2,
  Lock,
  MapPin,
  Maximize2,
  Sprout,
  Unlock,
} from 'lucide-react';
import {
  EXPANSION_TIERS,
  FARM_ESTATES,
  formatCurrency,
  formatDuration,
  getCropGrowthState,
  getEffectiveChemicals,
  getEffectiveExpansionCost,
  getEffectiveFarmUnlockCost,
  getEffectiveSeeds,
  isChemicalUnlocked,
  isSeedUnlocked,
} from '../game/catalog';
import { GlobalGameSettings, PlayerFarm, SeedFootprint } from '../game/types';
import { ChemicalArtwork, PlantArtwork } from './PlantArtwork';

interface GardenShopProps {
  farm: PlayerFarm;
  settings: GlobalGameSettings;
  now: number;
  initialSubTab?: 'seeds' | 'chemicals' | 'land' | 'farms';
  onBuySeed: (seedId: string, quantity: number) => void;
  onUnlockSeed: (seedId: string) => void;
  onBuyChemical: (chemicalId: string, quantity: number) => void;
  onUnlockChemical: (chemicalId: string) => void;
  onExpandLand: () => void;
  onBuyFarm: (estateId: string) => void;
  onSwitchFarm: (plotIndex: number, jumpToFarmTab?: boolean) => void;
  onJumpToPlant: (seedId: string) => void;
  onJumpToChemical: (chemicalId: string) => void;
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
  onExpandLand,
  onBuyFarm,
  onSwitchFarm,
  onJumpToPlant,
  onJumpToChemical,
}) => {
  const [subTab, setSubTab] = useState<'seeds' | 'chemicals' | 'land' | 'farms'>(initialSubTab);
  const [footprintFilter, setFootprintFilter] = useState<'all' | SeedFootprint>('all');
  const [unlockFilter, setUnlockFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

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
            Stock seeds, unlock growth tonics, expand your current plot, or buy up to 10
            distinct named farms.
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
            Farms ({(farm.farmPlots || []).length || 1}/{FARM_ESTATES.length})
          </button>
        </div>
      </div>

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
              const profit = seed.harvestValue - seed.seedCost;
              const canBuy1 = farm.money >= seed.seedCost;
              const canBuy5 = farm.money >= seed.seedCost * 5;
              const canUnlock = farm.money >= seed.unlockCost;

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
                        <span className={`footprint-tag fp-${seed.footprint}`}>
                          {seed.footprint.replace('x', '×')}
                        </span>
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
                          Sells: <strong>{formatCurrency(seed.harvestValue)}</strong>
                        </span>
                        <span className="metric-profit">
                          Net: {profit >= 0 ? '+' : ''}
                          {formatCurrency(profit)}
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
                        <span className="locked-pill">
                          <Lock size={12} /> Unlockable Crop
                        </span>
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
              const canBuy = farm.money >= unlockCost;

              let readyCount = 0;
              let growingCount = 0;
              if (ownedEntry) {
                for (const crop of ownedEntry.plot.plantedCrops) {
                  if (getCropGrowthState(crop, settings, now).isMature) {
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
                          </>
                        ) : (
                          <>
                            <span>Starts at 4×4 (16 squares)</span>
                            <span>Expandable up to 8×8</span>
                          </>
                        )}
                      </div>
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
                        <span className="locked-pill">
                          <Lock size={12} /> Farm #{estate.index + 1}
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
    </section>
  );
};
