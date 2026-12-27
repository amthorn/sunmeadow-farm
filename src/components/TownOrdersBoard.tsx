import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Gift,
  RefreshCw,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  CHEMICAL_CATALOG,
  FEED_CATALOG,
  formatCurrency,
  getEffectiveAnimalById,
  getEffectiveSeedById,
} from '../game/catalog';
import {
  ensureTownOrders,
  getVillagePerkBonuses,
  isOrderReadyToDeliver,
  TOWN_NEIGHBORS_BY_ID,
  VILLAGE_PERKS,
} from '../game/townOrders';
import { GlobalGameSettings, PlayerFarm } from '../game/types';
import { AnimalArtwork, MimiArtwork, PlantArtwork } from './PlantArtwork';

interface TownOrdersBoardProps {
  farm: PlayerFarm;
  settings: GlobalGameSettings;
  onDeliverOrder: (orderId: string) => void;
  onSkipOrder: (orderId: string) => void;
  onGoToSeed: (seedId: string, hasInBag: boolean) => void;
  onGoToAnimal: () => void;
}

export const TownOrdersBoard: React.FC<TownOrdersBoardProps> = ({
  farm,
  settings,
  onDeliverOrder,
  onSkipOrder,
  onGoToSeed,
  onGoToAnimal,
}) => {
  const [showAllPerks, setShowAllPerks] = useState(false);

  const townOrders = useMemo(() => ensureTownOrders(farm, settings), [farm, settings]);
  const perkBonuses = useMemo(() => getVillagePerkBonuses(farm), [farm]);
  const readyCount = useMemo(
    () => townOrders.orders.filter(isOrderReadyToDeliver).length,
    [townOrders.orders]
  );

  const unlockedPerks = VILLAGE_PERKS.filter((p) => perkBonuses.stars >= p.requiredStars);
  const nextPerk = VILLAGE_PERKS.find((p) => perkBonuses.stars < p.requiredStars) || null;

  const mimiNote =
    readyCount > 0
      ? `Wonderful work! ${
          readyCount === 1 ? 'A neighbor’s basket is' : `${readyCount} neighbor baskets are`
        } packed and ready to deliver for bonus coins and Village Stars!`
      : 'Our valley neighbors love fresh harvests! Keep farming as usual — matching crops and animals count automatically, and you can skip any order anytime.';

  return (
    <section className="page-section orders-page" aria-label="Village Delivery Board">
      {/* Top Village Friendship & Perks Banner */}
      <div className="orders-hero-card">
        <div className="orders-hero-top">
          <div className="orders-hero-title-group">
            <span className="orders-board-icon" aria-hidden="true">
              <ClipboardList size={24} />
            </span>
            <div>
              <h1 className="page-title">Town Orders</h1>
              <p className="page-subtitle">
                Fill friendly requests from neighbors at your own pace — no timers, no penalties,
                just bonus coins and permanent Village Perks!
              </p>
            </div>
          </div>

          <div className="orders-stats-row">
            <span className="orders-star-pill">
              <Star size={16} /> <strong>{townOrders.stars}</strong> Village Stars
            </span>
            <span className="orders-done-pill">
              <CheckCircle2 size={15} /> {townOrders.completedCount} Delivered
            </span>
          </div>
        </div>

        <div className="mimi-adventure-note orders-mimi-note">
          <div className="mimi-adventure-sprite" aria-hidden="true">
            <MimiArtwork
              variant="full"
              mood={readyCount > 0 ? 'cheer' : 'happy'}
              size={60}
            />
          </div>
          <div className="mimi-adventure-quote">
            <span className="mimi-speaker-tag">Mimi</span>
            <p>&ldquo;{mimiNote}&rdquo;</p>
          </div>
        </div>

        {/* Next Perk Progress + Toggle for All 5 Village Perks */}
        <div className="orders-perks-summary">
          <div className="orders-perks-summary-row">
            <div className="orders-next-perk-copy">
              {nextPerk ? (
                <>
                  <span className="orders-perk-eyebrow">
                    Next Village Perk ({perkBonuses.stars} / {nextPerk.requiredStars} Stars)
                  </span>
                  <strong>{nextPerk.title}:</strong> {nextPerk.description}
                </>
              ) : (
                <>
                  <span className="orders-perk-eyebrow">All 5 Village Perks Unlocked!</span>
                  <strong>Pillar of Mimi&apos;s Valley:</strong> All permanent valley bonuses are
                  active on every farm!
                </>
              )}
            </div>

            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => setShowAllPerks((prev) => !prev)}
            >
              {showAllPerks ? (
                <>
                  Hide Perks <ChevronUp size={15} />
                </>
              ) : (
                <>
                  Village Perks ({unlockedPerks.length}/{VILLAGE_PERKS.length}){' '}
                  <ChevronDown size={15} />
                </>
              )}
            </button>
          </div>

          {nextPerk && (
            <div className="progress-bar-track orders-perk-track">
              <div
                className="progress-bar-fill"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((perkBonuses.stars / Math.max(1, nextPerk.requiredStars)) * 100)
                  )}%`,
                }}
              />
            </div>
          )}

          {showAllPerks && (
            <div className="orders-perks-list">
              {VILLAGE_PERKS.map((perk) => {
                const isUnlocked = perkBonuses.stars >= perk.requiredStars;
                return (
                  <div
                    key={perk.id}
                    className={`orders-perk-item ${isUnlocked ? 'is-unlocked' : ''}`}
                  >
                    <span className="orders-perk-stars">
                      {isUnlocked ? <CheckCircle2 size={16} /> : <Star size={15} />}
                      {perk.requiredStars}★
                    </span>
                    <div className="orders-perk-body">
                      <strong>{perk.title}</strong>
                      <span>{perk.description}</span>
                    </div>
                    <span className="orders-perk-status">
                      {isUnlocked ? 'Active' : `${perk.requiredStars - perkBonuses.stars} more ★`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Active Neighbor Orders Grid (3 calm, spacious cards) */}
      <div className="orders-grid">
        {townOrders.orders.map((order) => {
          const neighbor = TOWN_NEIGHBORS_BY_ID.get(order.neighborId);
          const ready = isOrderReadyToDeliver(order);
          const bonusItemName =
            order.rewardItemKind === 'chemical'
              ? CHEMICAL_CATALOG.find((c) => c.id === order.rewardItemId)?.name
              : order.rewardItemKind === 'feed'
              ? FEED_CATALOG.find((f) => f.id === order.rewardItemId)?.name
              : undefined;

          return (
            <article
              key={order.id}
              className={`order-card ${ready ? 'is-ready' : ''}`}
            >
              <div className="order-card-header">
                <div className="order-neighbor-row">
                  <span
                    className="order-neighbor-avatar"
                    style={{
                      backgroundColor: neighbor?.badgeBg || '#FCE2BE',
                      color: neighbor?.accentColor || '#6B3E0A',
                      borderColor: neighbor?.accentColor || '#6B3E0A',
                    }}
                    aria-hidden="true"
                  >
                    {neighbor?.initials || 'VN'}
                  </span>
                  <div>
                    <div className="order-neighbor-name">
                      {neighbor?.name || 'Village Neighbor'}
                    </div>
                    <div className="order-neighbor-shop">
                      {neighbor?.shopName || 'Sunmeadow Village'}
                    </div>
                  </div>
                </div>

                <span className="order-star-reward">
                  <Star size={14} /> +{order.rewardStars}
                </span>
              </div>

              <h2 className="order-title">{order.title}</h2>
              <p className="order-quote">&ldquo;{order.quote}&rdquo;</p>

              <div className="order-reqs-list">
                {order.requirements.map((req) => {
                  const isCrop = req.kind === 'crop';
                  const seed = isCrop ? getEffectiveSeedById(req.itemId, settings) : undefined;
                  const animal = !isCrop
                    ? getEffectiveAnimalById(req.itemId, settings)
                    : undefined;
                  const itemName = seed?.name || animal?.name || req.itemId;
                  const done = req.current >= req.target;
                  const pct = Math.min(
                    100,
                    Math.round((req.current / Math.max(1, req.target)) * 100)
                  );
                  const seedsInBag = isCrop ? farm.seedInventory[req.itemId] || 0 : 0;

                  return (
                    <div
                      key={`${req.kind}_${req.itemId}`}
                      className={`order-req-row ${done ? 'is-done' : ''}`}
                    >
                      <div className="order-req-art" aria-hidden="true">
                        {isCrop ? (
                          <PlantArtwork seedId={req.itemId} stage="mature" size={42} />
                        ) : (
                          <AnimalArtwork animalId={req.itemId} stage="mature" size={42} />
                        )}
                      </div>

                      <div className="order-req-body">
                        <div className="order-req-top">
                          <span className="order-req-label">
                            {isCrop ? 'Harvest' : 'Sell Mature'}{' '}
                            <strong>{itemName}</strong>
                          </span>
                          <span className="order-req-count">
                            {done ? (
                              <>
                                <CheckCircle2 size={14} /> {req.target}/{req.target}
                              </>
                            ) : (
                              `${req.current} / ${req.target}`
                            )}
                          </span>
                        </div>

                        <div className="progress-bar-track order-req-track">
                          <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                        </div>

                        {!done && (
                          <div className="order-req-action">
                            {isCrop ? (
                              <button
                                type="button"
                                className="order-quick-link"
                                onClick={() => onGoToSeed(req.itemId, seedsInBag > 0)}
                              >
                                {seedsInBag > 0
                                  ? `Plant ${itemName} (${seedsInBag} in bag)`
                                  : `Buy ${itemName} Seeds`}{' '}
                                <ArrowRight size={13} />
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="order-quick-link"
                                onClick={onGoToAnimal}
                              >
                                Go to Animal Shop <ArrowRight size={13} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="order-reward-strip">
                <span className="order-reward-label">
                  <Gift size={15} /> Delivery Bonus:
                </span>
                <div className="order-reward-values">
                  <span className="order-reward-cash">+{formatCurrency(order.rewardMoney)}</span>
                  {bonusItemName && order.rewardItemQty && (
                    <span className="order-reward-item">
                      +{order.rewardItemQty}× {bonusItemName}
                    </span>
                  )}
                </div>
              </div>

              <div className="order-card-footer">
                {ready ? (
                  <button
                    id={`btn-deliver-order-${order.id}`}
                    type="button"
                    className="btn btn-harvest order-deliver-btn"
                    onClick={() => onDeliverOrder(order.id)}
                  >
                    <Sparkles size={17} /> Deliver &amp; Claim {formatCurrency(order.rewardMoney)}
                  </button>
                ) : (
                  <>
                    <span className="order-auto-note">
                      Tracks automatically when you harvest or sell
                    </span>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm order-skip-btn"
                      onClick={() => onSkipOrder(order.id)}
                      title="Swap this request for a different neighbor order (free)"
                    >
                      <RefreshCw size={14} /> Skip Order
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
