<template>
  <div>
    <div class="controls-wrapper">
      <div>
        <select v-model="d_timezone" class="select" aria-label="Timezone">
          <option
            v-for="timezone of timezones"
            :value="timezone"
            :key="timezone"
          >
            {{ timezone }}
          </option>
        </select>
      </div>
      <div class="zoom-buttons-wrapper">
        Use shift + scroll wheel to zoom.
        <!-- We might add zoom buttons later -->
        <!-- <div>
          <button type="button" class="white-button">
            <i class="fas fa-search-minus"></i>
          </button>
        </div>
        <div>
          <button type="button" class="white-button">
            <i class="fas fa-search-plus"></i>
          </button>
        </div> -->
      </div>
    </div>

    <!-- See https://www.chartjs.org/docs/latest/configuration/responsive.html#important-note -->
    <div style="position: relative; height: 70vh">
      <canvas
        ref="submissions_over_time_canvas"
        role="img"
        aria-label="Final score vs first submission time chart"
      ></canvas>
    </div>
  </div>
</template>

<script lang="ts">
import { FullUltimateSubmissionResult } from "ag-client-typescript";
import {
  Chart,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  ScatterController,
  TimeScale,
  Tooltip,
} from "chart.js";
import "chartjs-adapter-moment";
import * as zoom_plugin from "chartjs-plugin-zoom";
import moment from "moment-timezone";
import { SafeMap } from "@/safe_map";
import { assert_not_null } from "@/utils";
import { FirstSubmissionData } from "./project_stats.vue";
import {
  PropType,
  Ref,
  ref,
  shallowRef,
  computed,
  onMounted,
  watch,
  defineComponent,
} from "vue";

Chart.register(
  LinearScale,
  TimeScale,
  ScatterController,
  PointElement,
  LineElement,
);

Chart.register(zoom_plugin.default, Legend, Tooltip);

export default defineComponent({
  name: "FirstSubmissionTimeVsFinalScore",
  props: {
    ultimate_submission_entries: {
      type: null as unknown as PropType<FullUltimateSubmissionResult[]>,
      required: true,
    },
    first_submissions_by_group: {
      type: null as unknown as PropType<SafeMap<number, FirstSubmissionData>>,
      required: true,
    },
  },
  setup(props) {
    const submissions_over_time_canvas = ref(
      null,
    ) as Ref<HTMLCanvasElement | null>;

    const d_timezone = ref<string>(moment.tz.guess());

    // Chart.js doesn't work with reactive proxies of its objects.
    const d_chart = shallowRef(null) as Ref<Chart<
      "scatter",
      {
        x: string;
        y: number;
      }[]
    > | null>;

    const timezones = computed(() => {
      return moment.tz.names();
    });

    onMounted(() => {
      create_chart();
    });

    const on_ultimate_submission_entries_change = () => {
      if (d_chart.value !== null) {
        d_chart.value.data.datasets[0].data = compute_data_points();
        d_chart.value.update();
      }
    };

    const on_timezone_change = (new_value: string, old_value: string) => {
      d_chart.value?.update();
    };

    const create_chart = () => {
      const context = (<HTMLCanvasElement>(
        submissions_over_time_canvas.value
      )).getContext("2d");
      assert_not_null(context);
      d_chart.value = new Chart(context, {
        type: "scatter",
        data: {
          datasets: [
            {
              label: "Final Score vs. First Submission Time",
              backgroundColor: "#f87979",
              data: compute_data_points(),
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: {
              type: "time",
              title: {
                display: true,
                text: "Time of First Submission",
              },
              time: {
                unit: "hour",
              },
              bounds: "data",
              ticks: {
                stepSize: 1,
                callback: (value, index, values) => {
                  const res = moment(values[index].value)
                    .tz(d_timezone.value)
                    .format("MMM D, h:mm a z");
                  return res;
                },
              },
            },
            y: {
              type: "linear",
              ticks: {
                // Only use integer y ticks
                callback: (value) =>
                  Number(value) % 1 === 0 ? value : undefined,
              },
              title: {
                display: true,
                text: "% Score",
              },
            },
          },
          plugins: {
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  return moment(ctx.parsed.x)
                    .tz(d_timezone.value)
                    .format("MMM D, YYYY, h:mm a z");
                },
                title: (ctx) => "",
              },
            },
            zoom: {
              pan: {
                enabled: true,
                mode: "x",
              },
              zoom: {
                mode: "x",
                wheel: {
                  enabled: true,
                  modifierKey: "shift",
                },
                pinch: {
                  enabled: true,
                },
              },
            },
          },
        },
      });
    };

    const compute_data_points = () => {
      if (props.ultimate_submission_entries.length === 0) {
        return [];
      }
      const result = [];
      for (const entry of props.ultimate_submission_entries) {
        if (!props.first_submissions_by_group.has(entry.group.pk)) {
          continue;
        }
        if (entry.ultimate_submission === null) {
          continue;
        }
        if (
          Number(entry.ultimate_submission.results.total_points_possible) === 0
        ) {
          continue;
        }
        const percent = Math.floor(
          (Number(entry.ultimate_submission.results.total_points) /
            Number(entry.ultimate_submission.results.total_points_possible)) *
            100,
        );
        result.push({
          x: props.first_submissions_by_group.get(entry.group.pk)
            .first_submission.timestamp,
          y: percent,
        });
      }
      return result;
    };

    watch(
      () => props.ultimate_submission_entries,
      on_ultimate_submission_entries_change,
      { deep: 1 },
    );

    watch(() => d_timezone.value, on_timezone_change);

    return {
      d_timezone,
      d_chart,
      timezones,
      on_ultimate_submission_entries_change,
      on_timezone_change,
      create_chart,
      compute_data_points,
      submissions_over_time_canvas,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/button_styles.scss" as *;
@use "@/styles/forms.scss" as *;

.controls-wrapper {
  margin: 1rem 0;
  max-width: 600px;

  display: flex;
  align-items: center;

  .zoom-buttons-wrapper {
    display: flex;
    margin-left: 0.75rem;

    & > * {
      margin-right: 0.125rem;
    }
  }
}
</style>
