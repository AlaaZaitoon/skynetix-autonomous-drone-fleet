export type AuditRunEntry =
  | {
      n: number;
      return_value: number;
      work_ops: number;
      recursive_calls: number;
      elapsed_ms: number;
      tight_theta: string;
    }
  | {
      n: number;
      status: string;
      reason: string;
      steps_before_abort: number;
      tight_theta: string;
    };

export interface RecursionTreeNode {
  n: number;
  value: number;
  children: RecursionTreeNode[];
}

export interface BenchmarksPayload {
  meta: {
    project: string;
    mode: string;
    python_version: string;
    platform: string;
    generated_at_utc: string;
  };
  case_1: {
    task_1_1: {
      small_inputs: Array<{
        n: number;
        distribution: string;
        algorithm: string;
        comparisons: number;
        swaps: number;
        shifts: number;
        recursive_calls: number;
        elapsed_ms: number;
        extra: Record<string, unknown>;
      }>;
      nearly_sorted_k_sweep: Array<{
        n: number;
        k_displaced: number;
        algorithm: string;
        comparisons: number;
        shifts: number;
        elapsed_ms: number;
        strategy_chosen: string | null;
      }>;
      two_hub_merge: {
        total_n: number;
        left_sort_comparisons: number;
        right_sort_comparisons: number;
        final_merge_comparisons: number;
        total_ms: number;
      };
      estimates_1e6_at_1e8_ops: Record<
        string,
        { operations: number; seconds: number }
      >;
    };
    task_1_2: {
      crossover_n0: number | null;
      crossover_n0_comparisons: number | null;
      rows: Array<{
        n: number;
        bruteforce_ms: number;
        sort_scan_ms: number;
        bruteforce_comparisons: number;
        sort_scan_comparisons: number;
        sort_scan_faster_time: boolean;
        sort_scan_fewer_comparisons: boolean;
      }>;
    };
    task_1_3: {
      theoretical_1e6: {
        n: number;
        log2_n: number;
        floor_log2_n: number;
        worst_case_comparisons: number;
        worst_case_calls_with_base_case: number;
        worst_case_calls_without_base_case: number;
        breakeven_q_avg_case: number;
        breakeven_q_worst_case: number;
      };
      theoretical_empirical_n: {
        n: number;
        breakeven_q_avg_case: number;
        breakeven_q_worst_case: number;
      };
      single_lookup_1e6: Record<
        string,
        {
          comparisons: number;
          recursive_calls: number;
          elapsed_ms: number;
          extra: Record<string, unknown>;
        }
      >;
      empirical_breakeven: Array<{
        n_emp: number;
        q: number;
        linear_total_ms: number;
        sort_plus_binary_ms: number;
        sort_only_ms: number;
        linear_comparisons: number;
        sort_comparisons: number;
        binary_query_comparisons_only: number;
        sort_plus_binary_total_comparisons: number;
        sort_plus_binary_fewer_comparisons: boolean;
        sort_plus_binary_wins: boolean;
      }>;
    };
    task_1_4: {
      master_size_n: number;
      regimes: Array<{
        regime: string;
        n: number;
        m: number;
        strategy: string;
        comparisons: number;
        shifts: number;
        recursive_calls: number;
        elapsed_ms: number;
      }>;
      recommendations: Record<string, string>;
    };
  };
  case_2: {
    task_2_1: {
      counterexamples: Record<
        string,
        {
          capacity: number;
          ratio_value: number;
          highest_value_result: number;
          lowest_weight_result: number;
          ratio_comparisons: number;
          highest_value_comparisons: number;
          lowest_weight_comparisons: number;
        }
      >;
      scaling: Array<{
        n: number;
        comparisons: number;
        elapsed_ms: number;
        total_value: number;
      }>;
    };
    task_2_2: {
      empirical_naive_vs_optimized: Array<{
        k: number;
        m: number;
        optimal_value: number;
        values_match: boolean;
        naive_ms: number;
        optimized_ms: number;
        naive_ops: number;
        optimized_ops: number;
      }>;
      estimates_k20_m1e5: {
        k: number;
        m: number;
        subsets_2_pow_k: number;
        naive_scan_ops: number;
        naive_resort_ops: number;
        optimized_ops: number;
        speedup_vs_scan: number;
        speedup_vs_resort: number;
        k35_subsets: number;
      };
      k35_fallback_demo: {
        k: number;
        m: number;
        capacity: number;
        heuristic_value: number;
        chosen_crates_count: number;
        elapsed_ms: number;
        candidates_evaluated: number;
      };
    };
    task_2_3: {
      counterexample_3_item: {
        capacity: number;
        greedy_01: number;
        exact_01_exhaustive: number;
        exact_01_dp: number;
        fractional_opt: number;
      };
      stress_test_n12: {
        num_instances: number;
        n: number;
        greedy_exact_optimal_count: number;
        greedy_exact_optimal_pct: number;
        avg_optimality_gap_pct: number;
        max_optimality_gap_pct: number;
        dp_matches_exhaustive_all: boolean;
        total_greedy_ms: number;
        total_exhaustive_ms: number;
        total_dp_ms: number;
        gap_distribution_pct: number[];
      };
    };
    task_2_4: {
      failing_instance: {
        w1: number;
        w2: number;
        greedy_value: number;
        greedy_drone1: string[];
        greedy_drone2: string[];
        exact_3n_value: number;
        exact_drone1: string[];
        exact_drone2: string[];
        upper_bound_value: number;
        states_evaluated: number;
      };
      random_trials: Array<{
        trial: number;
        n: number;
        w1: number;
        w2: number;
        greedy_value: number;
        exact_3n_value: number;
        upper_bound_value: number;
        greedy_gap_pct: number;
        ub_integrality_gap_pct: number;
        greedy_ms: number;
        exact_3n_ms: number;
      }>;
      summary: {
        trials: number;
        n_items: number;
        greedy_suboptimal_count: number;
        avg_greedy_gap_pct: number;
        avg_ub_gap_pct: number;
      };
    };
    hand_trace: {
      capacity_kg: number;
      items: Array<{
        name: string;
        type: string;
        weight_kg: number;
        value: number;
        ratio: number;
      }>;
      greedy_value: number;
      greedy_weight: number;
      greedy_selections: Array<{
        name: string;
        taken_weight: number;
        taken_value: number;
        fraction: number;
      }>;
      hybrid_optimal_value: number;
      hybrid_optimal_weight: number;
      hybrid_chosen_indivisible: string[];
      hybrid_divisible_value: number;
      fractional_upper_bound_value: number;
      fractional_selections: Array<{
        name: string;
        taken_weight: number;
        taken_value: number;
        fraction: number;
      }>;
      gap_hybrid_minus_greedy: number;
      gap_fractional_minus_hybrid: number;
    };
  };
  case_3: {
    task_3_1: {
      empirical_heights: Array<{
        n: number;
        moves: number;
        expected_2n_minus_1: number;
        recursive_calls: number;
        elapsed_ms: number;
      }>;
      transfer_time_45s: Array<{
        n: number;
        moves: number;
        seconds: number;
        minutes: number;
        hours: number;
        days: number;
      }>;
      recommended_max_stack_height: number;
    };
    task_3_2: {
      verification_table_1_to_10: Array<{
        n: number;
        total_moves: number;
        simulated_cost: number;
        closed_form_cost: number;
        matches_formula: boolean;
        max_wear_modules: number[];
        max_wear_cost: number;
      }>;
      detailed_n5: {
        n: number;
        total_moves: number;
        simulated_cost: number;
        closed_form_cost: number;
        per_module: Array<{
          module: number;
          moves: number;
          expected_moves: number;
          wear_cost: number;
        }>;
        max_wear_modules: number[];
        max_wear_cost: number;
      };
    };
    task_3_3: {
      recursion_tree_n6: {
        n: number;
        result: number;
        total_calls: number;
        subproblem_counts: Record<string, number>;
        tree: RecursionTreeNode;
      };
      benchmarks: Array<{
        n: number;
        result: number;
        naive_status: string;
        naive_calls: number;
        naive_ms: number;
        dp_ops: number;
        dp_ms: number;
        values_match: boolean;
      }>;
    };
    task_3_4: {
      comparisons_table: Array<{
        n: number;
        sequential_comparisons: number;
        divide_conquer_comparisons: number;
        exact_2n_minus_2: number;
        exact_3n_half_minus_2: number;
        reduction_pct: number;
        results_match: boolean;
        sequential_ms: number;
        divide_conquer_ms: number;
      }>;
    };
  };
  case_4: {
    task_4_1: {
      specs: Record<
        string,
        {
          name: string;
          basic_operation: string;
          tight_theta: string;
          recurrence: string;
          master_theorem: string;
          has_defect: boolean;
          defect_note?: string;
        }
      >;
      audit_runs: Record<string, AuditRunEntry>;
    };
    task_4_2: {
      defect_report: Array<{
        fragment: string;
        minimal_failing_input: string;
        bug_explanation: string;
        patched_code: string;
        revised_complexity: string;
      }>;
      patched_verification: {
        F7_n1_ops: number;
        F7_n16_ops: number;
        F8_n0: { value: number; calls: number };
        F8_n2: { value: number; calls: number };
        F8_n10: { value: number; calls: number };
      };
    };
    task_4_3: {
      f5_comparison: Array<{
        n: number;
        naive_status: string;
        naive_calls?: number;
        naive_calls_before_timeout?: number;
        theoretical_calls: number;
        naive_ms?: number;
        timeout_cap_sec?: number;
        extrapolated_naive_seconds: number;
        extrapolated_naive_hours?: number;
        optimized_o1_ms: number;
        general_ologn_ms: number;
      }>;
      f8_comparison: Array<{
        n: number;
        value: number;
        values_match: boolean;
        naive_status: string;
        naive_calls: number;
        naive_ms: number;
        dp_ops: number;
        dp_ms: number;
        matrix_ops: number;
        matrix_ms: number;
      }>;
    };
  };
}
