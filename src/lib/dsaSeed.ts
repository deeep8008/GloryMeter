import { DsaTopic } from "./types";

export const ROOT_NODE_ID = "__root__";

/**
 * Starter Dynamic Programming topic with 9 core pattern nodes (target total: 100)
 * and the user's first 6 solved problems (509, 70, 198, 213, 1911, 300).
 */
export function createSeedDpTopic(): DsaTopic {
  const now = new Date().toISOString();

  return {
    id: "topic_dp_starter",
    title: "Dynamic Programming",
    description: "Core DP patterns from 1D recurrences to Bitmask & Trees",
    createdAt: now,
    nodes: [
      {
        id: "dp_1d_linear",
        name: "1D Linear DP",
        targetCount: 12,
        parentIds: [ROOT_NODE_ID],
        problems: [
          {
            id: "prob_509",
            title: "509. Fibonacci Number",
            url: "https://leetcode.com/problems/fibonacci-number/",
            solved: true,
            solvedAt: now,
            approaches: ["Top-Down", "Bottom-Up", "Space-Optimized"],
            needsRevision: false,
            dpNotes: {
              state: "dp[i] = i-th Fibonacci number",
              transition: "dp[i] = dp[i - 1] + dp[i - 2]",
              baseCase: "dp[0] = 0, dp[1] = 1",
            },
          },
          {
            id: "prob_70",
            title: "70. Climbing Stairs",
            url: "https://leetcode.com/problems/climbing-stairs/",
            solved: true,
            solvedAt: now,
            approaches: ["Top-Down", "Bottom-Up", "Space-Optimized"],
            needsRevision: false,
            dpNotes: {
              state: "dp[i] = distinct ways to reach step i",
              transition: "dp[i] = dp[i - 1] + dp[i - 2]",
              baseCase: "dp[0] = 1, dp[1] = 1",
            },
          },
          {
            id: "prob_198",
            title: "198. House Robber",
            url: "https://leetcode.com/problems/house-robber/",
            solved: true,
            solvedAt: now,
            approaches: ["Top-Down", "Bottom-Up", "Space-Optimized"],
            needsRevision: false,
            dpNotes: {
              state: "dp[i] = max loot from houses 0..i",
              transition: "dp[i] = max(nums[i] + dp[i - 2], dp[i - 1])",
              baseCase: "dp[0] = nums[0], dp[1] = max(nums[0], nums[1])",
            },
          },
          {
            id: "prob_213",
            title: "213. House Robber II",
            url: "https://leetcode.com/problems/house-robber-ii/",
            solved: true,
            solvedAt: now,
            approaches: ["Bottom-Up", "Space-Optimized"],
            needsRevision: true,
            dpNotes: {
              state: "Run 1D House Robber on [0..n-2] and [1..n-1]",
              transition: "ans = max(rob(nums[0..n-2]), rob(nums[1..n-1]))",
              baseCase: "If n == 1 return nums[0]",
            },
          },
        ],
      },
      {
        id: "dp_lis_subseq",
        name: "LIS & Subsequences",
        targetCount: 10,
        parentIds: [ROOT_NODE_ID],
        problems: [
          {
            id: "prob_300",
            title: "300. Longest Increasing Subsequence",
            url: "https://leetcode.com/problems/longest-increasing-subsequence/",
            solved: true,
            solvedAt: now,
            approaches: ["Top-Down", "Bottom-Up"],
            needsRevision: true,
            dpNotes: {
              state: "dp[i] = length of LIS ending strictly at index i",
              transition: "dp[i] = max(dp[j] + 1) for all j < i where nums[j] < nums[i]",
              baseCase: "dp[i] = 1 for all 0 <= i < n",
            },
          },
          {
            id: "prob_1911",
            title: "1911. Maximum Alternating Subsequence Sum",
            url: "https://leetcode.com/problems/maximum-alternating-subsequence-sum/",
            solved: true,
            solvedAt: now,
            approaches: ["Top-Down", "Bottom-Up", "Space-Optimized"],
            needsRevision: false,
            dpNotes: {
              state: "dp[i][0/1] = max alternating sum up to i ending on + (even) or - (odd)",
              transition: "even = max(even, odd + nums[i]); odd = max(odd, even - nums[i])",
              baseCase: "even = 0, odd = 0 before index 0",
            },
          },
        ],
      },
      {
        id: "dp_knapsack",
        name: "0/1 Knapsack",
        targetCount: 12,
        parentIds: ["dp_1d_linear"],
        problems: [],
      },
      {
        id: "dp_2d_grid",
        name: "2D Grid",
        targetCount: 12,
        parentIds: ["dp_1d_linear"],
        problems: [],
      },
      {
        id: "dp_strings_lcs",
        name: "Strings / LCS",
        targetCount: 12,
        parentIds: ["dp_lis_subseq"],
        problems: [],
      },
      {
        id: "dp_stocks",
        name: "Stocks",
        targetCount: 10,
        parentIds: ["dp_1d_linear", "dp_lis_subseq"],
        problems: [],
      },
      {
        id: "dp_partition_mcm",
        name: "Partition / MCM",
        targetCount: 12,
        parentIds: ["dp_strings_lcs"],
        problems: [],
      },
      {
        id: "dp_trees_graphs",
        name: "Trees & Graphs",
        targetCount: 10,
        parentIds: ["dp_2d_grid", "dp_knapsack"],
        problems: [],
      },
      {
        id: "dp_bitmask_digit",
        name: "Bitmask & Digit",
        targetCount: 10,
        parentIds: ["dp_knapsack"],
        problems: [],
      },
    ],
  };
}

/**
 * Compute rolled-up topic stats from its pattern nodes.
 */
export function getTopicStats(topic: DsaTopic) {
  let solved = 0;
  let target = 0;
  let revisionCount = 0;
  let totalProblemsLogged = 0;

  for (const node of topic.nodes) {
    target += Math.max(0, node.targetCount || 0);
    totalProblemsLogged += node.problems.length;
    for (const p of node.problems) {
      if (p.solved) solved++;
      if (p.needsRevision) revisionCount++;
    }
  }

  const effectiveTarget = Math.max(target, solved);
  const percent =
    effectiveTarget > 0
      ? Math.min(100, Math.round((solved / effectiveTarget) * 100))
      : 0;

  return {
    solved,
    target: effectiveTarget,
    percent,
    revisionCount,
    totalProblemsLogged,
    nodeCount: topic.nodes.length,
  };
}
