import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Home,
  Plus,
  Sparkles,
  Trash2,
  Wheat,
  X,
} from 'lucide-react';
import {
  areBarnsUnlocked,
  BARN_CATALOG,
  BARN_UNLOCK_FARM_COUNT,
  FARM_ESTATES,
  formatCountdown,
  formatCurrency,
  formatDuration,
  getAnimalGrowthState,
  getBarnById,
  getBarnFeedCooldownRemainingMs,
  getEffectiveAnimalById,
  getEffectiveFeeds,
  getLiveAnimalSellPayout,
  getOwnedBarnPlots,
  MAX_FEEDS_PER_ANIMAL,
} from '../game/catalog';
import {
  GlobalGameSettings,
  PlayerFarm,
  RaisedAnimal,
  ShopSubTab,
} from '../game/types';
import { AnimalArtwork, BarnArtwork, FeedArtwork, MimiArtwork } from './PlantArtwork';

interface BarnYardProps {
  farm: PlayerFarm;
  settings: GlobalGameSettings;
  now: number;
  selectedPlotIndex: number;
  onSelectPlotIndex: (plotIndex: number) => void;
  selectedFeedId: string;
  onSelectFeedId: (feedId: string) => void;
  onApplyFeed: (plotIndex: number, feedId: string, animalInstanceId?: string) => void;
  onSellAnimal: (plotIndex: number, animalInstanceId: string) => void;
  onSellAllMatureAnimals: (plotIndex: number) => void;
  onReleaseAnimal: (plotIndex: number, animalInstanceId: string) => void;
  onOpenShop: (subTab: ShopSubTab, targetPlotIndex?: number) => void;
}

export const BarnYard: React.FC<BarnYardProps> = ({
  farm,
  settings,
  now,
  selectedPlotIndex,
  onSelectPlotIndex,
  selectedFeedId,
  onSelectFeedId,
  onApplyFeed,
  onSellAnimal,
  onSellAllMatureAnimals,
  onReleaseAnimal,
  onOpenShop,
}) => {
  const [inspectedAnimalId, setInspectedAnimalId] = useState<string | null>(null);
  const [activeSingleFeedId, setActiveSingleFeedId] = useState<string | null>(null);

  const plots = farm.farmPlots || [];
  const barnsUnlocked = areBarnsUnlocked(farm);
  const ownedBarns = useMemo(() => getOwnedBarnPlots(farm), [farm]);
  const firstEmptyFarmPlot = useMemo(
    () =>
      plots
        .map((plot, plotIndex) => ({ plot, plotIndex }))
        .find((entry) => !entry.plot.barnId) || null,
    [plots]
  );

  // Summaries for all owned farms (exact same order & layout as the Farm page switcher)
  const plotBarnSummaries = useMemo(() => {
    return plots.map((plot, plotIndex) => {
      const estate = FARM_ESTATES.find((e) => e.id === plot.id) || FARM_ESTATES[0];
      const barn = getBarnById(plot.barnId);
      const animals = barn && Array.isArray(plot.raisedAnimals) ? plot.raisedAnimals : [];
      let readyCount = 0;
      let growingCount = 0;
      for (const animal of animals) {
        if (getAnimalGrowthState(animal, settings, now).isMature) readyCount++;
        else growingCount++;
      }
      return {
        plot,
        plotIndex,
        estate,
        barn,
        animalCount: animals.length,
        readyCount,
        growingCount,
      };
    });
  }, [plots, settings, now]);

  const activePlotIndex =
    selectedPlotIndex >= 0 && selectedPlotIndex < plots.length ? selectedPlotIndex : 0;

  useEffect(() => {
    if (plots.length > 0 && (selectedPlotIndex < 0 || selectedPlotIndex >= plots.length)) {
      onSelectPlotIndex(0);
    }
  }, [plots.length, selectedPlotIndex, onSelectPlotIndex]);

  // Reset inspector & single-feed tap mode when switching farms
  useEffect(() => {
    setInspectedAnimalId(null);
    setActiveSingleFeedId(null);
  }, [activePlotIndex]);

  const activeEntry = plotBarnSummaries[activePlotIndex] || plotBarnSummaries[0] || null;

  const effectiveFeeds = useMemo(() => getEffectiveFeeds(settings), [settings]);
  const ownedFeeds = useMemo(
    () => effectiveFeeds.filter((f) => (farm.feedInventory?.[f.id] || 0) > 0),
    [effectiveFeeds, farm.feedInventory]
  );
  const ownedSingleFeeds = useMemo(
    () => ownedFeeds.filter((f) => !f.appliesToAll),
    [ownedFeeds]
  );
  const ownedBarnFeeds = useMemo(
    () => ownedFeeds.filter((f) => f.appliesToAll),
    [ownedFeeds]
  );

  // Automatically exit single-animal tap-to-feed mode if that feed runs out
  useEffect(() => {
    if (activeSingleFeedId && (farm.feedInventory?.[activeSingleFeedId] || 0) <= 0) {
      setActiveSingleFeedId(null);
    }
  }, [activeSingleFeedId, farm.feedInventory]);

  const activeSingleFeed = useMemo(
    () =>
      activeSingleFeedId
        ? ownedSingleFeeds.find((f) => f.id === activeSingleFeedId) || null
        : null,
    [activeSingleFeedId, ownedSingleFeeds]
  );

  const selectedBarnFeed = useMemo(() => {
    if (ownedBarnFeeds.length === 0) return null;
    return ownedBarnFeeds.find((f) => f.id === selectedFeedId) || ownedBarnFeeds[0];
  }, [ownedBarnFeeds, selectedFeedId]);

  const barnFeedCooldownMs = getBarnFeedCooldownRemainingMs(farm, now);

  const raisedAnimals = activeEntry?.barn ? activeEntry.plot.raisedAnimals || [] : [];

  const animalStates = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getAnimalGrowthState>>();
    for (const animal of raisedAnimals) {
      map.set(animal.id, getAnimalGrowthState(animal, settings, now));
    }
    return map;
  }, [raisedAnimals, settings, now]);

  // Show Ready-to-Sell animals first so they are always right at the top and easy to tap
  const orderedAnimals = useMemo(() => {
    return [...raisedAnimals].sort((a, b) => {
      const aReady = animalStates.get(a.id)?.isMature ? 1 : 0;
      const bReady = animalStates.get(b.id)?.isMature ? 1 : 0;
      if (aReady !== bReady) return bReady - aReady;
      const aRem = animalStates.get(a.id)?.remainingMs ?? 0;
      const bRem = animalStates.get(b.id)?.remainingMs ?? 0;
      return aRem - bRem;
    });
  }, [raisedAnimals, animalStates]);

  const { matureCount, maturePayout, untreatedGrowingCount, nextHarvestAnimal } = useMemo(() => {
    let count = 0;
    let payout = 0;
    let untreated = 0;
    let soonest: {
      animal: RaisedAnimal;
      animalName: string;
      remainingMs: number;
    } | null = null;
    for (const animal of raisedAnimals) {
      const st = animalStates.get(animal.id);
      if (st?.isMature) {
        count++;
        payout += getLiveAnimalSellPayout(animal.animalId, settings, now).payout;
      } else {
        if ((animal.feedsApplied?.length || 0) < MAX_FEEDS_PER_ANIMAL) {
          untreated++;
        }
        if (st && st.remainingMs > 0 && (!soonest || st.remainingMs < soonest.remainingMs)) {
          const def = getEffectiveAnimalById(animal.animalId, settings);
          soonest = {
            animal,
            animalName: def?.name || animal.animalId,
            remainingMs: st.remainingMs,
          };
        }
      }
    }
    return {
      matureCount: count,
      maturePayout: payout,
      untreatedGrowingCount: untreated,
      nextHarvestAnimal: soonest,
    };
  }, [raisedAnimals, animalStates, settings, now]);

  const nextOtherBarnAnimal = useMemo(() => {
    if (plots.length <= 1) return null;
    let soonest: {
      plotIndex: number;
      plotName: string;
      animalId: string;
      animalName: string;
      remainingMs: number;
    } | null = null;
    for (let idx = 0; idx < plots.length; idx++) {
      if (idx === activePlotIndex) continue;
      const plot = plots[idx];
      if (!plot.barnId || !Array.isArray(plot.raisedAnimals)) continue;
      for (const animal of plot.raisedAnimals) {
        const st = getAnimalGrowthState(animal, settings, now);
        if (!st.isMature && st.remainingMs > 0) {
          if (!soonest || st.remainingMs < soonest.remainingMs) {
            const def = getEffectiveAnimalById(animal.animalId, settings);
            soonest = {
              plotIndex: idx,
              plotName: plot.name,
              animalId: animal.animalId,
              animalName: def?.name || animal.animalId,
              remainingMs: st.remainingMs,
            };
          }
        }
      }
    }
    return soonest;
  }, [plots, activePlotIndex, settings, now]);

  const inspectedAnimal: RaisedAnimal | null = useMemo(
    () => raisedAnimals.find((a) => a.id === inspectedAnimalId) || null,
    [raisedAnimals, inspectedAnimalId]
  );

  // Next Animal Harvest Countdown Timer (exact match to FarmGrid's next-harvest countdown)
  const renderNextHarvestCountdown = () => {
    if (!nextHarvestAnimal && !nextOtherBarnAnimal) return null;
    return (
      <div
        id="barn-next-harvest-countdown"
        className="next-harvest-timer-bar"
        aria-live="off"
        aria-label="Countdown until next animal is ready to harvest"
      >
        {nextHarvestAnimal && (
          <button
            type="button"
            className={`next-harvest-pill ${nextHarvestAnimal.remainingMs <= 10_000 ? 'soon' : ''}`}
            onClick={() => setInspectedAnimalId(nextHarvestAnimal.animal.id)}
            title="Tap to inspect the next animal ready to sell"
          >
            <Clock size={14} className="next-harvest-icon" />
            <AnimalArtwork animalId={nextHarvestAnimal.animal.animalId} stage="mature" size={20} />
            <span className="next-harvest-label">Next harvest:</span>
            <span className="next-harvest-crop-name">{nextHarvestAnimal.animalName}</span>
            <span className="next-harvest-clock">
              {formatCountdown(nextHarvestAnimal.remainingMs)}
            </span>
          </button>
        )}

        {nextOtherBarnAnimal &&
          (!nextHarvestAnimal || nextOtherBarnAnimal.remainingMs < nextHarvestAnimal.remainingMs) && (
            <button
              type="button"
              className={`next-harvest-pill other-farm ${
                nextOtherBarnAnimal.remainingMs <= 10_000 ? 'soon' : ''
              }`}
              onClick={() => {
                setInspectedAnimalId(null);
                onSelectPlotIndex(nextOtherBarnAnimal.plotIndex);
              }}
              title={`Switch to ${nextOtherBarnAnimal.plotName}`}
            >
              <Clock size={14} className="next-harvest-icon" />
              <AnimalArtwork animalId={nextOtherBarnAnimal.animalId} stage="mature" size={20} />
              <span className="next-harvest-label">
                {nextHarvestAnimal
                  ? `Sooner on ${nextOtherBarnAnimal.plotName}:`
                  : `Next on ${nextOtherBarnAnimal.plotName}:`}
              </span>
              <span className="next-harvest-crop-name">{nextOtherBarnAnimal.animalName}</span>
              <span className="next-harvest-clock">
                {formatCountdown(nextOtherBarnAnimal.remainingMs)}
              </span>
            </button>
          )}
      </div>
    );
  };

  // Shared Farm Switcher Bar (identical look & layout to FarmGrid's switcher)
  const renderFarmSwitcherBar = () => (
    <div className="farm-switcher-bar" role="tablist" aria-label="Your Farms">
      {plotBarnSummaries.map(
        ({ plot, plotIndex, estate, barn, animalCount, readyCount, growingCount }) => {
          const isActive = plotIndex === activePlotIndex;
          return (
            <button
              key={plot.id}
              id={`barn-switch-tab-${plot.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`farm-plot-tab ${isActive ? 'active' : ''}`}
              onClick={() => onSelectPlotIndex(plotIndex)}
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
                {barn ? (
                  <>
                    <span className="farm-plot-tab-size">
                      {animalCount}/{barn.capacity}
                    </span>
                    <span className="farm-plot-barn-tag" title={barn.name}>
                      <Home size={11} />
                    </span>
                    {readyCount > 0 ? (
                      <span className="farm-plot-badge ready">{readyCount} ready</span>
                    ) : growingCount > 0 ? (
                      <span className="farm-plot-badge">{growingCount}</span>
                    ) : null}
                  </>
                ) : (
                  <span className="farm-plot-tab-size">No barn</span>
                )}
              </span>
            </button>
          );
        }
      )}

      {firstEmptyFarmPlot ? (
        <button
          id="btn-barns-build-more"
          type="button"
          className={`farm-plot-buy-tab ${plots.length % 2 === 0 ? 'buy-tab-full-row' : ''}`}
          onClick={() => onOpenShop('barns', firstEmptyFarmPlot.plotIndex)}
        >
          <Plus size={15} />
          <span>
            Build Barn ({ownedBarns.length}/{plots.length})
          </span>
        </button>
      ) : plots.length < FARM_ESTATES.length ? (
        <button
          id="btn-barns-buy-more-farms"
          type="button"
          className={`farm-plot-buy-tab ${plots.length % 2 === 0 ? 'buy-tab-full-row' : ''}`}
          onClick={() => onOpenShop('farms')}
        >
          <Plus size={15} />
          <span>
            Buy Farm ({plots.length}/{FARM_ESTATES.length})
          </span>
        </button>
      ) : null}
    </div>
  );

  // Locked state (< 3 farms)
  if (!barnsUnlocked) {
    const progressPct = Math.min(100, Math.round((plots.length / BARN_UNLOCK_FARM_COUNT) * 100));
    return (
      <section className="page-section barns-page" aria-label="Your Barns">
        {renderFarmSwitcherBar()}

        <div className="barn-welcome-card">
          <div className="barn-welcome-visual">
            <div className="mimi-avatar-frame barn-welcome-mimi" aria-hidden="true">
              <MimiArtwork variant="portrait" mood="wave" size={56} />
            </div>
            <div className="barn-welcome-art">
              <BarnArtwork barnId="timber_barn" size={64} />
            </div>
          </div>

          <div className="barn-welcome-copy">
            <h2>Barns Unlock at {BARN_UNLOCK_FARM_COUNT} Farms</h2>
            <p>
              <strong>Mimi:</strong> &ldquo;Once we&apos;re tending {BARN_UNLOCK_FARM_COUNT} farms
              together, I&apos;ll hand you the keys to build barns and welcome chickens, goats,
              cows, and horses!&rdquo;
            </p>

            <div className="barn-unlock-progress">
              <div className="barn-unlock-progress-label">
                <span>Farms Owned</span>
                <strong>
                  {plots.length} of {BARN_UNLOCK_FARM_COUNT}
                </strong>
              </div>
              <div className="progress-bar-track">
                <div className="progress-bar-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>

            <button
              id="btn-barn-locked-open-farms"
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => onOpenShop('farms')}
            >
              View Farms in Shop <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Unlocked, but selected farm plot doesn't have a barn yet
  if (!activeEntry || !activeEntry.barn) {
    const targetName = activeEntry?.plot.name || 'This Farm';
    return (
      <section className="page-section barns-page" aria-label="Your Barns">
        {renderFarmSwitcherBar()}
        {renderNextHarvestCountdown()}

        <div className="barn-welcome-card">
          <div className="barn-welcome-visual">
            <div className="barn-welcome-art">
              <BarnArtwork barnId="timber_barn" size={76} />
            </div>
          </div>

          <div className="barn-welcome-copy">
            <h2>No Barn on {targetName} Yet</h2>
            <p>
              <strong>Mimi:</strong> &ldquo;{targetName} is ready for a cozy barn whenever you&apos;d
              like! Build one here to start raising animals for big payouts.&rdquo;
            </p>
            <button
              id="btn-build-barn-selected-farm"
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => onOpenShop('barns', activePlotIndex)}
            >
              <Home size={18} />
              Build a Barn on {targetName}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const { plot: activePlot, barn } = activeEntry;
  const openStalls = Math.max(0, barn.capacity - raisedAnimals.length);
  const nextBarnTier = BARN_CATALOG.find((b) => b.tier === barn.tier + 1) || null;

  return (
    <section className="page-section barns-page" aria-label="Your Barns">
      {renderFarmSwitcherBar()}

      {/* Selected Barn Workspace */}
      <div className="barn-stage-card" aria-label={`${activePlot.name} ${barn.name}`}>
        <div className="barn-stage-header">
          <div className="barn-stage-identity">
            <div className="barn-yard-art-badge barn-stage-art">
              <BarnArtwork barnId={barn.id} size={64} />
            </div>
            <div>
              <h2 className="barn-stage-title">{activePlot.name}</h2>
              <p className="barn-stage-subtitle">
                {barn.name} · <strong>{raisedAnimals.length}</strong> of{' '}
                <strong>{barn.capacity}</strong> stalls used
              </p>
            </div>
          </div>

          <div className="barn-stage-actions">
            <button
              id="btn-barnyard-buy-animals"
              type="button"
              className="btn btn-primary barn-big-btn"
              disabled={openStalls <= 0}
              onClick={() => onOpenShop('animals', activePlotIndex)}
            >
              <Plus size={18} />
              {openStalls > 0 ? 'Buy Animals' : 'Barn Full'}
            </button>
            <button
              id="btn-barnyard-buy-feed"
              type="button"
              className="btn btn-soft barn-big-btn"
              onClick={() => onOpenShop('feed', activePlotIndex)}
            >
              <Wheat size={17} />
              Buy Feed
            </button>
            {nextBarnTier && (
              <button
                id="btn-barnyard-upgrade"
                type="button"
                className="btn btn-soft barn-big-btn"
                onClick={() => onOpenShop('barns', activePlotIndex)}
              >
                <Home size={17} />
                Upgrade Barn
              </button>
            )}
          </div>
        </div>

        {/* Big One-Tap Sell Ready Animals Button */}
        {matureCount > 0 && (
          <div className="harvest-now-bar barn-sell-now-bar">
            <button
              id="btn-sell-all-animals"
              type="button"
              className="btn btn-harvest btn-harvest-hero"
              onClick={() => {
                setInspectedAnimalId(null);
                onSellAllMatureAnimals(activePlotIndex);
              }}
            >
              <Sparkles size={22} />
              <span className="harvest-hero-label">
                Sell Ready {matureCount === 1 ? 'Animal' : `Animals (${matureCount})`}
              </span>
              <span className="harvest-hero-payout">+{formatCurrency(maturePayout)}</span>
            </button>
          </div>
        )}

        {/* Simple Feed Strip (only appears when you own feed and have growing animals to feed) */}
        {ownedFeeds.length > 0 && raisedAnimals.length > matureCount && (
          <div className="barn-simple-feed-bar" aria-label="Feed Your Animals">
            <div className="barn-simple-feed-top">
              <span className="barn-simple-feed-title">
                <Wheat size={16} /> Your Animal Feed
              </span>
              {activeSingleFeed ? (
                <div className="barn-feed-active-banner">
                  <span>
                    Tap any growing animal below to feed it{' '}
                    <strong>{activeSingleFeed.name}</strong>
                  </span>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => setActiveSingleFeedId(null)}
                  >
                    Cancel
                  </button>
                </div>
              ) : untreatedGrowingCount === 0 ? (
                <span className="barn-simple-feed-note">
                  All growing animals in this barn are already fed.
                </span>
              ) : (
                <span className="barn-simple-feed-note">
                  Choose a feed to help animals grow faster
                </span>
              )}
            </div>

            {untreatedGrowingCount > 0 && (
              <div className="barn-simple-feed-buttons">
                {ownedBarnFeeds.map((feed) => {
                  const qty = farm.feedInventory?.[feed.id] || 0;
                  const onCooldown = barnFeedCooldownMs > 0;
                  return (
                    <button
                      key={feed.id}
                      id={`barn-feed-all-${feed.id}`}
                      type="button"
                      className={`barn-feed-choice-btn is-whole-barn ${
                        selectedBarnFeed?.id === feed.id ? 'is-highlighted' : ''
                      }`}
                      disabled={onCooldown}
                      onClick={() => {
                        setActiveSingleFeedId(null);
                        onSelectFeedId(feed.id);
                        onApplyFeed(activePlotIndex, feed.id);
                      }}
                    >
                      <FeedArtwork feedId={feed.id} size={30} />
                      <div className="barn-feed-choice-text">
                        <strong>
                          {feed.name} (×{qty})
                        </strong>
                        <span>
                          {onCooldown
                            ? `Ready in ${formatDuration(barnFeedCooldownMs)}`
                            : `Feed All ${untreatedGrowingCount} Growing · ${feed.speedMultiplier}× Speed`}
                        </span>
                      </div>
                    </button>
                  );
                })}

                {ownedSingleFeeds.map((feed) => {
                  const qty = farm.feedInventory?.[feed.id] || 0;
                  const isActive = activeSingleFeedId === feed.id;
                  return (
                    <button
                      key={feed.id}
                      id={`barn-feed-single-${feed.id}`}
                      type="button"
                      className={`barn-feed-choice-btn ${isActive ? 'is-selected' : ''}`}
                      onClick={() => {
                        onSelectFeedId(feed.id);
                        setActiveSingleFeedId((prev) => (prev === feed.id ? null : feed.id));
                      }}
                    >
                      <FeedArtwork feedId={feed.id} size={30} />
                      <div className="barn-feed-choice-text">
                        <strong>
                          {feed.name} (×{qty})
                        </strong>
                        <span>
                          {isActive
                            ? 'Tap a growing animal below'
                            : `1 Animal · ${feed.speedMultiplier}× Speed`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Next Animal Harvest Countdown Timer */}
        {renderNextHarvestCountdown()}

        {/* Calm Paddock Grid */}
        {raisedAnimals.length === 0 ? (
          <div className="barn-empty-pasture">
            <div className="barn-empty-pasture-inner">
              <BarnArtwork barnId={barn.id} size={64} />
              <h3>This Barn Is Ready for Animals!</h3>
              <p>
                You have <strong>{barn.capacity} open stalls</strong> in {barn.name}. Buy animals in
                the shop and they&apos;ll grow right here until they&apos;re ready to sell.
              </p>
              <button
                id="btn-empty-pasture-buy-animals"
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => onOpenShop('animals', activePlotIndex)}
              >
                <Plus size={18} />
                Buy Your First Animal
              </button>
            </div>
          </div>
        ) : (
          <div className="barn-stalls-grid barn-stalls-spacious" role="list" aria-label="Barn Animals">
            {orderedAnimals.map((animal) => {
              const def = getEffectiveAnimalById(animal.animalId, settings);
              const state = animalStates.get(animal.id);
              if (!def || !state) return null;

              const livePayout = getLiveAnimalSellPayout(animal.animalId, settings, now);
              const pct = Math.round(state.progress * 100);
              const isInspected = inspectedAnimalId === animal.id;
              const isFed = (animal.feedsApplied?.length || 0) >= MAX_FEEDS_PER_ANIMAL;
              const speed = Math.max(1, animal.speedMultiplier || 1);
              const canQuickFeed = Boolean(activeSingleFeed && !state.isMature && !isFed);

              return (
                <button
                  key={animal.id}
                  type="button"
                  role="listitem"
                  className={`barn-stall-card barn-stall-large occupied ${
                    state.isMature ? 'is-mature' : ''
                  } ${isInspected ? 'is-inspected' : ''} ${canQuickFeed ? 'is-feed-target' : ''}`}
                  onClick={() => {
                    if (state.isMature) {
                      setInspectedAnimalId(null);
                      onSellAnimal(activePlotIndex, animal.id);
                    } else if (canQuickFeed && activeSingleFeed) {
                      onApplyFeed(activePlotIndex, activeSingleFeed.id, animal.id);
                    } else {
                      setInspectedAnimalId((prev) => (prev === animal.id ? null : animal.id));
                    }
                  }}
                >
                  {state.isMature ? (
                    <span className="barn-stall-payout-tag barn-payout-large">
                      +{formatCurrency(livePayout.payout)}
                      {livePayout.marketTrend === 'surge' ? ' ↑' : ''}
                    </span>
                  ) : speed > 1 ? (
                    <span className="barn-stall-boost-tag" title="Boosted with animal feed">
                      {speed}× Speed
                    </span>
                  ) : null}

                  <div className="barn-stall-sprite-wrap">
                    <AnimalArtwork
                      animalId={def.id}
                      stage={state.stage}
                      size={64}
                      className={state.isMature ? 'mature-bounce' : ''}
                    />
                  </div>

                  <span className="barn-stall-name barn-name-large">{def.name}</span>

                  {state.isMature ? (
                    <span className="barn-stall-ready-cta">Sell Now</span>
                  ) : canQuickFeed ? (
                    <span className="barn-stall-feed-hint">Tap to Feed</span>
                  ) : (
                    <div className="barn-stall-progress">
                      <div className="barn-stall-bar-track barn-bar-thick">
                        <div
                          className="barn-stall-bar-fill"
                          style={{ width: `${Math.max(5, pct)}%` }}
                        />
                      </div>
                      {farm.preferences.showTimers && (
                        <span className="barn-stall-timer barn-timer-large">
                          <Clock size={12} /> {formatDuration(state.remainingMs)} left
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}

            {/* Single calm "+ Add Animal" card instead of repeating dozens of empty boxes */}
            {openStalls > 0 && (
              <button
                id="btn-stall-add-animal"
                type="button"
                role="listitem"
                className="barn-stall-card barn-stall-large empty"
                onClick={() => onOpenShop('animals', activePlotIndex)}
              >
                <span className="barn-stall-plus barn-plus-large">
                  <Plus size={22} />
                </span>
                <span className="barn-add-animal-title">Add Animal</span>
                <span className="barn-add-animal-sub">
                  {openStalls} open {openStalls === 1 ? 'stall' : 'stalls'}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Calm Animal Details Card (when tapping a growing animal) */}
        {inspectedAnimal && (() => {
          const def = getEffectiveAnimalById(inspectedAnimal.animalId, settings);
          const state = animalStates.get(inspectedAnimal.id);
          if (!def || !state) return null;
          const livePayout = getLiveAnimalSellPayout(inspectedAnimal.animalId, settings, now);
          const alreadyFed = (inspectedAnimal.feedsApplied?.length || 0) >= MAX_FEEDS_PER_ANIMAL;
          const speed = Math.max(1, inspectedAnimal.speedMultiplier || 1);

          return (
            <div
              className="crop-inspector-card barn-animal-inspector barn-detail-card"
              role="region"
              aria-label="Animal Details"
            >
              <div className="inspector-header">
                <div className="inspector-title-group">
                  <AnimalArtwork animalId={def.id} stage={state.stage} size={56} />
                  <div>
                    <h3>{def.name}</h3>
                    <p className="barn-detail-status">
                      {Math.round(state.progress * 100)}% grown ·{' '}
                      <strong>{formatDuration(state.remainingMs)} left</strong>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setInspectedAnimalId(null)}
                  aria-label="Close animal details"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="barn-detail-summary">
                <div className="barn-detail-pill">
                  <span className="label">Sells For When Grown</span>
                  <strong>{formatCurrency(livePayout.payout)}</strong>
                </div>
                <div className="barn-detail-pill">
                  <span className="label">Growth Speed</span>
                  <strong>{alreadyFed ? `${speed}× (Fed)` : 'Normal (Not fed yet)'}</strong>
                </div>
              </div>

              {!state.isMature && (
                <div className="inspector-feed-row">
                  {alreadyFed ? (
                    <span className="barn-inspector-note">
                      This {def.name} is already enjoying {speed}× faster growth from its feed.
                    </span>
                  ) : ownedSingleFeeds.length > 0 ? (
                    <div className="inspector-feed-buttons">
                      <span className="inspector-feed-label">
                        <Wheat size={15} /> Give Feed:
                      </span>
                      {ownedSingleFeeds.map((feed) => (
                        <button
                          key={feed.id}
                          type="button"
                          className="btn btn-primary barn-big-btn"
                          onClick={() =>
                            onApplyFeed(activePlotIndex, feed.id, inspectedAnimal.id)
                          }
                        >
                          <FeedArtwork feedId={feed.id} size={20} />
                          {feed.name} ({feed.speedMultiplier}× · ×
                          {farm.feedInventory?.[feed.id] || 0})
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="inspector-feed-buttons">
                      <span className="barn-inspector-note">
                        Want {def.name} to grow faster?
                      </span>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => onOpenShop('feed', activePlotIndex)}
                      >
                        <Wheat size={14} /> Buy Feed in Shop
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="inspector-actions">
                <span className="barn-inspector-note">
                  Tap <strong>Sell Now</strong> once {def.name} finishes growing.
                </span>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={() => {
                    onReleaseAnimal(activePlotIndex, inspectedAnimal.id);
                    setInspectedAnimalId(null);
                  }}
                >
                  <Trash2 size={14} />
                  Remove Early ($0)
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    </section>
  );
};
