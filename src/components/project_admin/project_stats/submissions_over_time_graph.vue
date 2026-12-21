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
        aria-label="Submissions over time chart"
      ></canvas>
    </div>
  </div>
</template>

<script lang="ts">
import { Submission } from "ag-client-typescript";
import {
  BarController,
  BarElement,
  Chart,
  Legend,
  LinearScale,
  TimeScale,
  Tooltip,
} from "chart.js";
import "chartjs-adapter-moment";
import * as zoom_plugin from "chartjs-plugin-zoom";
import moment from "moment-timezone";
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

Chart.register(LinearScale, TimeScale, BarElement, BarController);

Chart.register(zoom_plugin.default, Legend, Tooltip);

export default defineComponent({
  name: "SubmissionsOverTimeGraph",
  props: {
    submissions: {
      type: null as unknown as PropType<Submission[]>,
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
      "bar",
      {
        x: moment.Moment;
        y: number;
      }[]
    > | null>;

    const timezones = computed(() => {
      return moment.tz.names();
    });

    onMounted(() => {
      create_chart();
    });

    onUnmounted(() => {
      d_chart.value?.destroy();
    });

    const on_submissions_change = () => {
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
        type: "bar",
        data: {
          datasets: [
            {
              label: "Submissions Per Hour",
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
                text: "Time",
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
                text: "# of Submissions",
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
      if (props.submissions.length === 0) {
        return [];
      }
      const timestamps = props.submissions.map((submission) =>
        moment(submission.timestamp),
      );
      timestamps.sort((first, second) => first.diff(second));

      // The first and last ticks should be the nearest hour before/after the
      // first and last submissions.
      const start = moment(timestamps[0]).minutes(0).seconds(0).milliseconds(0);
      const end = moment(timestamps[timestamps.length - 1])
        .add(1, "hour")
        .minutes(0)
        .seconds(0)
        .milliseconds(0);
      const num_hours = Math.ceil(moment.duration(end.diff(start)).asHours());
      // console.log(num_hours);
      const buckets: number[] = Array(num_hours).fill(0);
      for (const timestamp of timestamps) {
        // console.log(timestamp)
        const offset = moment.duration(timestamp.diff(start));
        // console.log(offset.asHours());
        buckets[Math.floor(offset.asHours())] += 1;
      }
      const result = [];
      for (let i = 0; i < num_hours; ++i) {
        result.push({
          x: start
            .clone()
            .add(i, "hour")
            .set("second", 0)
            .set("millisecond", 0),
          y: buckets[i],
        });
      }
      return result;
    };

    watch(() => props.submissions, on_submissions_change, { deep: 1 });

    watch(() => d_timezone.value, on_timezone_change);

    return {
      d_timezone,
      d_chart,
      timezones,
      on_submissions_change,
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
