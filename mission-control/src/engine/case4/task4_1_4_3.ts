import type { SoundCue, StepAction, StepCounters, TraceRun, TraceStep } from "../types";

export type FragmentId = "F1" | "F2" | "F3" | "F4" | "F5" | "F6" | "F7" | "F8" | "F9";
export type FragmentVariant =
  | "original"
  | "patched"
  | "optimized_o1"
  | "optimized_dp"
  | "optimized_matrix";

export interface FragmentMeta {
  id: FragmentId;
  name: string;
  tightTheta: string;
  patchedTheta?: string;
  optimizedTheta?: string;
  masterTheoremVerdict: string;
  hasDefect: boolean;
  originalCode: string[];
  patchedCode?: string[];
  optimizedCode?: string[];
}

export interface Case4State {
  fragmentId: FragmentId;
  variant: FragmentVariant;
  n: number;
  reactorStatus: "nominal" | "warning" | "infinite_loop" | "optimized";
  loopVars: Record<string, number>;
  callStack: string[];
  stepCapReached: boolean;
  defectReason: string | null;
  returnValue: number | null;
  tightTheta: string;
  masterTheoremVerdict: string;
  matrixState?: [[number, number], [number, number]];
}

export const FRAGMENT_CATALOG: Record<FragmentId, FragmentMeta> = {
  F1: {
    id: "F1",
    name: "Triangular Nested Loop",
    tightTheta: "Θ(n²)",
    masterTheoremVerdict: "N/A (Iterative Summation: n(n+1)/2)",
    hasDefect: false,
    originalCode: [
      "for (int i = 1; i <= n; i++)",
      "  for (int j = 1; j <= i; j++)",
      "    work();",
    ],
  },
  F2: {
    id: "F2",
    name: "Halving Outer Loop, Linear Inner",
    tightTheta: "Θ(n)",
    masterTheoremVerdict: "N/A (Geometric Sum: n + n/2 + n/4 + ... < 2n)",
    hasDefect: false,
    originalCode: [
      "int i = n;",
      "while (i >= 1) {",
      "  for (int j = 1; j <= i; j++) work();",
      "  i = i / 2;",
      "}",
    ],
  },
  F3: {
    id: "F3",
    name: "Doubling Outer Loop, Full Inner",
    tightTheta: "Θ(n log n)",
    masterTheoremVerdict: "N/A (Logarithmic Outer Stride: (⌊log2 n⌋ + 1) · n)",
    hasDefect: false,
    originalCode: [
      "for (int i = 1; i <= n; i = i * 2)",
      "  for (int j = 1; j <= n; j++)",
      "    work();",
    ],
  },
  F4: {
    id: "F4",
    name: "Binary Divide & Conquer + Linear Work",
    tightTheta: "Θ(n log n)",
    masterTheoremVerdict: "Master Theorem Case 2: a=2, b=2, f(n)=n = Θ(n^1)",
    hasDefect: false,
    originalCode: [
      "int f(int n) {",
      "  if (n <= 1) return 1;",
      "  for (int i = 1; i <= n; i++) work();",
      "  return f(n / 2) + f(n / 2);",
      "}",
    ],
  },
  F5: {
    id: "F5",
    name: "Twin Decrement Recursion",
    tightTheta: "Θ(2^n)",
    patchedTheta: "Θ(2^n) (n <= 0 Hardened)",
    optimizedTheta: "Θ(1) Algebraic Zero / O(log n) 2^n",
    masterTheoremVerdict: "Violates Master Theorem: subtractive T(n-1) step",
    hasDefect: true,
    originalCode: [
      "int g(int n) {",
      "  if (n == 0) return 0;",
      "  return g(n - 1) + g(n - 1);",
      "}",
    ],
    patchedCode: [
      "int g_safe(int n) {",
      "  if (n <= 0) return 0;",
      "  return g_safe(n - 1) + g_safe(n - 1);",
      "}",
    ],
    optimizedCode: [
      "int g_optimized(int n) {",
      "  // g(0) = 0 => 2^n * g(0) == 0 for all n >= 0",
      "  return 0;  // Θ(1) algebraic reduction!",
      "}",
    ],
  },
  F6: {
    id: "F6",
    name: "One-Third Shrink + Quadratic Work",
    tightTheta: "Θ(n²)",
    masterTheoremVerdict: "Master Theorem Case 3: a=1, b=3, n^0=1, f(n)=n² dominates",
    hasDefect: false,
    originalCode: [
      "int h(int n) {",
      "  if (n <= 1) return 1;",
      "  for (int i = 1; i <= n * n; i++) work();",
      "  return h(n / 3);",
      "}",
    ],
  },
  F7: {
    id: "F7",
    name: "Halving Step From j=1",
    tightTheta: "Infinite Loop (n >= 1)",
    patchedTheta: "Θ(n log n) with j *= 2",
    masterTheoremVerdict: "Defective C/C++ integer truncation 1 / 2 == 0",
    hasDefect: true,
    originalCode: [
      "for (int i = 1; i <= n; i++)",
      "  for (int j = 1; j <= n; j = j / 2)  // BUG: 1/2 -> 0 forever!",
      "    work();",
    ],
    patchedCode: [
      "for (int i = 1; i <= n; i++)",
      "  for (int j = 1; j <= n; j = j * 2)  // PATCHED: geometric stride",
      "    work();",
    ],
  },
  F8: {
    id: "F8",
    name: "Missing Base Case Fibonacci",
    tightTheta: "Infinite Recursion (n != 1)",
    patchedTheta: "Θ(φ^n) with n <= 1",
    optimizedTheta: "Θ(n) Iterative DP / Θ(log n) 2×2 Matrix",
    masterTheoremVerdict: "Violates Master Theorem: unequal subtractive steps (n-1, n-2)",
    hasDefect: true,
    originalCode: [
      "int k(int n) {",
      "  if (n == 1) return 1;  // BUG: skips n=0 and even n >= 2!",
      "  return k(n - 1) + k(n - 2);",
      "}",
    ],
    patchedCode: [
      "int k_patched(int n) {",
      "  if (n <= 1) return 1;  // PATCHED base case",
      "  return k_patched(n - 1) + k_patched(n - 2);",
      "}",
    ],
    optimizedCode: [
      "int k_fast(int n) {",
      "  if (n <= 1) return 1;",
      "  // Either DP loop (Θ(n)) or 2x2 Matrix Power (Θ(log n))",
      "  return matrix_fib_or_dp(n);",
      "}",
    ],
  },
  F9: {
    id: "F9",
    name: "Sequential Linear + Quadratic Loops",
    tightTheta: "Θ(n²)",
    masterTheoremVerdict: "N/A (Sequential dominance: max(Θ(n), Θ(n²)) = Θ(n²))",
    hasDefect: false,
    originalCode: [
      "for (int i = 1; i <= n; i++) work();",
      "for (int i = 1; i <= n; i++)",
      "  for (int j = 1; j <= n; j++) work();",
    ],
  },
};

export function generateFragmentTrace(
  fragmentId: FragmentId,
  nInput: number,
  variant: FragmentVariant = "original"
): TraceRun<Case4State> {
  const meta = FRAGMENT_CATALOG[fragmentId];
  const n = Math.round(nInput);

  const codeLines =
    variant === "patched" && meta.patchedCode
      ? meta.patchedCode
      : variant.startsWith("optimized") && meta.optimizedCode
        ? meta.optimizedCode
        : meta.originalCode;

  const tightTheta =
    variant === "patched" && meta.patchedTheta
      ? meta.patchedTheta
      : variant.startsWith("optimized") && meta.optimizedTheta
        ? meta.optimizedTheta
        : meta.tightTheta;

  let masterTheoremVerdict = meta.masterTheoremVerdict;
  if (fragmentId === "F7" && variant === "patched") {
    masterTheoremVerdict =
      "Patched geometric stride (j *= 2): inner loop finishes in ⌊log2 n⌋ + 1 steps → Θ(n log n).";
  } else if (fragmentId === "F8" && variant === "patched") {
    masterTheoremVerdict =
      "Patched base check (n <= 1): stops negative recursion cleanly; overlapping calls keep Θ(φ^n).";
  } else if (fragmentId === "F8" && variant === "optimized_dp") {
    masterTheoremVerdict =
      "Iterative bottom-up DP: caches prev1/prev2 to cut exponential calls to n - 1 additions Θ(n).";
  } else if (fragmentId === "F8" && variant === "optimized_matrix") {
    masterTheoremVerdict =
      "2×2 Matrix exponentiation: binary squaring computes F_{n+1} in ⌊log2 n⌋ + 1 steps Θ(log n).";
  } else if (fragmentId === "F5" && variant === "patched") {
    masterTheoremVerdict =
      "Hardened base guard (n <= 0): terminates safely on negative n; unoptimized recursion stays Θ(2^n).";
  } else if (fragmentId === "F5" && variant === "optimized_o1") {
    masterTheoremVerdict =
      "Algebraic reduction g(0) = 0 ⇒ 2^n · g(0) = 0: collapses Θ(2^n) recursion to constant Θ(1).";
  }

  const steps: TraceStep<Case4State>[] = [];
  const counters: StepCounters = {
    comparisons: 0,
    swaps: 0,
    shifts: 0,
    recursiveCalls: 0,
    workOps: 0,
  };

  let reactorStatus: Case4State["reactorStatus"] =
    variant.startsWith("optimized") ? "optimized" : "nominal";
  let defectReason: string | null = null;
  let stepCapReached = false;
  let returnValue: number | null = null;
  const callStack: string[] = [];
  let matrixState: [[number, number], [number, number]] | undefined = undefined;

  const push = (
    action: StepAction,
    activeLine: number,
    narrator: string,
    soundCue: SoundCue,
    loopVars: Record<string, number> = {}
  ) => {
    steps.push({
      stepIndex: steps.length,
      action,
      activeLine: Math.max(1, Math.min(codeLines.length, activeLine)),
      narrator,
      counters: { ...counters },
      soundCue,
      state: {
        fragmentId,
        variant,
        n,
        reactorStatus,
        loopVars: { ...loopVars },
        callStack: [...callStack],
        stepCapReached,
        defectReason,
        returnValue,
        tightTheta,
        masterTheoremVerdict,
        matrixState: matrixState
          ? [
              [...matrixState[0]] as [number, number],
              [...matrixState[1]] as [number, number],
            ]
          : undefined,
      },
    });
  };

  push(
    "init",
    1,
    `Running ${fragmentId} (${variant}) with n = ${n}`,
    "none",
    { n }
  );

  if (fragmentId === "F1") {
    const safeN = Math.max(0, Math.min(16, n));
    for (let i = 1; i <= safeN; i++) {
      counters.workOps += i;
      push("compare", 2, `Outer i=${i}: executed ${i} inner work() ops (total ${counters.workOps}).`, "compare", { i, innerOps: i });
    }
    returnValue = counters.workOps;
  } else if (fragmentId === "F2") {
    let i = Math.max(0, Math.min(32, n));
    while (i >= 1) {
      counters.workOps += i;
      push("compare", 3, `Outer i=${i}: inner loop performed ${i} work() ops -> halving i to ${Math.floor(i / 2)}.`, "compare", { i });
      i = Math.floor(i / 2);
    }
    returnValue = counters.workOps;
  } else if (fragmentId === "F3") {
    const safeN = Math.max(0, Math.min(16, n));
    for (let i = 1; i <= safeN; i *= 2) {
      counters.workOps += safeN;
      push("compare", 2, `Outer stride i=${i}: full inner pass adds ${safeN} work() ops (total ${counters.workOps}).`, "compare", { i, n: safeN });
    }
    returnValue = counters.workOps;
  } else if (fragmentId === "F4") {
    const safeN = Math.max(0, Math.min(16, n));
    const solveF4 = (x: number, depth: number): number => {
      counters.recursiveCalls += 1;
      callStack.push(`f(${x})`);
      if (x <= 1) {
        if (steps.length < 48) {
          push("found", 2, `Base f(${x}) = 1.`, "tick", { x, depth });
        }
        callStack.pop();
        return 1;
      }
      counters.workOps += x;
      if (steps.length < 48) {
        push("recurse", 3, `f(${x}): +${x} work() ops -> splitting into 2 · f(${Math.floor(x / 2)}).`, "compare", { x, depth });
      }
      const res = solveF4(Math.floor(x / 2), depth + 1) + solveF4(Math.floor(x / 2), depth + 1);
      callStack.pop();
      return res;
    };
    returnValue = solveF4(safeN, 0);
  } else if (fragmentId === "F5") {
    if (variant === "optimized_o1") {
      counters.workOps += 1;
      returnValue = 0;
      reactorStatus = "optimized";
      push(
        "found",
        3,
        `Simplified: g(${n}) = 2^${n} · g(0) = 0 in 1 step (vs ${(Math.pow(2, Math.min(40, Math.max(0, n)) + 1) - 1).toLocaleString()} calls).`,
        "success",
        { n, res: 0 }
      );
    } else if (n < 0 && variant === "original") {
      reactorStatus = "warning";
      stepCapReached = true;
      for (let d = 0; d < 10; d++) {
        counters.recursiveCalls += 1;
        callStack.push(`g(${n - d})`);
      }
      reactorStatus = "infinite_loop";
      defectReason = "Base check n == 0 misses negative inputs, so g(-1) keeps recursing.";
      push("alarm", 3, `Infinite recursion: ${defectReason}`, "alarm", { currentX: n - 9 });
    } else if (n <= 0 && variant === "patched") {
      counters.recursiveCalls = 1;
      returnValue = 0;
      push("found", 2, `Fixed check (n <= 0) returns 0 in 1 call.`, "success", { x: n });
    } else {
      const capN = Math.max(0, Math.min(7, n));
      const solveF5 = (x: number): number => {
        counters.recursiveCalls += 1;
        if (x <= 0) return 0;
        if (steps.length < 35) {
          callStack.push(`g(${x})`);
          push("recurse", 3, `g(${x}) splitting into g(${x - 1}) + g(${x - 1}).`, "tick", { x });
        }
        const ans = solveF5(x - 1) + solveF5(x - 1);
        callStack.pop();
        return ans;
      };
      returnValue = solveF5(capN);
      if (n > 7) {
        stepCapReached = true;
        reactorStatus = "warning";
        defectReason = `Capped at n=7 (${counters.recursiveCalls} calls shown) so the browser stays fast; full n=${n} estimate (~54.2h) is in Notes & Charts.`;
      }
    }
  } else if (fragmentId === "F6") {
    const safeN = Math.max(0, Math.min(16, n));
    const solveF6 = (x: number): number => {
      counters.recursiveCalls += 1;
      callStack.push(`h(${x})`);
      if (x <= 1) {
        push("found", 2, `Base h(${x}) = 1.`, "tick", { x });
        callStack.pop();
        return 1;
      }
      const sq = x * x;
      counters.workOps += sq;
      push("recurse", 3, `h(${x}): +${sq} quadratic work() ops -> descending to h(${Math.floor(x / 3)}).`, "compare", { x, workAdded: sq });
      const res = solveF6(Math.floor(x / 3));
      callStack.pop();
      return res;
    };
    returnValue = solveF6(safeN);
  } else if (fragmentId === "F7") {
    if (variant === "original" && n >= 1) {
      let j = 1;
      for (let tick = 1; tick <= 12; tick++) {
        counters.workOps += 1;
        if (tick === 1) {
          push("compare", 3, `Entered j=${j} <= ${n}; work() (1 op).`, "compare", { i: 1, j });
        } else {
          push(
            "alarm",
            2,
            `Tick #${tick}: j = 1 // 2 stays 0 <= ${n}.`,
            "alarm",
            { i: 1, j }
          );
        }
        j = Math.floor(j / 2);
      }
      reactorStatus = "infinite_loop";
      stepCapReached = true;
      defectReason = "Integer division j = j / 2 drops j to 0 on step 1, keeping j <= n true.";
      push("alarm", 2, `Infinite loop (stopped at 12 ticks): ${defectReason}`, "alarm", { i: 1, j: 0 });
    } else {
      const safeN = Math.max(0, Math.min(32, n));
      for (let i = 1; i <= safeN; i++) {
        let j = 1;
        let inner = 0;
        while (j <= safeN) {
          counters.workOps += 1;
          inner += 1;
          j *= 2;
        }
        if (i <= 4 || i === safeN) {
          push("compare", 2, `Outer i=${i}: j*=2 finished in ${inner} steps (${counters.workOps} total).`, "compare", { i, inner });
        }
      }
      returnValue = counters.workOps;
    }
  } else if (fragmentId === "F8") {
    if (variant === "original" && n !== 1) {
      let x = n;
      for (let frame = 1; frame <= 10; frame++) {
        counters.recursiveCalls += 1;
        callStack.push(`k(${x})`);
        if (x === 1) break;
        push(
          frame > 3 ? "alarm" : "recurse",
          3,
          `k(${x}) missed base n==1 -> calls k(${x - 1}) and k(${x - 2}).`,
          frame > 3 ? "alarm" : "tick",
          { x }
        );
        x = x === 2 ? 0 : x - 1;
      }
      reactorStatus = "infinite_loop";
      stepCapReached = true;
      defectReason = `Base check (n == 1) misses n <= 0; n=${n} recurses past 0 (k(0), k(-1), ...).`;
      push("alarm", 2, `Infinite recursion: ${defectReason}`, "alarm", { x });
    } else if (variant === "optimized_dp") {
      reactorStatus = "optimized";
      if (n <= 1) {
        counters.workOps = 1;
        returnValue = 1;
        push("found", 2, `DP base n=${n} -> return 1.`, "success", { n, res: 1 });
      } else {
        let prev2 = 1;
        let prev1 = 1;
        const safeN = Math.min(45, n);
        for (let k = 2; k <= safeN; k++) {
          counters.workOps += 1;
          const next = prev1 + prev2;
          prev2 = prev1;
          prev1 = next;
          if (k <= 6 || k >= safeN - 3 || k % 5 === 0) {
            push("accept", 4, `DP step k=${k}: ${prev2} + prev -> ${prev1}.`, "latch", { k, prev1 });
          }
        }
        returnValue = prev1;
      }
    } else if (variant === "optimized_matrix") {
      reactorStatus = "optimized";
      if (n <= 1) {
        counters.workOps = 1;
        returnValue = 1;
        push("found", 2, `Matrix base n=${n} -> 1.`, "success", { n });
      } else {
        const mul = (
          a: [[number, number], [number, number]],
          b: [[number, number], [number, number]]
        ): [[number, number], [number, number]] => {
          counters.workOps += 8;
          return [
            [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
            [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]],
          ];
        };
        let res: [[number, number], [number, number]] = [
          [1, 0],
          [0, 1],
        ];
        let base: [[number, number], [number, number]] = [
          [1, 1],
          [1, 0],
        ];
        let exp = Math.min(45, n);
        while (exp > 0) {
          if (exp & 1) {
            res = mul(res, base);
            matrixState = res;
            push("accept", 4, `Odd bit (exp=${exp}): multiplied result -> F = ${res[0][0]}.`, "latch", { exp, f: res[0][0] });
          }
          exp >>= 1;
          if (exp > 0) {
            base = mul(base, base);
            matrixState = base;
            push("compare", 4, `Squared matrix (${exp} left).`, "compare", { exp });
          }
        }
        matrixState = res;
        returnValue = res[0][0];
      }
    } else {
      // Patched exponential recursion up to n <= 10 (to match exact Python F8(10) = 89, 177 calls!)
      const safeN = Math.max(0, Math.min(10, n));
      const solveF8 = (x: number): number => {
        counters.recursiveCalls += 1;
        if (x <= 1) return 1;
        if (steps.length < 36) {
          push("recurse", 3, `k_patched(${x}): computing k(${x - 1}) + k(${x - 2}).`, "tick", { x });
        }
        return solveF8(x - 1) + solveF8(x - 2);
      };
      returnValue = solveF8(safeN);
      if (n > 10) {
        stepCapReached = true;
        reactorStatus = "warning";
        defectReason = `Capped at n=10 (${counters.recursiveCalls} calls shown) for smooth playback; full n=40 took 331,160,281 calls (20.56s) in Python.`;
      }
    }
  } else {
    // F9
    const safeN = Math.max(0, Math.min(12, n));
    counters.workOps += safeN;
    push("compare", 1, `Loop 1 completed ${safeN} linear ops.`, "compare", { phase: 1, n: safeN });
    for (let i = 1; i <= safeN; i++) {
      counters.workOps += safeN;
      push("compare", 3, `Quadratic row ${i}/${safeN}: +${safeN} ops (total ${counters.workOps}).`, "compare", { i, ops: counters.workOps });
    }
    returnValue = counters.workOps;
  }

  if (reactorStatus !== "infinite_loop") {
    push(
      "done",
      codeLines.length,
      `Done (${fragmentId}, ${variant}): return=${returnValue ?? 0}, ops=${counters.workOps}, calls=${counters.recursiveCalls}.`,
      "success",
      { n, returnValue: returnValue ?? 0 }
    );
  }

  return {
    algorithmId: `${fragmentId}:${variant}`,
    algorithmName: `${fragmentId}: ${meta.name} (${variant})`,
    complexityLabel: tightTheta,
    codeLines,
    steps,
    summary: {
      returnValue: returnValue ?? -1,
      workOps: counters.workOps,
      recursiveCalls: counters.recursiveCalls,
      reactorStatus,
    },
  };
}
