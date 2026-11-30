export interface RankTier {
  rank: string;
  title: string;
  icon: string;
  color: string;
  border: string;
  bg: string;
  glow: string;
  motto: string;
  minPercent: number;
  nextThreshold: number;
}

export const RANK_TIERS: RankTier[] = [
  {
    rank: "E",
    title: "The Initiate",
    icon: "🥉",
    color: "text-amber-500",
    border: "border-amber-500/30",
    bg: "bg-amber-500/10",
    glow: "rgba(245, 158, 11, 0.2)",
    motto: "The journey of a thousand hours begins with one video.",
    minPercent: 0,
    nextThreshold: 25,
  },
  {
    rank: "C",
    title: "Grind Soldier",
    icon: "⚔️",
    color: "text-blue-400",
    border: "border-blue-500/30",
    bg: "bg-blue-500/10",
    glow: "rgba(59, 130, 246, 0.2)",
    motto: "Momentum unlocked. Keep swinging.",
    minPercent: 25,
    nextThreshold: 50,
  },
  {
    rank: "B",
    title: "Discipline Demon",
    icon: "🔥",
    color: "text-orange-500",
    border: "border-orange-500/30",
    bg: "bg-orange-500/10",
    glow: "rgba(249, 115, 22, 0.2)",
    motto: "Halfway through the gauntlet. No excuses.",
    minPercent: 50,
    nextThreshold: 75,
  },
  {
    rank: "A",
    title: "Ascended Master",
    icon: "💎",
    color: "text-purple-400",
    border: "border-purple-500/30",
    bg: "bg-purple-500/10",
    glow: "rgba(168, 85, 247, 0.2)",
    motto: "Glory is within striking distance.",
    minPercent: 75,
    nextThreshold: 100,
  },
  {
    rank: "S+",
    title: "Glory Achieved",
    icon: "👑",
    color: "text-emerald-400",
    border: "border-emerald-500/40",
    bg: "bg-emerald-500/10",
    glow: "rgba(16, 185, 129, 0.3)",
    motto: "Certified Grind Conqueror. Legendary.",
    minPercent: 100,
    nextThreshold: 100,
  },
];

export function getRankInfo(percent: number): {
  currentTier: RankTier;
  nextTier: RankTier | null;
  percentToNext: number;
} {
  const p = Math.min(100, Math.max(0, percent));

  let currentTier = RANK_TIERS[0];
  let nextTier: RankTier | null = RANK_TIERS[1];

  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (p >= RANK_TIERS[i].minPercent) {
      currentTier = RANK_TIERS[i];
      nextTier = i < RANK_TIERS.length - 1 ? RANK_TIERS[i + 1] : null;
      break;
    }
  }

  let percentToNext = 100;
  if (nextTier) {
    const range = nextTier.minPercent - currentTier.minPercent;
    const progress = p - currentTier.minPercent;
    percentToNext = Math.round((progress / range) * 100);
  }

  return { currentTier, nextTier, percentToNext };
}
