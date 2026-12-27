import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Home,
  Plus,
  Sparkles,
  Trash2,
  Wheat,
  X,
  Zap,
} from 'lucide-react';
import {
  ANIMAL_CATALOG,
  areBarnsUnlocked,
  BARN_CATALOG,
  BARN_UNLOCK_FARM_COUNT,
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
  selectedFeedId: string;
  onSelectFeedId: (feedId: string) => void;
  onApplyFeed: (plotIndex: number, feedId: string, animalInstanceId?: string) => void;
  onSellAnimal: (plotIndex: number, animalInstanceId: string) => void;
  onSellAllMatureAnimals: (plotIndex: number) => void;
  onReleaseAnimal: (plotIndex: number, animalInstanceId: string) => void;
  onSwitchFarm: (plotIndex: number) => void;
  onOpenShop: (subTab: ShopSubTab) => void;
}

export const BarnYard: React.FC<BarnYardProps> = ({
  farm,
  settings,
  now,
  selectedFeedId,
  onSelectFeedId,
  onApplyFeed,
  onSellAnimal,
  onSellAllMatureAnimals,
  onReleaseAnimal,
  onSwitchFarm,
  onOpenShop,
}) => {
  const [inspectedAnimalId, setInspectedAnimalId] = useState<string | null>(null);
  const [feedModeActive, setFeedModeActive] = useState(false);

  const plots = farm.farmPlots || [];
  const activeIdx = farm.activeFarmIndex || 0;
  const activePlot = plots[activeIdx] || plots[0];
  const barnsUnlocked = areBarnsUnlocked(farm);
  const ownedBarns = useMemo(() => getOwnedBarnPlots(farm), [farm]);
  const barn = getBarnById(activePlot?.barnId);
  const raisedAnimals = activePlot?.raisedAnimals || [];

  const effectiveFeeds = useMemo(() => getEffectiveFeeds(settings), [settings]);
  const ownedFeeds = useMemo(
    () => effectiveFeeds.filter((f) => (farm.feedInventory?.[f.id] || 0) > 0),
    [effectiveFeeds, farm.feedInventory]
  );
  const ownedSingleFeeds = useMemo(
    () => ownedFeeds.filter((f) => !f.appliesToAll),
    [ownedFeeds]
  );
  const selectedFeed = useMemo(
    () =>
      effectiveFeeds.find((f) => f.id === selectedFeedId) ||
      ownedFeeds[0] ||
      effectiveFeeds[0],
    [effectiveFeeds, ownedFeeds, selectedFeedId]
  );
  const selectedFeedOwned = selectedFeed ? farm.feedInventory?.[selectedFeed.id] || 0 : 0;
  const barnFeedCooldownMs = getBarnFeedCooldownRemainingMs(farm, now);

  const animalStates = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getAnimalGrowthState>>();
    for (const animal of raisedAnimals) {
      map.set(animal.id, getAnimalGrowthState(animal, settings, now));
    }
    return map;
  }, [raisedAnimals, settings, now]);

  const { matureCount, maturePayout, untreatedGrowingCount } = useMemo(() => {
    let count = 0;
    let payout = 0;
    let untreated = 0;
    for (const animal of raisedAnimals) {
      const st = animalStates.get(animal.id);
      if (st?.isMature) {
        count++;
        payout += getLiveAnimalSellPayout(animal.animalId, farm, settings, now).payout;
      } else if ((animal.feedsApplied?.length || 0) < MAX_FEEDS_PER_ANIMAL) {
        untreated++;
      }
    }
    return { matureCount: count, maturePayout: payout, untreatedGrowingCount: untreated };
  }, [raisedAnimals, animalStates, farm, settings, now]);

  const inspectedAnimal: RaisedAnimal | null = useMemo(
    () => raisedAnimals.find((a) => a.id === inspectedAnimalId) || null,
    [raisedAnimals, inspectedAnimalId]
  );

  const nextBarnTier = barn
    ? BARN_CATALOG.find((b) => b.tier === barn.tier + 1) || null
    : null;

  const supportedAnimalsLabel = useMemo(() => {
    if (!barn) return '';
    const supported = ANIMAL_CATALOG.filter((a) => a.minBarnTier <= barn.tier).map(
      (a) => a.name
    );
    if (barn.tier === 4) return 'All livestock tiers (Tier 1–4)';
    return `Tier 1–${barn.tier} (${supported.slice(-3).join(', ')} & smaller)`;
  }, [barn]);

  // Locked state (< 3 farms)
  if (!barnsUnlocked) {
    return (
      <section className="barn-locked-card" aria-label="Barns Locked">
        <div className="barn-locked-left">
          <div className="mimi-avatar-frame" aria-hidden="true">
            <MimiArtwork variant="portrait" mood="wave" size={40} />
          </div>
          <div>
            <h3>Mimi&apos;s Old Barns Unlock at {BARN_UNLOCK_FARM_COUNT} Farms</h3>
            <p>
              &ldquo;Once we&apos;re tending {BARN_UNLOCK_FARM_COUNT} farms together ({plots.length}/
              {BARN_UNLOCK_FARM_COUNT} so far), dear, I&apos;ll hand you the keys to build barns
              and welcome hens, goats, cows, and horses!&rdquo;
            </p>
          </div>
        </div>
        <button
          id="btn-barn-locked-open-farms"
          type="button"
          className="btn btn-soft btn-sm"
          onClick={() => onOpenShop('farms')}
        >
          View Farms ({plots.length}/{BARN_UNLOCK_FARM_COUNT}) <ArrowRight size={14} />
        </button>
      </section>
    );
  }

  // Unlocked, but this farm plot doesn't have a barn yet
  if (!barn) {
    return (
      <section className="barn-empty-cta-card" aria-label="Build a Barn">
        <div className="barn-empty-cta-left">
          <div className="barn-empty-art-preview">
            <BarnArtwork barnId="timber_barn" size={52} />
          </div>
          <div>
            <h3>No Barn on {farm.farmName} Yet</h3>
            <p>
              <strong>Mimi:</strong> &ldquo;This estate is all set for a cozy barn whenever
              you&apos;re ready, dear! Bigger barns hold more stalls and welcome heavier livestock
              like Dairy Cows and Shire Horses.&rdquo;
            </p>
            {ownedBarns.length > 0 && (
              <div className="barn-other-farms-row">
                <span>Your existing barns:</span>
                {ownedBarns.map((entry) => (
                  <button
                    key={entry.plot.id}
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => onSwitchFarm(entry.plotIndex)}
                  >
                    <Home size={13} />
                    {entry.plot.name} ({entry.plot.raisedAnimals?.length || 0}/
                    {entry.barn.capacity})
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <button
          id="btn-build-barn-on-farm"
          type="button"
          className="btn btn-primary"
          onClick={() => onOpenShop('barns')}
        >
          <Home size={16} />
          Buy a Barn
        </button>
      </section>
    );
  }

  const openStalls = Math.max(0, barn.capacity - raisedAnimals.length);
  const isSingleFeedTapActive =
    feedModeActive &&
    Boolean(selectedFeed && !selectedFeed.appliesToAll && selectedFeedOwned > 0);

  return (
    <section className="barn-yard-panel" aria-label={`${barn.name} Livestock Yard`}>
      <div className="barn-yard-header">
        <div className="barn-yard-identity">
          <div className="barn-yard-art-badge">
            <BarnArtwork barnId={barn.id} size={58} />
            <span className="barn-tier-chip">T{barn.tier}</span>
          </div>
          <div>
            <div className="barn-yard-title-row">
              <h2>{barn.name}</h2>
              <span className="barn-capacity-pill">
                {raisedAnimals.length} / {barn.capacity} Stalls
              </span>
            </div>
            <p className="barn-yard-subtitle">
              {supportedAnimalsLabel}
              {matureCount > 0 ? ` · ${matureCount} ready to sell!` : ''}
            </p>
          </div>
        </div>

        <div className="barn-yard-actions">
          <button
            id="btn-barnyard-buy-animals"
            type="button"
            className="btn btn-primary btn-sm"
            disabled={openStalls <= 0}
            onClick={() => onOpenShop('animals')}
          >
            <Plus size={15} />
            {openStalls > 0 ? `Buy Animals (${openStalls} open)` : 'Barn Full'}
          </button>
          <button
            id="btn-barnyard-buy-feed"
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => onOpenShop('feed')}
          >
            <Wheat size={14} />
            Buy Feed
          </button>
          {nextBarnTier && (
            <button
              id="btn-barnyard-upgrade"
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => onOpenShop('barns')}
            >
              <Home size={14} />
              Upgrade Barn
            </button>
          )}
        </div>
      </div>

      {/* Barn Animal Feed Tray */}
      <div className="barn-feed-tray" aria-label="Animal Feed Tray">
        <div className="barn-feed-tray-header">
          <span className="barn-feed-tray-title">
            <Wheat size={14} /> Animal Feed
          </span>
          {isSingleFeedTapActive ? (
            <span className="barn-feed-mode-hint active">
              Tap any growing animal to give {selectedFeed.name} ({selectedFeed.speedMultiplier}×)
            </span>
          ) : ownedFeeds.length > 0 ? (
            <span className="barn-feed-mode-hint">
              Pick feed to boost growing animals (max {MAX_FEEDS_PER_ANIMAL} per animal)
            </span>
          ) : (
            <span className="barn-feed-mode-hint">
              Stock feed in the Shop to speed up livestock growth just like plant tonics
            </span>
          )}
        </div>

        <div className="barn-feed-tray-row">
          {ownedFeeds.length > 0 ? (
            <>
              <div className="barn-feed-pills">
                {ownedFeeds.map((feed) => {
                  const qty = farm.feedInventory?.[feed.id] || 0;
                  const isSelected = selectedFeed?.id === feed.id;
                  return (
                    <button
                      key={feed.id}
                      id={`barn-feed-pill-${feed.id}`}
                      type="button"
                      className={`tray-pill ${isSelected ? 'selected' : ''}`}
                      onClick={() => {
                        onSelectFeedId(feed.id);
                        if (!feed.appliesToAll) {
                          setFeedModeActive((prev) => (isSelected ? !prev : true));
                        } else {
                          setFeedModeActive(false);
                        }
                      }}
                    >
                      <FeedArtwork feedId={feed.id} size={28} />
                      <div className="tray-pill-text">
                        <span className="tray-pill-name">{feed.name}</span>
                        <span className="tray-pill-meta">
                          {feed.speedMultiplier}× · {feed.appliesToAll ? 'All Barn' : '1 Animal'}
                        </span>
                      </div>
                      <span className="tray-count">×{qty}</span>
                    </button>
                  );
                })}
              </div>

              {selectedFeed && selectedFeedOwned > 0 && (
                <div className="barn-feed-action-wrap">
                  {selectedFeed.appliesToAll ? (
                    <button
                      id="btn-barn-feed-all"
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={untreatedGrowingCount === 0 || barnFeedCooldownMs > 0}
                      onClick={() => onApplyFeed(activeIdx, selectedFeed.id)}
                    >
                      <Zap size={14} />
                      {barnFeedCooldownMs > 0
                        ? `Cooldown (${formatDuration(barnFeedCooldownMs)})`
                        : `Feed All Growing (${untreatedGrowingCount})`}
                    </button>
                  ) : (
                    <button
                      id="btn-barn-toggle-feed-mode"
                      type="button"
                      className={`btn btn-sm ${isSingleFeedTapActive ? 'btn-harvest' : 'btn-soft'}`}
                      disabled={untreatedGrowingCount === 0}
                      onClick={() => setFeedModeActive((v) => !v)}
                    >
                      <Wheat size={14} />
                      {isSingleFeedTapActive
                        ? `Tap Stall to Feed (Done)`
                        : `Feed Mode (${untreatedGrowingCount} ready)`}
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => onOpenShop('feed')}
            >
              <Wheat size={14} />
              Stock Animal Feed in Shop <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Prominent Sell All Mature Animals Bar */}
      {matureCount > 0 && (
        <div className="harvest-now-bar barn-sell-now-bar">
          <button
            id="btn-sell-all-animals"
            type="button"
            className="btn btn-harvest btn-harvest-hero"
            onClick={() => {
              setInspectedAnimalId(null);
              onSellAllMatureAnimals(activeIdx);
            }}
          >
            <Sparkles size={20} />
            <span className="harvest-hero-label">
              Sell Mature Animals ({matureCount})
            </span>
            <span className="harvest-hero-payout">+{formatCurrency(maturePayout)}</span>
          </button>
        </div>
      )}

      {/* Barn Paddock Stall Grid */}
      <div className="barn-stalls-grid" role="list" aria-label="Barn Stalls">
        {raisedAnimals.map((animal) => {
          const def = getEffectiveAnimalById(animal.animalId, settings);
          const state = animalStates.get(animal.id);
          if (!def || !state) return null;

          const livePayout = getLiveAnimalSellPayout(animal.animalId, farm, settings, now);
          const pct = Math.round(state.progress * 100);
          const isInspected = inspectedAnimalId === animal.id;
          const isFed = (animal.feedsApplied?.length || 0) >= MAX_FEEDS_PER_ANIMAL;
          const speed = Math.max(1, animal.speedMultiplier || 1);
          const canQuickFeed = isSingleFeedTapActive && !state.isMature && !isFed;

          return (
            <button
              key={animal.id}
              type="button"
              role="listitem"
              className={`barn-stall-card occupied ${state.isMature ? 'is-mature' : ''} ${
                isInspected ? 'is-inspected' : ''
              } ${canQuickFeed ? 'is-feed-target' : ''}`}
              onClick={() => {
                if (state.isMature) {
                  setInspectedAnimalId(null);
                  onSellAnimal(activeIdx, animal.id);
                } else if (canQuickFeed && selectedFeed) {
                  onApplyFeed(activeIdx, selectedFeed.id, animal.id);
                } else {
                  setInspectedAnimalId((prev) => (prev === animal.id ? null : animal.id));
                }
              }}
            >
              {state.isMature ? (
                <span className="barn-stall-payout-tag">
                  +{formatCurrency(livePayout.payout)}
                  {livePayout.marketTrend === 'surge'
                    ? ' ↑'
                    : livePayout.marketTrend === 'oversupplied'
                      ? ' ↓'
                      : ''}
                </span>
              ) : speed > 1 ? (
                <span className="barn-stall-boost-tag" title="Boosted with animal feed">
                  ⚡ {speed}×
                </span>
              ) : null}

              <div className="barn-stall-sprite-wrap">
                <AnimalArtwork
                  animalId={def.id}
                  stage={state.stage}
                  size={54}
                  className={state.isMature ? 'mature-bounce' : ''}
                />
              </div>

              <span className="barn-stall-name">{def.name}</span>

              {state.isMature ? (
                <span className="barn-stall-ready-hint">Tap to Sell</span>
              ) : canQuickFeed ? (
                <span className="barn-stall-feed-hint">Tap to Feed</span>
              ) : (
                <div className="barn-stall-progress">
                  <div className="barn-stall-bar-track">
                    <div
                      className="barn-stall-bar-fill"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  {farm.preferences.showTimers && (
                    <span className="barn-stall-timer">
                      <Clock size={10} /> {formatDuration(state.remainingMs)}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}

        {Array.from({ length: openStalls }).map((_, idx) => (
          <button
            key={`empty-stall-${idx}`}
            type="button"
            role="listitem"
            className="barn-stall-card empty"
            onClick={() => onOpenShop('animals')}
            title="Buy an animal for this stall"
          >
            <span className="barn-stall-plus">
              <Plus size={18} />
            </span>
            <span className="barn-stall-empty-label">Open Stall</span>
          </button>
        ))}
      </div>

      {/* Immature Animal Inspector */}
      {inspectedAnimal && (() => {
        const def = getEffectiveAnimalById(inspectedAnimal.animalId, settings);
        const state = animalStates.get(inspectedAnimal.id);
        if (!def || !state) return null;
        const livePayout = getLiveAnimalSellPayout(inspectedAnimal.animalId, farm, settings, now);
        const alreadyFed = (inspectedAnimal.feedsApplied?.length || 0) >= MAX_FEEDS_PER_ANIMAL;
        const speed = Math.max(1, inspectedAnimal.speedMultiplier || 1);

        return (
          <div className="crop-inspector-card barn-animal-inspector" role="region" aria-label="Animal Inspector">
            <div className="inspector-header">
              <div className="inspector-title-group">
                <AnimalArtwork animalId={def.id} stage={state.stage} size={50} />
                <div>
                  <h3>{def.name}</h3>
                  <p>
                    Stage: {state.stage === 'baby' ? 'Young' : 'Growing'} ·{' '}
                    {Math.round(state.progress * 100)}% mature ·{' '}
                    {formatDuration(state.remainingMs)} left
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setInspectedAnimalId(null)}
                aria-label="Close animal inspector"
              >
                <X size={18} />
              </button>
            </div>

            <div className="inspector-stats">
              <div>
                <span className="label">Current Market Value</span>
                <strong>
                  {formatCurrency(livePayout.payout)} ({livePayout.marketPct}%)
                </strong>
              </div>
              <div>
                <span className="label">Growth Speed</span>
                <strong>
                  {speed}× ({alreadyFed ? 'Fed 1/1' : '0/1 Feed'})
                </strong>
              </div>
              <div>
                <span className="label">Required Barn</span>
                <strong>Tier {def.minBarnTier}+</strong>
              </div>
              <div>
                <span className="label">Early Release</span>
                <strong className="text-danger">$0 (immature)</strong>
              </div>
            </div>

            {!state.isMature && (
              <div className="inspector-feed-row">
                {alreadyFed ? (
                  <span className="barn-inspector-note">
                    Feed cap reached (1/1 feed applied — {speed}× growth speed active).
                  </span>
                ) : ownedSingleFeeds.length > 0 ? (
                  <div className="inspector-feed-buttons">
                    <span className="inspector-feed-label">
                      <Wheat size={13} /> Give Feed:
                    </span>
                    {ownedSingleFeeds.map((feed) => (
                      <button
                        key={feed.id}
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onApplyFeed(activeIdx, feed.id, inspectedAnimal.id)}
                      >
                        <FeedArtwork feedId={feed.id} size={18} />
                        {feed.name} ({feed.speedMultiplier}× · ×{farm.feedInventory?.[feed.id] || 0})
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="barn-inspector-note">
                    Buy single-animal or barn-wide feed in <strong>Shop → Feed</strong> to speed up{' '}
                    {def.name}.
                  </span>
                )}
              </div>
            )}

            <div className="inspector-actions">
              <span className="barn-inspector-note">
                Wait until full maturity to sell {def.name} at live market price ({livePayout.marketPct}%).
              </span>
              <button
                type="button"
                className="btn btn-danger-outline btn-sm"
                onClick={() => {
                  onReleaseAnimal(activeIdx, inspectedAnimal.id);
                  setInspectedAnimalId(null);
                }}
              >
                <Trash2 size={14} />
                Release Early ($0)
              </button>
            </div>
          </div>
        );
      })()}
    </section>
  );
};
