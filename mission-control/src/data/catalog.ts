export interface TaskCatalogEntry {
  caseId: number;
  taskId: string;
  slug: string;
  code: string;
  title: string;
  subtitle: string;
  paradigm: string;
  isLive: boolean;
  mathProof: {
    recurrenceOrFormula: string;
    complexitySummary: string;
    masterTheoremNote: string;
    defenseTakeaway: string;
  };
}

export interface SectorCatalog {
  caseId: number;
  sectorCode: string;
  name: string;
  summary: string;
  accentHex: string;
  tasks: TaskCatalogEntry[];
}

export interface CaseColorTheme {
  name: string;
  accent: string;
  softBg: string;
  border: string;
  ink: string;
  subtleWash: string;
}

export const CASE_PALETTE: Record<number, CaseColorTheme> = {
  1: {
    name: "Sage",
    accent: "#3A7D6B",
    softBg: "#E7F2EE",
    border: "#B7D7CD",
    ink: "#1F5143",
    subtleWash: "#F2F8F5",
  },
  2: {
    name: "Ochre",
    accent: "#C07D28",
    softBg: "#F9F0E1",
    border: "#E5C79B",
    ink: "#78490E",
    subtleWash: "#FCF7EE",
  },
  3: {
    name: "Plum",
    accent: "#6F5891",
    softBg: "#F0ECF6",
    border: "#CCC0E0",
    ink: "#463464",
    subtleWash: "#F7F4FB",
  },
  4: {
    name: "Coral",
    accent: "#BE5450",
    softBg: "#FAECEB",
    border: "#E6BCBA",
    ink: "#7C2D2A",
    subtleWash: "#FDF5F4",
  },
};

export const SKYNETIX_SECTORS: SectorCatalog[] = [
  {
    caseId: 1,
    sectorCode: "Case 1",
    name: "Sorting & Logs",
    summary: "Sort drone orders, find duplicate packet IDs, query airspace, and merge log batches.",
    accentHex: "#3A7D6B",
    tasks: [
      {
        caseId: 1,
        taskId: "1-1",
        slug: "1-1",
        code: "Task 1.1",
        title: "Prioritize Delivery Orders",
        subtitle: "Sort orders descending by priority / distance",
        paradigm: "Sorting",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "Two-hub merge: T(n) = 2T(n/2) + cn = Θ(n log n)",
          complexitySummary: "Insertion/Selection Θ(n²); Merge Θ(n log n); Quick Med-3 avg Θ(n log n)",
          masterTheoremNote: "Fits Master Theorem Case 2 (a = 2, b = 2, f(n) = cn).",
          defenseTakeaway: "Shift-budget fallback keeps worst case Θ(n log n) even if input has hidden inversions.",
        },
      },
      {
        caseId: 1,
        taskId: "1-2",
        slug: "1-2",
        code: "Task 1.2",
        title: "Duplicate Packet Check",
        subtitle: "Compare all-pairs loop vs. sort-then-scan",
        paradigm: "Brute Force vs. Sort",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "Pairs checked: n(n - 1) / 2 ∈ Θ(n²)",
          complexitySummary: "Brute force Θ(n²) vs. Merge Sort + linear scan Θ(n log n)",
          masterTheoremNote: "Measured crossover on this machine is N0 = 48 (time) and N0 = 8 (comparisons).",
          defenseTakeaway: "Small batches (N < 48) still favor brute force because it allocates zero extra lists.",
        },
      },
      {
        caseId: 1,
        taskId: "1-3",
        slug: "1-3",
        code: "Task 1.3",
        title: "No-Fly Zone Lookup",
        subtitle: "Linear vs. iterative & recursive binary search",
        paradigm: "Decrease & Conquer",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "T(n) = T(n/2) + Θ(1) => Θ(log n)",
          complexitySummary: "Linear Θ(n) vs. Binary Θ(log n). Calls @ 10^6: 21 (with -1 base) / 20 (without).",
          masterTheoremNote: "Master Theorem Case 2: a = 1, b = 2, n^0 = 1.",
          defenseTakeaway: "Sorting first beats linear searches once queries hit q >= 40 avg (q >= 20 worst) at N = 10^6.",
        },
      },
      {
        caseId: 1,
        taskId: "1-4",
        slug: "1-4",
        code: "Task 1.4",
        title: "Merge Flight Updates",
        subtitle: "Append+sort vs. two-pointer vs. binary insert+shift",
        paradigm: "Merging",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "Two-pointer comparisons: min(n, m) best, n + m - 1 worst",
          complexitySummary: "A: Θ((n+m)log(n+m)) | B: Θ(n+m) | C: Θ(m log n + m·n) shifts",
          masterTheoremNote: "Two-pointer stays linear across all update sizes.",
          defenseTakeaway: "At n = 10,000, Strategy B takes <= 2.5 ms while Strategy C makes 50.4M array shifts when m = n.",
        },
      },
    ],
  },
  {
    caseId: 2,
    sectorCode: "Case 2",
    name: "Cargo Loading",
    summary: "Pack divisible supplies, mixed cargo, 0/1 crates, and dual-drone loads.",
    accentHex: "#C07D28",
    tasks: [
      {
        caseId: 2,
        taskId: "2-1",
        slug: "2-1",
        code: "Task 2.1",
        title: "Fractional Cargo & Hand-Trace",
        subtitle: "Value/weight ratio greedy & W = 100 example",
        paradigm: "Greedy",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "W=100 Hand-Trace: Greedy = 250 | Hybrid Opt = 280 | Fractional UB = 292",
          complexitySummary: "Θ(n log n) sort + Θ(n) fill",
          masterTheoremNote: "Exchange argument guarantees value/weight order is optimal for divisible cargo.",
          defenseTakeaway: "Highest-value and lowest-weight rules both lose on simple counterexamples.",
        },
      },
      {
        caseId: 2,
        taskId: "2-2",
        slug: "2-2",
        code: "Task 2.2",
        title: "Hybrid Mixed Cargo",
        subtitle: "2^k crate subsets + prefix binary search",
        paradigm: "Search + Binary Search",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "Naive O(2^k · m log m) vs. Optimized O(m log m + 2^k log m)",
          complexitySummary: "5,468× to 90,818× fewer ops at k = 20, m = 10^5",
          masterTheoremNote: "2^35 ≈ 3.44×10^10 subsets is too slow, so k = 35 switches to a fast heuristic.",
          defenseTakeaway: "Prefix weight/value arrays let each subset fill divisible stock in O(log m).",
        },
      },
      {
        caseId: 2,
        taskId: "2-3",
        slug: "2-3",
        code: "Task 2.3",
        title: "0/1 Knapsack Stress Test",
        subtitle: "200 random trials: Greedy vs. 2^n & DP",
        paradigm: "Dynamic Programming",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "dp[i][w] = max(dp[i-1][w], dp[i-1][w - w_i] + v_i)",
          complexitySummary: "DP O(nW) vs. Exhaustive O(2^n)",
          masterTheoremNote: "Across 200 trials (n = 12), ratio-greedy missed the optimum 47.5% of the time (max gap 10.89%).",
          defenseTakeaway: "DP matches 2^n exactly and is much faster whenever integer capacity W isn't huge.",
        },
      },
      {
        caseId: 2,
        taskId: "2-4",
        slug: "2-4",
        code: "Task 2.4",
        title: "Dual-Drone Loading",
        subtitle: "Sequential greedy vs. 3^n vs. (W1+W2) bound",
        paradigm: "3^n Search",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "Failing case: Greedy 30 < Exact 3^n 33 <= (W1+W2) UB 36.5",
          complexitySummary: "Sequential O(n log n) vs. Exact Θ(3^n)",
          masterTheoremNote: "Pooling W1 + W2 relaxes both crate splits and the separate drone bin limit.",
          defenseTakeaway: "Drone 1 filling greedily can block a better two-drone balance.",
        },
      },
    ],
  },
  {
    caseId: 3,
    sectorCode: "Case 3",
    name: "Battery & Flight Paths",
    summary: "Tower of Hanoi battery moves, wear cost proofs, canyon hops, and min-max sensors.",
    accentHex: "#6F5891",
    tasks: [
      {
        caseId: 3,
        taskId: "3-1",
        slug: "3-1",
        code: "Task 3.1",
        title: "Battery Stack Re-indexing",
        subtitle: "Hanoi moves M(n) = 2^n - 1 at 45s per move",
        paradigm: "Recursion",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "M(n) = 2M(n - 1) + 1 => 2^n - 1 moves",
          complexitySummary: "Θ(2^n): n=5 (23.3m), n=10 (12.8h), n=20 (546.1 days)",
          masterTheoremNote: "Master Theorem doesn't fit because size drops by n - 1, not n / b.",
          defenseTakeaway: "Keep real stacks at n <= 8 so transfers finish in a reasonable shift.",
        },
      },
      {
        caseId: 3,
        taskId: "3-2",
        slug: "3-2",
        code: "Task 3.2",
        title: "Battery Wear Cost",
        subtitle: "Induction proof for C(n) = 2^(n+1) - n - 2",
        paradigm: "Induction",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "C(n) = Σ i · 2^(n-i) = 2^(n+1) - n - 2",
          complexitySummary: "Checked exact for n = 1..10",
          masterTheoremNote: "Modules 1 and 2 always tie for highest total wear (2^(n-1) credits) when n >= 2.",
          defenseTakeaway: "Module 1 moves most often (2^(n-1) times), catching up to heavier Module 2.",
        },
      },
      {
        caseId: 3,
        taskId: "3-3",
        slug: "3-3",
        code: "Task 3.3",
        title: "Canyon Waypoint Hops",
        subtitle: "n = 6 call tree vs. O(n) DP through n = 40",
        paradigm: "Recursion vs. DP",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "T(n) = T(n-1) + T(n-2) + 1 | 2^(n/2) <= T(n) <= 2^n",
          complexitySummary: "n=40: Naive 204.7M calls (12.52s) vs. DP 38 ops (0.008ms)",
          masterTheoremNote: "At n = 6, recursion makes 15 calls and computes R(3) 3 separate times.",
          defenseTakeaway: "A bottom-up loop removes all duplicate work in Θ(n) time and O(1) memory.",
        },
      },
      {
        caseId: 3,
        taskId: "3-4",
        slug: "3-4",
        code: "Task 3.4",
        title: "Min-Max Sensor Calibration",
        subtitle: "Two passes (2n-2) vs. D&C tournament (1.5n-2)",
        paradigm: "Divide & Conquer",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "C(n) = 2C(n/2) + 2, C(2)=1 => 1.5n - 2 comparisons",
          complexitySummary: "Both Θ(n); tournament cuts comparisons by 25%",
          masterTheoremNote: "Master Theorem Case 1 applies: a = 2, b = 2, leaf work dominates f(n) = 2.",
          defenseTakeaway: "Saves 512 comparisons at n = 1024 without changing the linear Θ(n) order.",
        },
      },
    ],
  },
  {
    caseId: 4,
    sectorCode: "Case 4",
    name: "Code Audit (F1–F9)",
    summary: "Find complexities for F1–F9, fix infinite loops, and speed up exponential functions.",
    accentHex: "#BE5450",
    tasks: [
      {
        caseId: 4,
        taskId: "4-1",
        slug: "4-1",
        code: "Task 4.1",
        title: "F1–F9 Complexity Audit",
        subtitle: "Loops, recurrences, and Master Theorem checks",
        paradigm: "Analysis",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "F1:n², F2:n, F3:n log n, F4:n log n, F5:2^n, F6:n², F7:∞, F8:∞, F9:n²",
          complexitySummary: "F4 (Case 2) & F6 (Case 3) fit Master Theorem; F5 & F8 do not",
          masterTheoremNote: "Master Theorem doesn't work when recursive calls subtract 1 instead of dividing.",
          defenseTakeaway: "F7 and F8 fail to terminate on normal inputs unless patched first.",
        },
      },
      {
        caseId: 4,
        taskId: "4-2",
        slug: "4-2",
        code: "Task 4.2",
        title: "Fix Infinite Loops",
        subtitle: "Trigger and patch bugs in F7, F8, and F5",
        paradigm: "Debugging",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "F7: j=j/2 -> j*=2 (n log n) | F8: n==1 -> n<=1 (φ^n)",
          complexitySummary: "All functions terminate safely for n >= 0 once patched",
          masterTheoremNote: "Integer division 1 / 2 == 0 freezes F7 at j = 0 whenever n >= 1.",
          defenseTakeaway: "Checking n == 1 in F8 skips n = 0 and causes k(2) -> k(0) -> k(-1) forever.",
        },
      },
      {
        caseId: 4,
        taskId: "4-3",
        slug: "4-3",
        code: "Task 4.3",
        title: "Optimize Slowest Code",
        subtitle: "Collapse F5 (2^n -> Θ(1)) & F8 (φ^n -> O(n) / O(log n))",
        paradigm: "Optimization",
        isLive: true,
        mathProof: {
          recurrenceOrFormula: "F5(40): ~54.2h est. -> 0.002ms Θ(1) | F8(40): 20.56s -> 0.008ms",
          complexitySummary: "Iterative DP solves F8 in O(n); 2×2 matrix power solves it in O(log n)",
          masterTheoremNote: "2×2 matrix squaring [[1,1],[1,0]]^n halves exponent log₂ n times.",
          defenseTakeaway: "F5(40) needs 2.2T calls (~54h), so we measure up to n=24 and extrapolate past timeout.",
        },
      },
    ],
  },
];

export function getSector(caseId: number): SectorCatalog | undefined {
  return SKYNETIX_SECTORS.find((s) => s.caseId === caseId);
}

export function getTaskCatalog(caseId: number, taskId: string): TaskCatalogEntry | undefined {
  return getSector(caseId)?.tasks.find((t) => t.taskId === taskId);
}
