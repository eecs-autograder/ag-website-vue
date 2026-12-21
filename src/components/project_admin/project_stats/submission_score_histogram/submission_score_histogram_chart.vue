<template>
  <!-- See https://www.chartjs.org/docs/latest/configuration/responsive.html#important-note -->
  <div style="position: relative; height: 70vh">
    <canvas
      ref="submissions_over_time_canvas"
      role="img"
      aria-label="Submission score histogram"
    ></canvas>
  </div>
</template>

<script lang="ts">
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  Tooltip,
} from "chart.js";
import { assert_not_null } from "@/utils";
import {
  PropType,
  Ref,
  ref,
  shallowRef,
  computed,
  onMounted,
  onUnmounted,
  watch,
  defineComponent,
} from "vue";

Chart.register(BarElement, BarController, CategoryScale);

Chart.register(Legend, Tooltip);

export default defineComponent({
  name: "SubmissionScoreHistogramChart",
  props: {
    all_percentages: {
      type: Array as PropType<number[]>,
      required: true,
    },
    individual_percentages: {
      type: Array as PropType<number[]>,
      required: true,
    },
    group_percentages: {
      type: Array as PropType<number[]>,
      required: true,
    },
    num_buckets: {
      type: Number,
      required: true,
    },
  },
  setup(props) {
    const submissions_over_time_canvas = ref(
      null,
    ) as Ref<HTMLCanvasElement | null>;

    // Chart.js doesn't work with reactive proxies of its objects.
    const d_chart = shallowRef(null) as Ref<Chart | null>;

    const label_increment = computed(() => {
      return 100 / props.num_buckets;
    });

    const labels = computed(() => {
      const labels = [];
      for (let i = 0; i < props.num_buckets; ++i) {
        labels.push(
          `${label_increment.value * i} - ${label_increment.value * (i + 1)}`,
        );
      }
      return labels;
    });

    onMounted(() => {
      create_chart();
    });

    onUnmounted(() => {
      d_chart.value?.destroy();
    });

    const on_all_percentages_change = () => {
      if (d_chart.value !== null) {
        d_chart.value.data = get_data();
        d_chart.value.update();
      }
    };

    const get_data = () => {
      return {
        labels: labels.value,
        datasets: [
          {
            label: "All Students",
            backgroundColor: "#38C1C7",
            data: compute_buckets(props.all_percentages),
          },
          {
            label: "Individuals Only",
            backgroundColor: "#C738C1",
            data: compute_buckets(props.individual_percentages),
          },
          {
            label: "Groups Only",
            backgroundColor: "#C1C738",
            data: compute_buckets(props.group_percentages),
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
                text: "% Score",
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
                text: "# of Students",
              },
            },
          },
        },
      });
    };

    const compute_buckets = (percentages: number[]) => {
      const buckets = Array(props.num_buckets).fill(0);
      for (const score of percentages) {
        // Prevent off-by-one when percent is 100
        const bucket_index = Math.min(
          props.num_buckets - 1,
          Math.floor(score / label_increment.value),
        );
        buckets[bucket_index] += 1;
      }
      return buckets;
    };

    watch(() => props.all_percentages, on_all_percentages_change, { deep: 1 });

    return {
      d_chart,
      label_increment,
      labels,
      on_all_percentages_change,
      get_data,
      create_chart,
      compute_buckets,
      submissions_over_time_canvas,
    };
  },
});
</script>
