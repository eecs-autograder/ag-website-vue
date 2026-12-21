<template>
  <table class="stats-table">
    <tbody>
      <tr
        ><th scope="row" class="stat-name">Count</th>
        <td class="stat-value">{{ values.length }}</td></tr
      >
      <template v-if="values.length !== 0">
        <tr
          ><th scope="row" class="stat-name">Min</th>
          <td class="stat-value">{{ to_precision(min) }}</td></tr
        >
        <tr
          ><th scope="row" class="stat-name">Q1</th>
          <td class="stat-value">{{ to_precision(q1) }}</td></tr
        >
        <tr>
          <th scope="row" class="stat-name">Median</th>
          <td class="stat-value">{{ median }}</td>
        </tr>
        <tr
          ><th scope="row" class="stat-name">Q3</th>
          <td class="stat-value">{{ to_precision(q3) }}</td></tr
        >
        <tr
          ><th scope="row" class="stat-name">Max</th>
          <td class="stat-value">{{ to_precision(max) }}</td></tr
        >
        <tr>
          <th scope="row" class="stat-name">Mean</th>
          <td class="stat-value">{{ to_precision(mean) }}</td>
        </tr>
        <tr>
          <th scope="row" class="stat-name">Stdev</th>
          <td class="stat-value">{{ to_precision(stdev) }}</td>
        </tr>
      </template>
    </tbody>
  </table>
</template>

<script lang="ts">
import { PropType, computed, defineComponent } from "vue";

export default defineComponent({
  name: "DescriptiveStatsTable",
  props: {
    values: {
      type: null as unknown as PropType<number[]>,
      required: true,
    },
    precision: {
      type: Number,
      default: 2,
    },
  },
  setup(props) {
    const mean = computed(() => {
      const sum = props.values.reduce(
        (total, current_val) => total + current_val,
        0,
      );
      return sum / props.values.length;
    });

    const median = computed(() => {
      const sorted = sorted_values.value;
      if (sorted.length % 2 !== 0) {
        return sorted[Math.floor(sorted.length / 2)];
      }
      const left = Math.floor(sorted.length / 2);
      const right = left - 1;
      return (sorted[left] + sorted[right]) / 2;
    });

    const stdev = computed(() => {
      const sum_of_squares = props.values.reduce(
        (sum, current_value) => sum + Math.pow(current_value - mean.value, 2),
        0,
      );
      return Math.sqrt(sum_of_squares / props.values.length);
    });

    const min = computed(() => {
      return Math.min(...props.values);
    });

    const max = computed(() => {
      return Math.max(...props.values);
    });

    const q1 = computed(() => {
      return percentile(25);
    });

    const q3 = computed(() => {
      return percentile(75);
    });

    const sorted_values = computed(() => {
      return props.values.slice().sort((first, second) => first - second);
    });

    const percentile = (p: number) => {
      const rank = (p / 100) * (sorted_values.value.length - 1) + 1;
      const int_part = Math.floor(rank);
      const float_part = rank % 1;
      if (rank === 0) {
        // istanbul ignore next
        return 0;
      }
      if (rank === sorted_values.value.length) {
        return sorted_values.value[sorted_values.value.length - 1];
      }
      return (
        sorted_values.value[int_part - 1] +
        float_part *
          (sorted_values.value[int_part] - sorted_values.value[int_part - 1])
      );
    };

    const to_precision = (value: number) => {
      if (Math.floor(value) === value) {
        return value;
      }
      return value.toFixed(props.precision);
    };

    return {
      mean,
      median,
      stdev,
      min,
      max,
      q1,
      q3,
      sorted_values,
      percentile,
      to_precision,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;

.stats-table {
  border-collapse: collapse;
  font-size: 0.875rem;

  th,
  td {
    border: 1px solid $pebble-dark;
    padding: 0.375rem;
  }

  .stat-name {
    padding-right: 1rem;
  }
}

.stat-value {
  text-align: right;
}
</style>
