import React, { useEffect, useState } from 'react';
import {
  Compass,
  FlaskConical,
  Heart,
  Home,
  Layers,
  MapPin,
  Sparkles,
  Sprout,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  ANIMAL_CATALOG,
  BARN_CATALOG,
  BARN_UNLOCK_FARM_COUNT,
  FARM_ESTATES,
  formatCurrency,
  MARKET_CYCLE_MS,
  MAX_TONICS_PER_CROP,
  SEED_CATALOG,
  SOIL_FULL_RECOVERY_MS,
  SOIL_HARVEST_FATIGUE_MS,
} from '../game/catalog';
import { MimiMood } from '../game/pixelSprites';
import { MimiArtwork } from './PlantArtwork';

interface GameGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GuideSection = 'all' | 'farming' | 'soil-tonics' | 'market' | 'estates-barns' | 'adventures';

const GUIDE_TABS: { id: GuideSection; label: string }[] = [
  { id: 'all', label: 'All Topics' },
  { id: 'farming', label: 'Farming' },
  { id: 'soil-tonics', label: 'Soil & Tonics' },
  { id: 'market', label: 'Market' },
  { id: 'estates-barns', label: 'Farms & Barns' },
  { id: 'adventures', label: 'Achievements' },
];

const MIMI_SECTION_NOTES: Record<
  Exclude<GuideSection, 'all'>,
  { mood: MimiMood; quote: string }
> = {
  farming: {
    mood: 'happy',
    quote:
      'My knees sure are grateful for your Plant All button! Just be sure to gather ripe crops within 24 hours so nothing goes to waste.',
  },
  'soil-tonics': {
    mood: 'guide',
    quote:
      'Healthy soil is the secret to a happy garden! Let tired rows rest a bit, toss on some compost, or splash on one of my herbal tonics.',
  },
  market: {
    mood: 'cheer',
    quote:
      'Keep an eye on the village chalkboard! Whenever folks are craving a crop or critter, they’ll happily pay a sweet bonus for it.',
  },
  'estates-barns': {
    mood: 'wave',
    quote:
      'These 10 estates have been in my heart for years — and once we’ve got 3 farms thriving together, we can open the old barns and bring animals back!',
  },
  adventures: {
    mood: 'cheer',
    quote:
      'Every morning I jot down 4 little chores for us — and every big milestone you reach across the valley earns a prize in the Achievements page!',
  },
};

export const GameGuideModal: React.FC<GameGuideModalProps> = ({ isOpen, onClose }) => {
  const [section, setSection] = useState<GuideSection>('all');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const starterSeedCount = SEED_CATALOG.filter((s) => !(s.unlockCost && s.unlockCost > 0)).length;
  const lockedSeedCount = SEED_CATALOG.length - starterSeedCount;
  const marketCycleMins = Math.round(MARKET_CYCLE_MS / 60000);
  const soilRecoveryMins = Math.round(SOIL_FULL_RECOVERY_MS / 60000);
  const soilFatigueMins = Math.round(SOIL_HARVEST_FATIGUE_MS / 60000);

  const show = (target: Exclude<GuideSection, 'all'>) => section === 'all' || section === target;

  return (
    <div
      className="guide-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        id="game-guide-modal"
        className="guide-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-modal-title"
      >
        <div className="guide-modal-header">
          <div className="guide-header-title">
            <span className="guide-header-icon guide-header-mimi" aria-hidden="true">
              <MimiArtwork variant="portrait" mood="guide" size={38} />
            </span>
            <div>
              <h2 id="guide-modal-title">Mimi&apos;s Farm Guide</h2>
              <p>Mimi&apos;s handwritten almanac for restoring all {FARM_ESTATES.length} valley estates together.</p>
            </div>
          </div>
          <button
            id="btn-close-guide"
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close guide"
          >
            <X size={18} />
          </button>
        </div>

        <div className="guide-tab-strip" role="tablist" aria-label="Guide topics">
          {GUIDE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={section === tab.id}
              className={`guide-tab-pill ${section === tab.id ? 'active' : ''}`}
              onClick={() => setSection(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="guide-modal-body">
          {section === 'all' ? (
            <>
              {/* Meet Mimi Story Hero */}
              <div className="mimi-story-card">
                <div className="mimi-story-portrait-stage" aria-hidden="true">
                  <MimiArtwork variant="full" mood="wave" size={84} alt="Mimi waving" />
                </div>
                <div className="mimi-story-copy">
                  <div className="mimi-story-badge">
                    <Heart size={12} /> Meet Farmer Mimi
                  </div>
                  <h3>&ldquo;Oh, thank goodness you&apos;re here!&rdquo;</h3>
                  <p>
                    I&apos;m <strong>Mimi</strong> — this sunlit valley has been my home for
                    decades, but my knees aren&apos;t quite what they used to be and ten whole
                    estates is a bit too much for one short old lady to tend alone! You&apos;ve got
                    a kind heart and nimble hands, and I just know you&apos;re the right person to
                    help me bring every garden bed and barn back to life.
                  </p>
                </div>
              </div>

              <div className="guide-quickstart-box">
                <div className="guide-quickstart-title">
                  <Sparkles size={16} /> Mimi&apos;s 4 Quick Steps to Get Started
                </div>
                <ol className="guide-quickstart-steps">
                  <li>
                    <strong>Buy Seeds</strong> in the <strong>Garden Shop</strong>, then pick a seed
                    from your satchel and tap open soil squares to plant.
                  </li>
                  <li>
                    <strong>Wait for Maturity</strong> — crops keep growing even while you&apos;re
                    away! Use <strong>Tonics</strong> to speed up slow crops.
                  </li>
                  <li>
                    <strong>Tap Harvest Now</strong> above the board to collect all mature crops for
                    coins (uprooting early earns <strong>$0</strong>).
                  </li>
                  <li>
                    <strong>Expand &amp; Scale Up</strong> — expand plots up to 8×8, unlock up to{' '}
                    {FARM_ESTATES.length} named farms, build barns at {BARN_UNLOCK_FARM_COUNT} farms,
                    and complete Mimi&apos;s Daily Adventures!
                  </li>
                </ol>
              </div>
            </>
          ) : (
            <div className="mimi-speech-banner">
              <div className="mimi-avatar-frame" aria-hidden="true">
                <MimiArtwork
                  variant="portrait"
                  mood={MIMI_SECTION_NOTES[section].mood}
                  size={44}
                />
              </div>
              <div className="mimi-speech-text">
                <span className="mimi-speaker-tag">Mimi&apos;s Note</span>
                <p>&ldquo;{MIMI_SECTION_NOTES[section].quote}&rdquo;</p>
              </div>
            </div>
          )}

          {show('farming') && (
            <section className="guide-card">
              <div className="guide-card-head">
                <span className="guide-card-badge green">
                  <Sprout size={16} />
                </span>
                <h3>Planting, Grid Sizes &amp; Harvesting</h3>
              </div>
              <ul className="guide-list">
                <li>
                  <strong>Crop Footprints &amp; Fast Planting:</strong> Seeds need{' '}
                  <strong>1×1</strong> (1 square), <strong>1×2</strong> (2 squares), or{' '}
                  <strong>2×2</strong> (4 squares) of clear soil — tapping near an edge or open
                  pocket automatically snaps multi-tile seeds into place. Use{' '}
                  <strong>Plant All</strong> to fill every open spot in one tap, drag with your
                  mouse, or toggle <strong>Swipe Plant</strong> on mobile to paint seeds across
                  squares.
                </li>
                <li>
                  <strong>{SEED_CATALOG.length} Total Crops &amp; Bigger Yields:</strong> Start with{' '}
                  <strong>{starterSeedCount} free starter seeds</strong> and unlock{' '}
                  <strong>{lockedSeedCount} specialty crops</strong> (15 minutes up to 24 hours) as
                  you buy more farms. Larger footprints pay out more net profit per square for the
                  same grow time — <strong>1×2</strong> crops earn ~2.3× and <strong>2×2</strong>{' '}
                  crops earn <strong>4.5×–5×</strong> the net yield of a same-time 1×1 crop!
                </li>
                <li>
                  <strong>Mature Harvest Only:</strong> Plants pay out <em>only</em> once they reach
                  100% maturity. Tap the big <strong>Harvest Now</strong> button above the board to
                  reap all ready crops in one click, or tap any mature crop directly.
                </li>
                <li>
                  <strong>24-Hour Withering:</strong> Harvest mature crops within{' '}
                  <strong>24 hours</strong> of ripening or they will wither and die ($0 value). Tap
                  any withered plant or use <strong>Clear Withered</strong> above the board to free
                  the soil for replanting.
                </li>
                <li>
                  <strong>Inspect &amp; Clear:</strong> Tap any growing crop to inspect its live
                  payout, soil fertility, active tonics, or uproot it (clearing an immature plant
                  pays $0).
                </li>
              </ul>
            </section>
          )}

          {show('soil-tonics') && (
            <>
              <section className="guide-card">
                <div className="guide-card-head">
                  <span className="guide-card-badge earth">
                    <Layers size={16} />
                  </span>
                  <h3>Soil Fertility &amp; Composting</h3>
                </div>
                <p className="guide-intro">
                  Harvesting repeatedly from the same squares wears down the soil. Each harvest adds{' '}
                  <strong>{soilFatigueMins}m of fatigue</strong> (−25% fertility, up to{' '}
                  {soilRecoveryMins}m for full recovery).
                </p>
                <div className="guide-stat-grid">
                  <div className="guide-stat-pill rich">
                    <strong>Rich Soil (75–100%)</strong>
                    <span>100% speed · 100% payout</span>
                  </div>
                  <div className="guide-stat-pill tired">
                    <strong>Tired Soil (40–74%)</strong>
                    <span>85% speed · 90% payout</span>
                  </div>
                  <div className="guide-stat-pill depleted">
                    <strong>Depleted (&lt;40%)</strong>
                    <span>65% speed · 75% payout</span>
                  </div>
                </div>
                <ul className="guide-list">
                  <li>
                    <strong>Rest or Compost:</strong> Fatigued squares recover automatically over
                    time — rotate between plots/farms, or tap <strong>Compost Soil</strong> on the
                    farm toolbar to restore every tired tile on the active plot to 100% Rich Soil
                    instantly.
                  </li>
                </ul>
              </section>

              <section className="guide-card">
                <div className="guide-card-head">
                  <span className="guide-card-badge teal">
                    <FlaskConical size={16} />
                  </span>
                  <h3>Growth Tonics &amp; Caps</h3>
                </div>
                <ul className="guide-list">
                  <li>
                    <strong>How to Apply:</strong> Switch to the <strong>Tonics</strong> tool,
                    select a tonic from your satchel, and tap a growing crop (or tap{' '}
                    <strong>Mist Untreated</strong> for farm-wide elixirs).
                  </li>
                  <li>
                    <strong>Speed &amp; Instant Boosts:</strong> Speed multipliers immediately cut
                    remaining real-world time (for example, a 2.5× tonic cuts 10m remaining down to
                    4m while the countdown keeps ticking in real seconds). Tonics with an instant %
                    boost jump maturity forward right away.
                  </li>
                  <li>
                    <strong>Tonic Limits:</strong> Each planted crop can receive up to{' '}
                    <strong>{MAX_TONICS_PER_CROP} tonic per crop</strong> — single-crop tonics and
                    farm-wide mists (Meadow Cloud Mist, Sunburst Elixir, Golden Harvest Rain) can be
                    used anytime with no cooldown.
                  </li>
                </ul>
              </section>
            </>
          )}

          {show('market') && (
            <section className="guide-card">
              <div className="guide-card-head">
                <span className="guide-card-badge gold">
                  <TrendingUp size={16} />
                </span>
                <h3>Village Market (High Demand Surges)</h3>
              </div>
              <ul className="guide-list">
                <li>
                  <strong>High Demand Surges:</strong> The Village Market ticker above your farm
                  rotates every <strong>{marketCycleMins} minutes</strong>, highlighting 3 trending
                  crops (plus 2 trending animals once you own {BARN_UNLOCK_FARM_COUNT}+ farms) for{' '}
                  <strong>+25% to +35% bonus payout</strong>!
                </li>
                <li>
                  <strong>Always Full Base Value:</strong> Every crop and animal always sells for at
                  least <strong>100% of its base payout</strong> (affected only by soil fertility
                  for crops), with zero oversupply penalties no matter how many you harvest or sell.
                </li>
              </ul>
            </section>
          )}

          {show('estates-barns') && (
            <>
              <section className="guide-card">
                <div className="guide-card-head">
                  <span className="guide-card-badge green">
                    <MapPin size={16} />
                  </span>
                  <h3>Land Expansions, {FARM_ESTATES.length} Farms &amp; Mastery</h3>
                </div>
                <ul className="guide-list">
                  <li>
                    <strong>Expand Each Plot:</strong> Grow any owned farm from a starter{' '}
                    <strong>4×4</strong> (16 tiles) up to a full <strong>8×8</strong> (64 tiles) in{' '}
                    <strong>Garden Shop → Expand Land</strong>.
                  </li>
                  <li>
                    <strong>Own Up to {FARM_ESTATES.length} Named Farms:</strong> Unlock new farms
                    in <strong>Garden Shop → Farms</strong> (from{' '}
                    {formatCurrency(FARM_ESTATES[1].unlockCost)} for {FARM_ESTATES[1].name} up to{' '}
                    {formatCurrency(FARM_ESTATES[FARM_ESTATES.length - 1].unlockCost)} for{' '}
                    {FARM_ESTATES[FARM_ESTATES.length - 1].name}) and switch between them anytime
                    using the <strong>Farm Switcher bar</strong> above the grid.
                  </li>
                  <li>
                    <strong>Farm &amp; Mastery Unlocks:</strong> Higher-tier seeds unlock as you
                    purchase more farms (Farms #2 through #10 each open a new wave of crops) along
                    with footprint harvest mastery. Estates and barns also track expansion, harvest,
                    and animal milestones right on each locked shop card.
                  </li>
                </ul>
              </section>

              <section className="guide-card">
                <div className="guide-card-head">
                  <span className="guide-card-badge red">
                    <Home size={16} />
                  </span>
                  <h3>Barns &amp; Livestock ({ANIMAL_CATALOG.length} Animals)</h3>
                </div>
                <p className="guide-intro">
                  Barns unlock once you own <strong>{BARN_UNLOCK_FARM_COUNT} farms</strong>! Build or
                  upgrade a barn anytime in <strong>Garden Shop → Barns</strong>, then visit the
                  dedicated <strong>Barns</strong> tab in the main menu to check all your animals,
                  serve feed, and sell grown livestock in one clean, easy-to-read place.
                </p>
                <div className="guide-barn-tiers">
                  {BARN_CATALOG.map((barn) => (
                    <div key={barn.id} className="guide-barn-row">
                      <div>
                        <strong>
                          Tier {barn.tier}: {barn.name}
                        </strong>
                        <span>
                          {barn.capacity} stalls · {formatCurrency(barn.cost)}
                          {barn.requiredPriorTierAnimalsSold > 0
                            ? ` · Requires ${barn.requiredPriorTierAnimalsSold} Tier-${
                                barn.tier - 1
                              } animals sold`
                            : ' · Unlocked at 3 farms'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <ul className="guide-list" style={{ marginTop: 10 }}>
                  <li>
                    <strong>Animal Feed (Just Like Plant Tonics!):</strong> Once you build a barn,
                    unlock and buy feed in <strong>Garden Shop → Feed</strong>. Serve single-animal
                    sacks (<strong>Clover Pellets</strong>, <strong>Sweet Oat Mash</strong>,{' '}
                    <strong>Honeyed Grain Mix</strong>) or barn-wide troughs (
                    <strong>Meadow Hay Bale</strong>, <strong>Orchard Trough Feast</strong>,{' '}
                    <strong>Golden Alfalfa Feast</strong>) right inside the <strong>Barns</strong>{' '}
                    tab to multiply growth speed and jump maturity! Each animal accepts{' '}
                    <strong>1 feed</strong>, and both single sacks and barn-wide troughs can be
                    used anytime with no cooldown.
                  </li>
                </ul>
              </section>
            </>
          )}

          {show('adventures') && (
            <section className="guide-card">
              <div className="guide-card-head">
                <span className="guide-card-badge purple">
                  <Trophy size={16} />
                </span>
                <h3>Achievements, Daily Tasks &amp; Cloud Save</h3>
              </div>
              <ul className="guide-list">
                <li>
                  <strong>Net Worth &amp; Daily Tasks:</strong> View your total{' '}
                  <strong>Farm Net Worth</strong> (cash, land, barns, crops, livestock, supplies,
                  and unlocks) at the top of the <strong>Achievements</strong> page. Completing
                  today&apos;s 4-step chore list <strong>in order</strong> rewards{' '}
                  <strong>1/50 of your Net Worth</strong> plus bonus seeds &amp; tonics!
                </li>
                <li>
                  <strong>Town Orders &amp; Village Perks:</strong> Visit the{' '}
                  <strong>Orders</strong> page to fill relaxed requests from friendly village
                  neighbors at your own pace (skip any order for free anytime). Completing orders
                  earns bonus coins, supplies, and <strong>Village Stars</strong> that unlock 5
                  permanent valley perks — including bonus harvest payouts, slower soil fatigue, and
                  36-hour crop freshness!
                </li>
                <li>
                  <strong>66 Farm Achievements:</strong> Earn extra coin payouts as you grow your
                  Net Worth, plant seeds, harvest crops, expand land, unlock all tonics and feeds,
                  build barns, and raise livestock. Harder achievements award bigger prizes — from
                  Bronze starter bonuses up to Legendary valley jackpots!
                </li>
                <li>
                  <strong>Cloud Save &amp; Home Screen App:</strong> Sign in with Google to sync
                  your farms across devices automatically. Add Mimi&apos;s Farm to your Home Screen
                  for full-screen play.
                </li>
                <li>
                  <Compass size={13} className="guide-inline-icon" /> <strong>Pro Tip:</strong>{' '}
                  Plant long-grow 8h–24h crops before bed, rotate across multiple farms to keep soil
                  rich, and save mature crops or livestock for High Demand windows!
                </li>
              </ul>
            </section>
          )}
        </div>

        <div className="guide-modal-footer">
          <button
            id="btn-guide-got-it"
            type="button"
            className="btn btn-primary"
            onClick={onClose}
          >
            Let&apos;s Help Mimi Farm!
          </button>
        </div>
      </div>
    </div>
  );
};
