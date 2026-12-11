import type { SoundCue, StepAction, StepCounters, TraceRun, TraceStep } from "../types";

export interface PacketNode {
  idx: number;
  packetId: number;
  isDuplicate: boolean;
}

export interface Task12State {
  packets: PacketNode[];
  activePair: [number, number] | null;
  testedPairs: Array<[number, number]>;
  duplicatesFound: number[];
  phase: "pairwise" | "sorting" | "scanning" | "complete";
}

export type Task12Algorithm = "bruteforce" | "sort_scan";

const CODE_BY_ALG: Record<Task12Algorithm, { name: string; complexity: string; lines: string[] }> = {
  bruteforce: {
    name: "Brute-Force Pairwise Check",
    complexity: "Worst/All Cases Θ(N²)",
    lines: [
      "def detect_duplicates_bruteforce(packets):",
      "  duplicates = set()",
      "  for i in range(len(packets) - 1):",
      "    for j in range(i + 1, len(packets)):",
      "      if packets[i].id == packets[j].id:",
      "        duplicates.add(packets[i].id)",
      "  return sorted(duplicates)",
    ],
  },
  sort_scan: {
    name: "Sort-Then-Scan",
    complexity: "All Cases Θ(N log N)",
    lines: [
      "def detect_duplicates_sort_scan(packets):",
      "  ids = merge_sort([p.id for p in packets])",
      "  duplicates = []",
      "  for i in range(len(ids) - 1):",
      "    if ids[i] == ids[i + 1]:",
      "      duplicates.append(ids[i])",
      "  return duplicates",
    ],
  },
};

export function generateTask12Trace(
  packetIds: number[],
  algorithm: Task12Algorithm
): TraceRun<Task12State> {
  const meta = CODE_BY_ALG[algorithm];
  const packets: PacketNode[] = packetIds.map((packetId, idx) => ({
    idx,
    packetId,
    isDuplicate: false,
  }));
  const steps: TraceStep<Task12State>[] = [];
  const counters: StepCounters = {
    comparisons: 0,
    swaps: 0,
    shifts: 0,
    recursiveCalls: 0,
    workOps: 0,
  };
  const testedPairs: Array<[number, number]> = [];
  const dupSet = new Set<number>();

  const push = (
    action: StepAction,
    activeLine: number,
    narrator: string,
    soundCue: SoundCue,
    phase: Task12State["phase"],
    activePair: [number, number] | null = null
  ) => {
    steps.push({
      stepIndex: steps.length,
      action,
      activeLine,
      narrator,
      counters: { ...counters },
      soundCue,
      state: {
        packets: packets.map((p) => ({ ...p })),
        activePair,
        testedPairs: testedPairs.slice(-120),
        duplicatesFound: Array.from(dupSet).sort((a, b) => a - b),
        phase,
      },
    });
  };

  push("init", 1, `Checking ${packets.length} packet IDs for duplicates.`, "none", "pairwise");

  if (algorithm === "bruteforce") {
    for (let i = 0; i < packets.length - 1; i++) {
      for (let j = i + 1; j < packets.length; j++) {
        counters.comparisons += 1;
        testedPairs.push([i, j]);
        const match = packets[i].packetId === packets[j].packetId;
        if (match) {
          dupSet.add(packets[i].packetId);
          packets[i].isDuplicate = true;
          packets[j].isDuplicate = true;
          push(
            "alarm",
            6,
            `Duplicate #${packets[i].packetId} at slots (${i}, ${j}).`,
            "alarm",
            "pairwise",
            [i, j]
          );
        } else {
          push(
            "compare",
            5,
            `Comparing packet[${i}]=${packets[i].packetId} vs packet[${j}]=${packets[j].packetId} -> distinct.`,
            "compare",
            "pairwise",
            [i, j]
          );
        }
      }
    }
  } else {
    // Pure merge sort over packets array with visual steps
    const mergeSortRange = (low: number, high: number) => {
      counters.recursiveCalls += 1;
      if (low >= high) return;
      const mid = Math.floor((low + high) / 2);
      mergeSortRange(low, mid);
      mergeSortRange(mid + 1, high);
      const left = packets.slice(low, mid + 1);
      const right = packets.slice(mid + 1, high + 1);
      let i = 0;
      let j = 0;
      let k = low;
      while (i < left.length && j < right.length) {
        counters.comparisons += 1;
        if (left[i].packetId <= right[j].packetId) {
          packets[k++] = left[i++];
        } else {
          packets[k++] = right[j++];
        }
        counters.shifts += 1;
      }
      while (i < left.length) {
        packets[k++] = left[i++];
        counters.shifts += 1;
      }
      while (j < right.length) {
        packets[k++] = right[j++];
        counters.shifts += 1;
      }
      push(
        "shift",
        2,
        `Sorted telemetry window [${low}..${high}] by Packet ID.`,
        "swap",
        "sorting",
        [low, high]
      );
    };

    if (packets.length > 1) {
      mergeSortRange(0, packets.length - 1);
    }

    for (let i = 0; i < packets.length - 1; i++) {
      counters.comparisons += 1;
      testedPairs.push([i, i + 1]);
      if (packets[i].packetId === packets[i + 1].packetId) {
        dupSet.add(packets[i].packetId);
        packets[i].isDuplicate = true;
        packets[i + 1].isDuplicate = true;
        push(
          "alarm",
          6,
          `Duplicate adjacent match (${i}, ${i + 1}): #${packets[i].packetId}.`,
          "alarm",
          "scanning",
          [i, i + 1]
        );
      } else {
        push(
          "compare",
          5,
          `Linear scan (${i} vs ${i + 1}): ${packets[i].packetId} != ${packets[i + 1].packetId}.`,
          "compare",
          "scanning",
          [i, i + 1]
        );
      }
    }
  }

  const found = Array.from(dupSet).sort((a, b) => a - b);
  push(
    "done",
    meta.lines.length,
    found.length > 0
      ? `Audit complete: ${found.length} duplicate ID(s) flagged [${found.join(", ")}] in ${counters.comparisons} comparisons.`
      : `Audit complete: zero transmission echoes detected across ${counters.comparisons} comparisons.`,
    found.length > 0 ? "alarm" : "success",
    "complete"
  );

  return {
    algorithmId: algorithm,
    algorithmName: meta.name,
    complexityLabel: meta.complexity,
    codeLines: meta.lines,
    steps,
    summary: {
      comparisons: counters.comparisons,
      recursiveCalls: counters.recursiveCalls,
      duplicateCount: found.length,
    },
  };
}
