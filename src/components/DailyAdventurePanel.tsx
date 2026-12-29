import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Gift,
  Landmark,
  Lock,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  ACHIEVEMENT_CATALOG,
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_TIER_META,
  evaluateAllAchievements,
} from '../game/achievements';
import {
  CHEMICAL_CATALOG,
  computeDailyRewardMoney,
  computeFarmNetWorth,
  ensureTodayAdventure,
  formatCurrency,
  getDailyAdventureForDate,
  getEffectiveChemical,
  getEffectiveSeedById,
  getTodayDateKey,
} from '../game/catalog';
import { getVillagePerkBonuses } from '../game/townOrders';
import {
  AchievementCategory,
  GlobalGameSettings,
  PlayerFarm,
} from '../game/types';
import { MimiArtwork } from './PlantArtwork';

interface DailyAdventurePanelProps {
  farm: PlayerFarm;
  settings: GlobalGameSettings;
  now: number;
  onClaimReward: () => void;
  onClaimAchievement: (achievementId: string) => void;
  onClaimAllAchievements: () => void;
  onNavigateForStep: (actionType: string) => void;
}

type AchievementFilter = 'all' | 'ready' | AchievementCategory;

export const DailyAdventurePanel: React.FC<DailyAdventurePanelProps> = ({
  farm,
  settings,
  now,
  onClaimReward,
  onClaimAchievement,
  onClaimAllAchievements,
  onNavigateForStep,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<AchievementFilter>('all');
  const [hideClaimed, setHideClaimed] = useState(false);
  const [showClaimedDaily, setShowClaimedDaily] = useState(false);

  const todayKey = getTodayDateKey();
  const adventure = getDailyAdventureForDate(todayKey);
  const progress = ensureTodayAdventure(farm.dailyAdventure, todayKey);

  const activeIdx = progress.completedSteps.findIndex((done) => !done);
  const allComplete = activeIdx === -1;
  const completedCount = progress.completedSteps.filter(Boolean).length;

  const perks = useMemo(() => getVillagePerkBonuses(farm), [farm]);
  const netWorthTick = Math.floor(now / 2000);
  const netWorth = useMemo(
    () => computeFarmNetWorth(farm, settings, now, perks.extraWitherMs),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [farm, settings, perks.extraWitherMs, netWorthTick]
  );
  const rewardMoney = computeDailyRewardMoney(netWorth.total, settings);
  const suppliesAndUnlocks = netWorth.inventory + netWorth.unlocks;

  const mimiMood = progress.rewardClaimed
    ? 'happy'
    : allComplete
    ? 'cheer'
    : completedCount > 0
    ? 'happy'
    : 'wave';

  const mimiGreeting = progress.rewardClaimed
    ? "You worked wonders today! Rest your boots — I’ll write up a fresh chore list by sunrise."
    : allComplete
    ? "Well look at that — every single chore checked off! Come claim your thank-you basket!"
    : completedCount > 0
    ? `You’re already ${completedCount}/${adventure.steps.length} of the way through today’s list! You’ve got the magic touch.`
    : "Good morning! My old knees could sure use a hand with today’s chores — check them off in order for a basket worth 1/50 of your Net Worth!";

  const rewardItems: string[] = [];
  for (const [seedId, qty] of Object.entries(adventure.rewardSeeds)) {
    const seed = getEffectiveSeedById(seedId, settings);
    if (seed && qty > 0) rewardItems.push(`${qty}× ${seed.name} Seeds`);
  }
  for (const [chemId, qty] of Object.entries(adventure.rewardChemicals)) {
    const chemDef = CHEMICAL_CATALOG.find((c) => c.id === chemId);
    if (chemDef && qty > 0) {
      const chem = getEffectiveChemical(chemDef, settings);
      rewardItems.push(`${qty}× ${chem.name}`);
    }
  }

  // Evaluate all achievements against live farm state and Net Worth
  const evaluatedAchievements = useMemo(
    () => evaluateAllAchievements(farm, settings, now, netWorth.total),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [farm, settings, netWorth.total]
  );

  const claimableList = useMemo(
    () => evaluatedAchievements.filter((item) => item.isClaimable),
    [evaluatedAchievements]
  );
  const claimedCount = useMemo(
    () => evaluatedAchievements.filter((item) => item.isClaimed).length,
    [evaluatedAchievements]
  );
  const claimableTotalMoney = useMemo(
    () => claimableList.reduce((sum, item) => sum + item.def.rewardMoney, 0),
    [claimableList]
  );
  const overallPct = Math.round(
    (claimedCount / Math.max(1, ACHIEVEMENT_CATALOG.length)) * 100
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<AchievementCategory, { total: number; ready: number; claimed: number }> = {
      planting: { total: 0, ready: 0, claimed: 0 },
      harvesting: { total: 0, ready: 0, claimed: 0 },
      estates: { total: 0, ready: 0, claimed: 0 },
      livestock: { total: 0, ready: 0, claimed: 0 },
      care: { total: 0, ready: 0, claimed: 0 },
      wealth: { total: 0, ready: 0, claimed: 0 },
    };
    for (const item of evaluatedAchievements) {
      const bucket = counts[item.def.category];
      bucket.total += 1;
      if (item.isClaimable) bucket.ready += 1;
      if (item.isClaimed) bucket.claimed += 1;
    }
    return counts;
  }, [evaluatedAchievements]);

  const visibleAchievements = useMemo(() => {
    const filtered = evaluatedAchievements.filter((item) => {
      if (selectedFilter === 'ready') return item.isClaimable;
      if (selectedFilter !== 'all' && item.def.category !== selectedFilter) return false;
      if (hideClaimed && item.isClaimed) return false;
      return true;
    });

    // Always float claimable achievements to the top, keep in-progress in clear progression order, and settle claimed ones at the bottom
    return [...filtered].sort((a, b) => {
      const group = (x: typeof a) => (x.isClaimable ? 0 : !x.isClaimed ? 1 : 2);
      const gDiff = group(a) - group(b);
      if (gDiff !== 0) return gDiff;
      return 0;
    });
  }, [evaluatedAchievements, selectedFilter, hideClaimed]);

  const formatProgressValue = (val: number, isCurrency?: boolean) =>
    isCurrency ? formatCurrency(val) : val.toLocaleString('en-US');

  const isDailyExpanded = !progress.rewardClaimed || showClaimedDaily;

  return (
    <section className="page-section achievements-page" aria-label="Achievements and Daily Tasks">
      {/* Top Achievements Overview Header */}
      <div className="achievements-overview-banner">
        <div className="achievements-overview-main">
          <div className="achievements-overview-title-row">
            <span className="achievements-trophy-icon" aria-hidden="true">
              <Trophy size={24} />
            </span>
            <div>
              <h1 className="page-title">Achievements</h1>
              <p className="page-subtitle">
                Track your Farm Net Worth, complete today&apos;s Daily Tasks for{' '}
                <strong>1/50 of your Net Worth</strong>, and claim coin prizes across{' '}
                <strong>{ACHIEVEMENT_CATALOG.length} farm milestones</strong>.
              </p>
            </div>
          </div>

          <div className="achievements-overall-progress">
            <div className="achievements-overall-stats">
              <span>
                <strong>{claimedCount}</strong> / {ACHIEVEMENT_CATALOG.length} Claimed ({overallPct}%)
              </span>
              {claimableList.length > 0 && (
                <span className="achievements-ready-pill">
                  <Sparkles size={13} /> {claimableList.length} Ready to Claim
                </span>
              )}
            </div>
            <div className="progress-bar-track achievements-overall-track">
              <div className="progress-bar-fill" style={{ width: `${overallPct}%` }} />
            </div>
          </div>
        </div>

        {claimableList.length > 0 && (
          <div className="achievements-claim-all-box">
            <span className="eyebrow">
              <Gift size={14} /> Rewards Waiting
            </span>
            <div className="reward-cash">{formatCurrency(claimableTotalMoney)}</div>
            <button
              id="btn-claim-all-achievements"
              type="button"
              className="btn btn-harvest btn-lg"
              onClick={onClaimAllAchievements}
            >
              <Sparkles size={17} /> Claim All ({claimableList.length})
            </button>
          </div>
        )}
      </div>

      {/* FARM NET WORTH CARD */}
      <div className="net-worth-card" role="region" aria-label="Farm Net Worth">
        <div className="net-worth-header">
          <div className="net-worth-title-block">
            <span className="net-worth-icon" aria-hidden="true">
              <Landmark size={22} />
            </span>
            <div>
              <h2 className="net-worth-heading">Farm Net Worth</h2>
              <p className="net-worth-subtitle">
                Everything you own across all farms — grows your Daily Tasks reward automatically.
              </p>
            </div>
          </div>
          <div className="net-worth-total-box">
            <span className="net-worth-total-label">Total Net Worth</span>
            <strong className="net-worth-total-amount" data-testid="farm-net-worth-total">
              {formatCurrency(netWorth.total)}
            </strong>
            <span className="net-worth-daily-tag">
              <Gift size={13} /> Daily Reward (1/50):{' '}
              <strong>{formatCurrency(rewardMoney)}</strong>
            </span>
          </div>
        </div>

        <div className="net-worth-breakdown-grid">
          <div className="net-worth-tile">
            <span>Cash on Hand</span>
            <strong>{formatCurrency(netWorth.cash)}</strong>
          </div>
          <div className="net-worth-tile">
            <span>Land &amp; Expansions</span>
            <strong>{formatCurrency(netWorth.land)}</strong>
          </div>
          <div className="net-worth-tile">
            <span>Barns</span>
            <strong>{formatCurrency(netWorth.barns)}</strong>
          </div>
          <div className="net-worth-tile">
            <span>Growing Crops</span>
            <strong>{formatCurrency(netWorth.crops)}</strong>
          </div>
          <div className="net-worth-tile">
            <span>Livestock</span>
            <strong>{formatCurrency(netWorth.livestock)}</strong>
          </div>
          <div className="net-worth-tile">
            <span>Supplies &amp; Unlocks</span>
            <strong>{formatCurrency(suppliesAndUnlocks)}</strong>
          </div>
        </div>
      </div>

      {/* SECTION 1: DAILY TASKS */}
      <div className="daily-tasks-section">
        <div className="section-heading-row">
          <div className="section-heading-left">
            <h2 className="section-heading-title">
              <Calendar size={19} /> Today&apos;s Daily Tasks
            </h2>
            <div className="adventure-meta-row">
              <span className="date-pill">
                <Calendar size={13} /> {todayKey}
              </span>
              <span className="streak-pill">
                <Flame size={13} /> {farm.adventureStreak} Completed
              </span>
            </div>
          </div>
          {progress.rewardClaimed && (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => setShowClaimedDaily((prev) => !prev)}
            >
              {showClaimedDaily ? (
                <>
                  Hide Today&apos;s Steps <ChevronUp size={15} />
                </>
              ) : (
                <>
                  View Today&apos;s Steps <ChevronDown size={15} />
                </>
              )}
            </button>
          )}
        </div>

        {progress.rewardClaimed && !showClaimedDaily ? (
          <div className="daily-claimed-summary-bar">
            <div className="daily-claimed-summary-left">
              <CheckCircle2 size={22} />
              <div>
                <strong>{adventure.title} — All Done for Today!</strong>
                <p>
                  You already claimed today&apos;s daily reward basket (1/50 of your Net Worth). A
                  fresh chore list arrives tomorrow morning.
                </p>
              </div>
            </div>
          </div>
        ) : (
          isDailyExpanded && (
            <>
              <div className="adventure-hero">
                <div className="adventure-hero-main">
                  <h3 className="daily-adventure-name">{adventure.title}</h3>
                  <p className="page-subtitle">{adventure.subtitle}</p>

                  <div className="mimi-adventure-note">
                    <div className="mimi-adventure-sprite" aria-hidden="true">
                      <MimiArtwork variant="full" mood={mimiMood} size={64} />
                    </div>
                    <div className="mimi-adventure-quote">
                      <span className="mimi-speaker-tag">Mimi</span>
                      <p>&ldquo;{mimiGreeting}&rdquo;</p>
                    </div>
                  </div>
                </div>

                <div className="adventure-reward-box">
                  <span className="eyebrow">
                    <Gift size={14} /> Mimi&apos;s Daily Reward
                  </span>
                  <div className="reward-cash">{formatCurrency(rewardMoney)}</div>
                  <div className="reward-networth-note">
                    1/50 of your {formatCurrency(netWorth.total)} Net Worth
                    {settings.dailyRewardMultiplier !== 1
                      ? ` · ${settings.dailyRewardMultiplier.toFixed(2)}× rule`
                      : ''}
                  </div>
                  <ul className="reward-bonus-list">
                    {rewardItems.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  {progress.rewardClaimed ? (
                    <div className="claimed-pill">
                      <CheckCircle2 size={16} /> Today&apos;s Reward Claimed
                    </div>
                  ) : allComplete ? (
                    <button
                      id="btn-claim-daily-reward"
                      type="button"
                      className="btn btn-harvest btn-lg"
                      onClick={onClaimReward}
                    >
                      <Sparkles size={17} /> Claim Daily Reward
                    </button>
                  ) : (
                    <p className="reward-lock-note">
                      Complete all {adventure.steps.length} tasks <strong>in exact order</strong> to
                      unlock today&apos;s reward.
                    </p>
                  )}
                </div>
              </div>

              <div className="adventure-steps-list">
                {adventure.steps.map((step, index) => {
                  const isDone = progress.completedSteps[index];
                  const isActive = !allComplete && index === activeIdx;
                  const isLocked = !isDone && !isActive;
                  const count = progress.stepCounts[index] || 0;
                  const pct = Math.min(100, Math.round((count / step.target) * 100));

                  return (
                    <div
                      key={step.id}
                      className={`adventure-step-card ${
                        isDone ? 'is-done' : isActive ? 'is-active' : 'is-locked'
                      }`}
                    >
                      <div className="step-number-col">
                        {isDone ? (
                          <span className="step-circle done" aria-label="Completed">
                            <CheckCircle2 size={20} />
                          </span>
                        ) : isLocked ? (
                          <span className="step-circle locked" aria-label="Locked">
                            <Lock size={16} />
                          </span>
                        ) : (
                          <span className="step-circle active">{index + 1}</span>
                        )}
                      </div>

                      <div className="step-body">
                        <div className="step-title-row">
                          <h3>
                            Step {index + 1}: {step.title}
                          </h3>
                          <span className="step-status-tag">
                            {isDone
                              ? 'Checked Off'
                              : isActive
                              ? `${count} / ${step.target}`
                              : `Complete Step ${index} first`}
                          </span>
                        </div>
                        <p className="step-instruction">{step.instruction}</p>

                        {isActive && (
                          <div className="step-active-footer">
                            <div className="progress-bar-track">
                              <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                            </div>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => onNavigateForStep(step.actionType)}
                            >
                              Go Do This <ArrowRight size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )
        )}
      </div>

      {/* SECTION 2: FARM ACHIEVEMENTS */}
      <div className="achievements-catalog-section">
        <div className="section-heading-row">
          <div className="section-heading-left">
            <h2 className="section-heading-title">
              <Award size={20} /> Farm Milestones ({ACHIEVEMENT_CATALOG.length})
            </h2>
          </div>
          <label className="achievements-hide-toggle">
            <input
              type="checkbox"
              checked={hideClaimed}
              onChange={(e) => setHideClaimed(e.target.checked)}
            />
            <span>Hide Claimed</span>
          </label>
        </div>

        {/* Category Filter Pills */}
        <div className="achievements-filter-bar" role="tablist" aria-label="Achievement categories">
          <button
            type="button"
            role="tab"
            aria-selected={selectedFilter === 'all'}
            className={`achievements-filter-pill ${selectedFilter === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedFilter('all')}
          >
            All ({ACHIEVEMENT_CATALOG.length})
          </button>

          {claimableList.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={selectedFilter === 'ready'}
              className={`achievements-filter-pill is-ready-tab ${
                selectedFilter === 'ready' ? 'active' : ''
              }`}
              onClick={() => setSelectedFilter('ready')}
            >
              <Sparkles size={14} /> Ready ({claimableList.length})
            </button>
          )}

          {ACHIEVEMENT_CATEGORIES.map((cat) => {
            const counts = categoryCounts[cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedFilter === cat.id}
                className={`achievements-filter-pill ${selectedFilter === cat.id ? 'active' : ''}`}
                onClick={() => setSelectedFilter(cat.id)}
              >
                <span>{cat.shortLabel}</span>
                <span className="achievements-pill-meta">
                  {counts.claimed}/{counts.total}
                </span>
                {counts.ready > 0 && (
                  <span className="achievements-pill-ready-dot" aria-label={`${counts.ready} ready`}>
                    +{counts.ready}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {visibleAchievements.length === 0 ? (
          <div className="achievements-empty-card">
            <CheckCircle2 size={28} />
            <p>
              {selectedFilter === 'ready'
                ? 'All ready achievements have been claimed! Keep farming to unlock more prizes.'
                : 'Every achievement in this category has been claimed!'}
            </p>
            {hideClaimed && (
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => setHideClaimed(false)}
              >
                Show Claimed Achievements
              </button>
            )}
          </div>
        ) : (
          <div className="achievements-grid">
            {visibleAchievements.map((entry) => {
              const { def, current, target, pct, isClaimed, isClaimable } = entry;
              const tierInfo = ACHIEVEMENT_TIER_META[def.tier];

              return (
                <article
                  key={def.id}
                  className={`achievement-card tier-${def.tier} ${
                    isClaimable ? 'is-claimable' : isClaimed ? 'is-claimed' : ''
                  }`}
                >
                  <div className="achievement-card-top">
                    <span className={`achievement-tier-badge tier-${def.tier}`}>
                      {tierInfo.label}
                    </span>
                    <span className="achievement-reward-pill">
                      +{formatCurrency(def.rewardMoney)}
                    </span>
                  </div>

                  <h3 className="achievement-title">{def.title}</h3>
                  <p className="achievement-desc">{def.description}</p>

                  <div className="achievement-progress-block">
                    <div className="achievement-progress-labels">
                      <span>
                        {formatProgressValue(current, def.isCurrencyTarget)} /{' '}
                        {formatProgressValue(target, def.isCurrencyTarget)}
                        {def.unitLabel ? ` ${def.unitLabel}` : ''}
                      </span>
                      <span className="achievement-pct">{pct}%</span>
                    </div>
                    <div className="progress-bar-track">
                      <div
                        className={`progress-bar-fill ${
                          isClaimable || isClaimed ? 'is-complete' : ''
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {isClaimable && (
                    <button
                      type="button"
                      className="btn btn-harvest achievement-claim-btn"
                      onClick={() => onClaimAchievement(def.id)}
                    >
                      <Sparkles size={16} /> Claim {formatCurrency(def.rewardMoney)}
                    </button>
                  )}

                  {isClaimed && (
                    <div className="achievement-claimed-stamp">
                      <CheckCircle2 size={16} /> Claimed ({formatCurrency(def.rewardMoney)})
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
