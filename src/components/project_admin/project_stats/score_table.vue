<template>
  <table
    class="ultimate-submission-table"
    v-if="
      submission_results !== null &&
      submission_results.length !== 0 &&
      first_non_null_submission_results !== undefined
    "
  >
    <thead>
      <tr>
        <th scope="col">Username</th>
        <th scope="col">Group</th>
        <th scope="col">Score</th>
        <template
          v-for="suite_result of get_ag_test_suite_results(
            first_non_null_submission_results,
          )"
          :key="`suite-${suite_result.ag_test_suite_pk}`"
        >
          <th scope="col">
            {{ suite_result.ag_test_suite_name }} ({{
              suite_result.total_points_possible
            }})
          </th>
          <template
            v-for="test_result of suite_result.ag_test_case_results"
            :key="`test-${test_result.ag_test_case_pk}`"
          >
            <th scope="col">
              {{ test_result.ag_test_case_name }} ({{
                test_result.total_points_possible
              }})
            </th>
          </template>
        </template>
        <template
          v-for="mutation_result of get_mutation_test_suite_results(
            first_non_null_submission_results,
          )"
          :key="`mutation-result-${mutation_result.pk}`"
        >
          <th scope="col">
            {{ mutation_result.mutation_test_suite_name }}
            ({{ mutation_result.total_points_possible }})
          </th>
        </template>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="submission_result of submission_results"
        :key="`result-${submission_result.username}`"
      >
        <td>{{ submission_result.username }}</td>
        <td>{{ submission_result.group.member_names.join(",") }}</td>
        <template v-if="submission_result.ultimate_submission !== null">
          <td
            >{{ submission_result.ultimate_submission.results.total_points }}/{{
              submission_result.ultimate_submission.results
                .total_points_possible
            }}</td
          >

          <template
            v-for="suite_result of submission_result.ultimate_submission.results
              .ag_test_suite_results"
            :key="`suite-${suite_result.ag_test_suite_pk}`"
          >
            <td>
              {{ suite_result.total_points }}
            </td>
            <template
              v-for="test_result of suite_result.ag_test_case_results"
              :key="`test-${test_result.ag_test_case_pk}`"
            >
              <td>
                {{ test_result.total_points }}
              </td>
            </template>
          </template>

          <template
            v-for="suite_result of submission_result.ultimate_submission.results
              .mutation_test_suite_results"
            :key="`mutation-suite-${suite_result.mutation_test_suite_pk}`"
          >
            <td>
              {{ suite_result.total_points }}
            </td>
          </template>
        </template>
      </tr>
    </tbody>
  </table>
</template>

<script lang="ts">
import * as ag_cli from "ag-client-typescript";
import { assert_not_null } from "@/utils";
import { PropType, computed, defineComponent } from "vue";

export default defineComponent({
  name: "ScoreTable",
  props: {
    submission_results: {
      type: Array as PropType<ag_cli.FullUltimateSubmissionResult[] | null>,
      required: true,
    },
  },
  setup(props) {
    const first_non_null_submission_results = computed(() => {
      assert_not_null(props.submission_results);
      const first_non_null = props.submission_results.find(
        (res) => res.ultimate_submission !== null,
      );
      return first_non_null;
    });

    const get_ag_test_suite_results = (
      submission_result: ag_cli.FullUltimateSubmissionResult,
    ) => {
      if (submission_result.ultimate_submission === null) {
        return [];
      }
      return submission_result.ultimate_submission.results
        .ag_test_suite_results;
    };

    const get_mutation_test_suite_results = (
      submission_result: ag_cli.FullUltimateSubmissionResult,
    ) => {
      if (submission_result.ultimate_submission === null) {
        return [];
      }
      return submission_result.ultimate_submission.results
        .mutation_test_suite_results;
    };

    return {
      first_non_null_submission_results,
      get_ag_test_suite_results,
      get_mutation_test_suite_results,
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
</style>
