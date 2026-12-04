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
    icon: "01",
    color: "text-zinc-400",
    border: "border-zinc-800",
    bg: "bg-zinc-900",
    glow: "rgba(255, 255, 255, 0.04)",
    motto: "The journey of a thousand hours begins with one video.",
    minPercent: 0,
    nextThreshold: 25,
  },
  {
    rank: "C",
    title: "Grind Soldier",
    icon: "02",
    color: "text-zinc-300",
    border: "border-zinc-700",
    bg: "bg-zinc-900",
    glow: "rgba(255, 255, 255, 0.06)",
    motto: "Momentum unlocked. Keep moving.",
    minPercent: 25,
    nextThreshold: 50,
  },
  {
    rank: "B",
    title: "Discipline Demon",
    icon: "03",
    color: "text-zinc-200",
    border: "border-zinc-600",
    bg: "bg-zinc-800/70",
    glow: "rgba(255, 255, 255, 0.08)",
    motto: "Halfway through the gauntlet. No excuses.",
    minPercent: 50,
    nextThreshold: 75,
  },
  {
    rank: "A",
    title: "Ascended Master",
    icon: "04",
    color: "text-zinc-100",
    border: "border-zinc-500",
    bg: "bg-zinc-800",
    glow: "rgba(255, 255, 255, 0.12)",
    motto: "Glory is within striking distance.",
    minPercent: 75,
    nextThreshold: 100,
  },
  {
    rank: "S+",
    title: "Glory Achieved",
    icon: "S+",
    color: "text-white",
    border: "border-white/40",
    bg: "bg-white/10",
    glow: "rgba(255, 255, 255, 0.16)",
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
