import { Sparkles, SquarePen, Heart, ChevronRight } from 'lucide-react';

/**
 * TaskPlanet-inspired Daily Social Rewards summary card.
 */
export default function DailyRewardsCard({ user, onFocusComposer, onFocusFeed }) {
  const rewards = user?.rewards || {
    firstPostClaimed: false,
    engageCount: 0,
    engageLimit: 15,
    ptsLeft: 175,
  };

  const progressPct = Math.min(100, (rewards.engageCount / rewards.engageLimit) * 100);

  return (
    <section className="card" aria-label="Daily Social Rewards">
      <div className="rewards-header">
        <div className="rewards-title-group">
          <div className="rewards-coin-icon">
            <Sparkles size={20} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="rewards-heading">Daily Social Rewards</div>
            <div className="rewards-sub">Complete tasks to earn bonus points</div>
          </div>
        </div>
        <span className="pts-left-pill">+{rewards.ptsLeft} Pts Left</span>
      </div>

      <div className="rewards-body">
        <div className="reward-task reward-task--amber" onClick={onFocusComposer} role="button" tabIndex={0}>
          <div className="reward-task-left">
            <div className="task-icon-circle task-icon-circle--amber">
              <SquarePen size={18} />
            </div>
            <div>
              <div className="task-title">Publish Your 1st Post</div>
              <div className="task-desc">Share a post today &amp; get +100 Points!</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span className="task-pill-amber">
              {rewards.firstPostClaimed ? 'Claimed ✓' : '+100 Pts'}
            </span>
            <ChevronRight size={16} color="#f59e0b" />
          </div>
        </div>

        <div
          className="reward-task reward-task--blue"
          onClick={onFocusFeed}
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
        >
          <div className="reward-task-top">
            <div className="reward-task-left">
              <div className="task-icon-circle task-icon-circle--blue">
                <Heart size={18} fill="#fff" />
              </div>
              <div>
                <div className="task-title">Like &amp; Comment on Posts</div>
                <div className="task-desc">+5 Pts per post • Like &amp; comment same post</div>
              </div>
            </div>
            <span className="task-pill-blue">
              {rewards.engageCount} / {rewards.engageLimit}
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${Math.max(4, progressPct)}%` }} />
          </div>
        </div>
      </div>
    </section>
  );
}
