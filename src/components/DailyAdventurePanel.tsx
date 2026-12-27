import React from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Flame,
  Gift,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  ensureTodayAdventure,
  formatCurrency,
  getDailyAdventureForDate,
  getEffectiveChemical,
  getEffectiveSeedById,
  getTodayDateKey,
  CHEMICAL_CATALOG,
} from '../game/catalog';
import { GlobalGameSettings, PlayerFarm } from '../game/types';
import { MimiArtwork } from './PlantArtwork';

interface DailyAdventurePanelProps {
  farm: PlayerFarm;
  settings: GlobalGameSettings;
  onClaimReward: () => void;
  onNavigateForStep: (actionType: string) => void;
}

export const DailyAdventurePanel: React.FC<DailyAdventurePanelProps> = ({
  farm,
  settings,
  onClaimReward,
  onNavigateForStep,
}) => {
  const todayKey = getTodayDateKey();
  const adventure = getDailyAdventureForDate(todayKey);
  const progress = ensureTodayAdventure(farm.dailyAdventure, todayKey);

  const activeIdx = progress.completedSteps.findIndex((done) => !done);
  const allComplete = activeIdx === -1;
  const completedCount = progress.completedSteps.filter(Boolean).length;
  const rewardMoney = Math.max(
    10,
    Math.round(adventure.rewardMoney * settings.dailyRewardMultiplier)
  );

  const mimiMood = progress.rewardClaimed
    ? 'happy'
    : allComplete
    ? 'cheer'
    : completedCount > 0
    ? 'happy'
    : 'wave';

  const mimiGreeting = progress.rewardClaimed
    ? "You worked wonders today, dear! Rest your boots — I’ll write up a fresh chore list by sunrise."
    : allComplete
    ? "Well look at that — every single chore checked off! Come claim your thank-you basket, dear!"
    : completedCount > 0
    ? `You’re already ${completedCount}/${adventure.steps.length} of the way through today’s list! You’ve got the magic touch.`
    : "Good morning, dear! My old knees could sure use a hand with today’s chores — check them off in order for a basket of coins!";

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

  return (
    <section className="page-section" aria-label="Daily Adventure">
      <div className="adventure-hero">
        <div className="adventure-hero-main">
          <div className="adventure-meta-row">
            <span className="date-pill">
              <Calendar size={14} /> {todayKey}
            </span>
            <span className="streak-pill">
              <Flame size={14} /> {farm.adventureStreak} Completed
            </span>
          </div>
          <h1 className="page-title">{adventure.title}</h1>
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
          <ul className="reward-bonus-list">
            {rewardItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {progress.rewardClaimed ? (
            <div className="claimed-pill">
              <CheckCircle2 size={16} /> Today’s Reward Claimed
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
              unlock today’s reward.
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
    </section>
  );
};
