"use client";

import { useEffect, useState } from "react";
import type { BenchmarksPayload } from "@/types/benchmarks";

let cachedData: BenchmarksPayload | null = null;

export function useBenchmarkData() {
  const [data, setData] = useState<BenchmarksPayload | null>(cachedData);
  const [loading, setLoading] = useState<boolean>(cachedData === null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cachedData) return;
    let active = true;
    fetch("/data/benchmarks.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<BenchmarksPayload>;
      })
      .then((json) => {
        cachedData = json;
        if (active) {
          setData(json);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load benchmarks");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { data, loading, error };
}
