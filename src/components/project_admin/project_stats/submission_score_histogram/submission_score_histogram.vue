<template>
  <div class="submission-score-histogram">
    <div class="descriptive-stats-wrapper">
      <div class="stats">
        <div class="stats-title">All Students</div>
        <descriptive-stats-table :values="percentages" />
      </div>
      <div class="stats">
        <div class="stats-title">Individuals Only</div>
        <descriptive-stats-table :values="individual_percentages" />
      </div>
      <div class="stats">
        <div class="stats-title">Groups Only</div>
        <descriptive-stats-table :values="group_percentages" />
      </div>
    </div>

    <submission-score-histogram-chart
      :all_percentages="percentages"
      :individual_percentages="individual_percentages"
      :group_percentages="group_percentages"
      :num_buckets="num_buckets"
    />
  </div>
</template>

<script lang="ts">
import { FullUltimateSubmissionResult } from "ag-client-typescript";
import DescriptiveStatsTable from "../descriptive_stats_table.vue";
import SubmissionScoreHistogramChart from "./submission_score_histogram_chart.vue";
import { PropType, computed, defineComponent } from "vue";

export default defineComponent({
  name: "SubmissionScoreHistogram",
  components: {
    SubmissionScoreHistogramChart,
    DescriptiveStatsTable,
  },
  props: {
    ultimate_submission_entries: {
      type: null as unknown as PropType<FullUltimateSubmissionResult[]>,
      required: true,
    },
  },
  setup(props) {
    const num_buckets = 20;

    const percentages = computed((): number[] => {
      return percentages_by_entry.value.map((tuple) => tuple[1]);
    });

    const individual_percentages = computed((): number[] => {
      return percentages_by_entry.value
        .filter((tuple) => {
          const [entry, percent] = tuple;
          return entry.group.members.length === 1;
        })
        .map((tuple) => tuple[1]);
    });

    const group_percentages = computed((): number[] => {
      const groups_seen = new Set<number>();
      const result: number[] = [];
      for (const [entry, percent] of percentages_by_entry.value) {
        if (
          entry.group.members.length !== 1 &&
          !groups_seen.has(entry.group.pk)
        ) {
          result.push(percent);
          groups_seen.add(entry.group.pk);
        }
      }
      return result;
    });

    const percentages_by_entry = computed(
      (): [FullUltimateSubmissionResult, number][] => {
        return props.ultimate_submission_entries.reduce(
          (so_far, entry) => {
            if (entry.ultimate_submission === null) {
              return so_far;
            }
            const submission_result = entry.ultimate_submission.results;
            let percent = 0;
            const points_possible = Number(
              submission_result.total_points_possible,
            );
            if (points_possible !== 0) {
              percent = Math.floor(
                (Number(submission_result.total_points) / points_possible) *
                  100,
              );
            }
            so_far.push([entry, percent]);
            return so_far;
          },
          [] as [FullUltimateSubmissionResult, number][],
        );
      },
    );

    return {
      num_buckets,
      percentages,
      individual_percentages,
      group_percentages,
      percentages_by_entry,
    };
  },
});
</script>

<style lang="scss" scoped>
.descriptive-stats-wrapper {
  display: flex;
  flex-wrap: wrap;

  > .stats {
    margin-right: 4rem;
    margin-bottom: 1rem;
  }

  .stats-title {
    font-weight: bold;
    white-space: nowrap;
    word-wrap: none;
  }
}
</style>
