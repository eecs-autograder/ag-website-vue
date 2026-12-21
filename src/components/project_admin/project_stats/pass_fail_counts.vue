<template>
  <div class="pass-fail-counts" v-if="!d_loading">
    <table class="pass-fail-table">
      <thead>
        <tr>
          <th>Test Case</th>
          <th># Students Pass</th>
          <th># Students Fail</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="suite of d_ag_test_suites" :key="suite.pk">
          <tr class="suite-row">
            <td class="suite-name">{{ suite.name }}</td>
            <td></td><td></td>
          </tr>

          <tr
            v-for="test_case of suite.ag_test_cases"
            :key="`test-${test_case.pk}`"
            data-testid="test_row"
          >
            <td class="test-name">{{ test_case.name }}</td>
            <td class="num-pass">{{
              d_pass_counts.get(test_case.pk, null)
            }}</td>
            <td class="num-fail">{{
              d_fail_counts.get(test_case.pk, null)
            }}</td>
          </tr>
        </template>
      </tbody>
    </table>

    <template
      v-for="mutation_suite of d_mutation_suites"
      :key="mutation_suite.pk"
    >
      <h3>{{ mutation_suite.name }}: # Bugs Exposed</h3>
      <descriptive-stats-table
        :values="
          bugs_exposed_per_student_per_mutation_suite.get(mutation_suite.name)
        "
      />
      <bugs-exposed-histogram
        :mutation_test_suite="mutation_suite"
        :ultimate_submission_entries="ultimate_submission_entries"
      />
    </template>
  </div>
</template>

<script lang="ts">
import * as ag_cli from "ag-client-typescript";
import {
  ag_test_case_result_correctness,
  CorrectnessLevel,
} from "@/components/project_view/submission_detail/correctness";
import { handle_global_errors_async } from "@/error_handling";
import { SafeMap } from "@/safe_map";
import BugsExposedHistogram from "./bugs_exposed_histogram.vue";
import DescriptiveStatsTable from "./descriptive_stats_table.vue";
import { PropType, Ref, ref, computed, watch, defineComponent } from "vue";

export default defineComponent({
  name: "PassFailCounts",
  components: {
    BugsExposedHistogram,
    DescriptiveStatsTable,
  },
  props: {
    project: {
      type: ag_cli.Project as PropType<ag_cli.Project>,
      required: true,
    },
    ultimate_submission_entries: {
      type: null as unknown as PropType<ag_cli.FullUltimateSubmissionResult[]>,
      required: true,
    },
  },
  setup(props) {
    const d_ag_test_suites = ref([]) as Ref<ag_cli.AGTestSuite[]>;

    const d_mutation_suites = ref([]) as Ref<ag_cli.MutationTestSuite[]>;

    const d_loading = ref(true);

    const d_pass_counts = ref(new SafeMap<number, number>());

    const d_fail_counts = ref(new SafeMap<number, number>());

    const submission_results = computed(
      (): ag_cli.SubmissionResultFeedback[] => {
        return props.ultimate_submission_entries.reduce((so_far, entry) => {
          if (entry.ultimate_submission !== null) {
            so_far.push(entry.ultimate_submission.results);
          }
          return so_far;
        }, [] as ag_cli.SubmissionResultFeedback[]);
      },
    );

    const bugs_exposed_per_student_per_mutation_suite = computed(() => {
      // Map of (suite name) -> (list of number of bugs exposed, one item per student)
      const result_lists = new SafeMap<string, number[]>();
      for (const suite of d_mutation_suites.value) {
        result_lists.set(suite.name, []);
      }
      for (const result of submission_results.value) {
        for (const suite_result of result.mutation_test_suite_results) {
          result_lists
            .get(suite_result.mutation_test_suite_name)
            .push(suite_result.num_bugs_exposed ?? 0);
        }
      }
      return result_lists;
    });

    const created = handle_global_errors_async(async () => {
      await load_data();
      d_loading.value = false;
    });

    const on_ultimate_submission_entries_change = () => {
      return load_data();
    };

    const load_data = async () => {
      [d_ag_test_suites.value, d_mutation_suites.value] = await Promise.all([
        ag_cli.AGTestSuite.get_all_from_project(props.project.pk),
        ag_cli.MutationTestSuite.get_all_from_project(props.project.pk),
      ]);
      const pass_counts = new SafeMap<number, number>();
      const fail_counts = new SafeMap<number, number>();
      for (const result of submission_results.value) {
        for (const suite_result of result.ag_test_suite_results) {
          for (const test_case_result of suite_result.ag_test_case_results) {
            const correctness =
              ag_test_case_result_correctness(test_case_result);
            // Correctness level should never be "not_available"
            if (correctness === CorrectnessLevel.info_only) {
              continue;
            }
            const counts =
              correctness === CorrectnessLevel.all_correct
                ? pass_counts
                : fail_counts;
            counts.set(
              test_case_result.ag_test_case_pk,
              counts.get(test_case_result.ag_test_case_pk, 0) + 1,
            );
          }
        }
      }
      d_pass_counts.value = pass_counts;
      d_fail_counts.value = fail_counts;
    };

    void created();

    watch(
      () => props.ultimate_submission_entries,
      on_ultimate_submission_entries_change,
      { deep: 1 },
    );

    return {
      d_ag_test_suites,
      d_mutation_suites,
      d_loading,
      d_pass_counts,
      d_fail_counts,
      submission_results,
      bugs_exposed_per_student_per_mutation_suite,
      on_ultimate_submission_entries_change,
      load_data,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;

table {
  border-collapse: collapse;
}

td,
th {
  border: 1px solid $pebble-medium;
  padding: 0.25rem;
}

tr:nth-child(even) {
  background-color: $pebble-medium;
}

.suite-name {
  font-weight: bold;
}

.test-name {
  padding-left: 1.25rem;
}

.num-pass,
.num-fail {
  text-align: right;
  padding-right: 0.5rem;
}
</style>
