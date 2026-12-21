<template>
  <!-- See https://www.chartjs.org/docs/latest/configuration/responsive.html#important-note -->
  <div style="position: relative; height: 70vh">
    <canvas
      ref="submissions_over_time_canvas"
      role="img"
      aria-label="Bugs exposed histogram"
    ></canvas>
  </div>
</template>

<script lang="ts">
import * as ag_cli from "ag-client-typescript";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  Tooltip,
} from "chart.js";
import { SafeMap } from "@/safe_map";
import { assert_not_null } from "@/utils";
import {
  PropType,
  Ref,
  ref,
  shallowRef,
  onMounted,
  onUnmounted,
  watch,
  defineComponent,
} from "vue";

Chart.register(BarElement, BarController, CategoryScale);

Chart.register(Legend, Tooltip);

export default defineComponent({
  name: "BugsExposedHistogram",
  props: {
    mutation_test_suite: {
      type: ag_cli.MutationTestSuite as PropType<ag_cli.MutationTestSuite>,
      required: true,
    },
    ultimate_submission_entries: {
      type: Array as PropType<ag_cli.FullUltimateSubmissionResult[]>,
      required: true,
    },
  },
  setup(props) {
    const submissions_over_time_canvas = ref(
      null,
    ) as Ref<HTMLCanvasElement | null>;

    // Chart.js doesn't work with reactive proxies of its objects.
    const d_chart = shallowRef(null) as Ref<Chart | null>;

    onMounted(() => {
      create_chart();
    });

    onUnmounted(() => {
      d_chart.value?.destroy();
    });

    const on_mutation_test_suite_change = () => {
      if (d_chart.value !== null) {
        d_chart.value.data = get_data();
        d_chart.value.update();
      }
    };

    const on_ultimate_submission_entries_change = () => {
      if (d_chart.value !== null) {
        d_chart.value.data = get_data();
        d_chart.value.update();
      }
    };

    const get_data = () => {
      const bug_counts = buggy_impl_exposed_count();
      return {
        labels: Array.from(bug_counts.keys()),
        datasets: [
          {
            label: "# Students who exposed the bug",
            backgroundColor: "#38C1C7",
            data: Array.from(bug_counts.values()),
          },
        ],
      };
    };

    const create_chart = () => {
      const context = (<HTMLCanvasElement>(
        submissions_over_time_canvas.value
      )).getContext("2d");
      assert_not_null(context);
      d_chart.value = new Chart(context, {
        type: "bar",
        data: get_data(),
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: {
              title: {
                display: true,
                text: "Bug Name",
              },
            },
            y: {
              ticks: {
                // Only use integer y ticks
                callback: (value) =>
                  Number(value) % 1 === 0 ? value : undefined,
              },
              title: {
                display: true,
                text: "# of Students who exposed the bug",
              },
            },
          },
        },
      });
    };

    const buggy_impl_exposed_count = () => {
      const counts = new SafeMap<string, number>();
      for (const bug_name of props.mutation_test_suite.buggy_impl_names) {
        counts.set(bug_name, 0);
      }
      for (const entry of props.ultimate_submission_entries) {
        if (entry.ultimate_submission === null) {
          continue;
        }
        const mutation_test_suite_results =
          entry.ultimate_submission.results.mutation_test_suite_results;
        for (const suite_result of mutation_test_suite_results) {
          if (
            suite_result.mutation_test_suite_pk !== props.mutation_test_suite.pk
          ) {
            continue;
          }
          for (const bug_name of suite_result.bugs_exposed ?? []) {
            counts.set(bug_name, counts.get(bug_name, 0) + 1);
          }
        }
      }
      return counts;
    };

    watch(() => props.mutation_test_suite, on_mutation_test_suite_change);

    watch(
      () => props.ultimate_submission_entries,
      on_ultimate_submission_entries_change,
      { deep: 1 },
    );

    return {
      d_chart,
      on_mutation_test_suite_change,
      on_ultimate_submission_entries_change,
      get_data,
      create_chart,
      buggy_impl_exposed_count,
      submissions_over_time_canvas,
    };
  },
});
</script>
