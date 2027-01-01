import type { GameHistoryEntry } from './gameHistory';

const REWARDS_KEY = 'solitaire-collection-engagement-rewards-v1';

export interface DailyMission {
  id: 'play-two' | 'win-one' | 'try-two';
  title: string;
  description: string;
  progress: number;
  target: number;
  reward: number;
  completed: boolean;
}
export interface DailyMissionSummary {
  date: string;
  missions: DailyMission[];
  completedCount: number;
}
export interface SeasonalReward {
  id: string;
  title: string;
  description: string;
  points: number;
  collectible: string;
  unlocked: boolean;
  claimed: boolean;
}
export interface SeasonSummary {
  id: string;
  title: string;
  start: string;
  end: string;
  points: number;
  rewards: SeasonalReward[];
}
export interface EngagementRewards {
  claimedDaily: Record<string, string[]>;
  claimedSeasonal: Record<string, string[]>;
  tokens: number;
  collectibles: string[];
}
const emptyRewards = (): EngagementRewards => ({ claimedDaily: {}, claimedSeasonal: {}, tokens: 0, collectibles: [] });

export function loadEngagementRewards(): EngagementRewards {
  try {
    const raw = localStorage.getItem(REWARDS_KEY);
    if (!raw) return emptyRewards();
    const value = JSON.parse(raw) as Partial<EngagementRewards>;
    return {
      claimedDaily: value.claimedDaily && typeof value.claimedDaily === 'object' ? value.claimedDaily : {},
      claimedSeasonal: value.claimedSeasonal && typeof value.claimedSeasonal === 'object' ? value.claimedSeasonal : {},
      tokens: Number.isFinite(value.tokens) ? Math.max(0, Number(value.tokens)) : 0,
      collectibles: Array.isArray(value.collectibles) ? value.collectibles.filter((item): item is string => typeof item === 'string') : [],
    };
  } catch { return emptyRewards(); }
}
function saveRewards(value: EngagementRewards): EngagementRewards {
  try { localStorage.setItem(REWARDS_KEY, JSON.stringify(value)); } catch { /* Optional progression must never block play. */ }
  return value;
}
const dateKey = (date: Date) => date.toISOString().slice(0, 10);

export function getDailyMissionSummary(history: GameHistoryEntry[], now = new Date()): DailyMissionSummary {
  const date = dateKey(now);
  const today = history.filter((entry) => {
    const timestamp = Date.parse(entry.playedAt);
    return Number.isFinite(timestamp) && dateKey(new Date(timestamp)) === date;
  });
  const wins = today.filter((entry) => entry.status === 'won').length;
  const variants = new Set(today.map((entry) => entry.gameId)).size;
  const missions: DailyMission[] = [
    { id: 'play-two', title: 'Warm up the table', description: 'Start 2 games today.', progress: today.length, target: 2, reward: 10, completed: today.length >= 2 },
    { id: 'win-one', title: 'Claim a victory', description: 'Win a game today.', progress: wins, target: 1, reward: 20, completed: wins >= 1 },
    { id: 'try-two', title: 'A change of suit', description: 'Play 2 different variants today.', progress: variants, target: 2, reward: 15, completed: variants >= 2 },
  ];
  return { date, missions, completedCount: missions.filter((mission) => mission.completed).length };
}

export function getSeasonSummary(history: GameHistoryEntry[], now = new Date(), rewards = loadEngagementRewards()): SeasonSummary {
  const year = now.getUTCFullYear();
  const quarter = Math.floor(now.getUTCMonth() / 3);
  const startDate = new Date(Date.UTC(year, quarter * 3, 1));
  const endDate = new Date(Date.UTC(year, quarter * 3 + 3, 0));
  const start = dateKey(startDate), end = dateKey(endDate);
  const id = `${year}-S${quarter + 1}`;
  const sessions = history.filter((entry) => {
    const timestamp = Date.parse(entry.playedAt);
    return Number.isFinite(timestamp) && timestamp >= startDate.getTime() && timestamp < Date.UTC(year, quarter * 3 + 3, 1);
  });
  const points = sessions.length * 10 + sessions.filter((entry) => entry.status === 'won').length * 15;
  const claimed = rewards.claimedSeasonal[id] ?? [];
  const tiers: SeasonalReward[] = [
    { id: 'bronze', title: 'Bronze Crest', description: 'Season explorer', points: 100, collectible: '🥉', unlocked: points >= 100, claimed: claimed.includes('bronze') },
    { id: 'silver', title: 'Silver Crown', description: 'Season regular', points: 250, collectible: '👑', unlocked: points >= 250, claimed: claimed.includes('silver') },
    { id: 'gold', title: 'Golden Laurel', description: 'Season champion', points: 500, collectible: '🏵️', unlocked: points >= 500, claimed: claimed.includes('gold') },
  ];
  return { id, title: `Season ${quarter + 1} · ${year}`, start, end, points, rewards: tiers };
}

export function claimDailyMissionReward(date: string, missionId: DailyMission['id']): EngagementRewards {
  const state = loadEngagementRewards();
  const claimed = state.claimedDaily[date] ?? [];
  if (claimed.includes(missionId)) return state;
  const rewardById = { 'play-two': 10, 'win-one': 20, 'try-two': 15 };
  return saveRewards({ ...state, tokens: state.tokens + rewardById[missionId], claimedDaily: { ...state.claimedDaily, [date]: [...claimed, missionId] } });
}

export function claimSeasonalReward(seasonId: string, rewardId: string, earnedPoints: number): EngagementRewards {
  const state = loadEngagementRewards();
  const claimed = state.claimedSeasonal[seasonId] ?? [];
  if (claimed.includes(rewardId)) return state;
  const pointsById = { bronze: 100, silver: 250, gold: 500 };
  const collectibleById = { bronze: '🥉', silver: '👑', gold: '🏵️' };
  const points = pointsById[rewardId as keyof typeof pointsById];
  const collectible = collectibleById[rewardId as keyof typeof collectibleById];
  if (!points || !collectible || !Number.isFinite(earnedPoints) || earnedPoints < points) return state;
  return saveRewards({
    ...state,
    claimedSeasonal: { ...state.claimedSeasonal, [seasonId]: [...claimed, rewardId] },
    collectibles: state.collectibles.includes(collectible) ? state.collectibles : [...state.collectibles, collectible],
  });
}
