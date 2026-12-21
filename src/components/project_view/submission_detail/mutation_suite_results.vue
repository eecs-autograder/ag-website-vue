<template>
  <div
    id="mutation-test-suite-results"
    class="suite-result"
    role="region"
    aria-label="Mutation test suite results"
  >
    <div id="mutation-test-suites-title">Mutation Testing Suites</div>
    <table class="results-table">
      <colgroup>
        <col class="name-column" />
        <col class="correctness-column" />
        <col class="points-column" />
      </colgroup>

      <thead>
        <tr>
          <th scope="col"> Suite Name </th>
          <th scope="col"> Student Tests </th>
          <th scope="col"> Score </th>
        </tr>
      </thead>

      <result-panel
        v-for="mutation_test_suite_result of mutation_test_suite_results"
        :key="mutation_test_suite_result.pk"
        ref="mutation_test_suite_detail_panel"
        :name="mutation_test_suite_result.mutation_test_suite_name"
        :correctness_level="
          mutation_suite_correctness(mutation_test_suite_result)
        "
        :points_awarded="Number(mutation_test_suite_result.total_points)"
        :points_possible="
          Number(mutation_test_suite_result.total_points_possible)
        "
      >
        <mutation-suite-result
          :submission="submission"
          :mutation_test_suite_result="mutation_test_suite_result"
          :fdbk_category="fdbk_category"
        >
        </mutation-suite-result>
      </result-panel>
    </table>
  </div>
</template>

<script lang="ts">
import { FeedbackCategory } from "ag-client-typescript";
import {
  MutationTestSuiteResultFeedback,
  Submission,
} from "ag-client-typescript";
import {
  CorrectnessLevel,
  setup_return_code_correctness,
} from "@/components/project_view/submission_detail/correctness";
import MutationSuiteResult from "@/components/project_view/submission_detail/mutation_suite_result.vue";
import ResultPanel from "@/components/project_view/submission_detail/result_panel.vue";
import { PropType, defineComponent } from "vue";

export default defineComponent({
  name: "MutationSuiteResults",
  components: {
    MutationSuiteResult,
    ResultPanel,
  },
  props: {
    mutation_test_suite_results: {
      type: Array as PropType<MutationTestSuiteResultFeedback[]>,
      required: true,
    },
    submission: {
      type: Object as PropType<Submission>,
      required: true,
    },
    fdbk_category: {
      type: String as PropType<FeedbackCategory>,
      required: true,
    },
  },
  setup() {
    const get_student_tests_validity_correctness = (
      suite_result: MutationTestSuiteResultFeedback,
    ) => {
      if (suite_result.invalid_tests === null) {
        return suite_result.discarded_tests.length === 0
          ? CorrectnessLevel.not_available
          : CorrectnessLevel.some_correct;
      }
      if (
        suite_result.invalid_tests.length === 0 &&
        suite_result.discarded_tests.length === 0
      ) {
        return CorrectnessLevel.all_correct;
      }
      if (
        suite_result.invalid_tests.length === suite_result.student_tests.length
      ) {
        return CorrectnessLevel.none_correct;
      }
      return CorrectnessLevel.some_correct;
    };

    const get_bugs_exposed_correctness = (
      suite_result: MutationTestSuiteResultFeedback,
    ) => {
      if (suite_result.num_bugs_exposed === null) {
        return CorrectnessLevel.not_available;
      }
      if (suite_result.num_bugs_exposed === 0) {
        return CorrectnessLevel.none_correct;
      }
      const total_points =
        typeof suite_result.total_points === "string"
          ? parseFloat(suite_result.total_points)
          : suite_result.total_points;
      const total_points_possible =
        typeof suite_result.total_points_possible === "string"
          ? parseFloat(suite_result.total_points_possible)
          : suite_result.total_points_possible;
      if (total_points_possible === 0 && suite_result.num_bugs_exposed > 0) {
        return CorrectnessLevel.info_only;
      }
      if (total_points === total_points_possible) {
        return CorrectnessLevel.all_correct;
      }
      return CorrectnessLevel.some_correct;
    };

    const mutation_suite_correctness = (
      suite_result: MutationTestSuiteResultFeedback,
    ) => {
      const return_code_correctness = setup_return_code_correctness(
        suite_result.setup_return_code,
        suite_result.setup_timed_out,
      );
      const points_correctness = get_bugs_exposed_correctness(suite_result);
      const student_tests_validity_correctness =
        get_student_tests_validity_correctness(suite_result);

      // received no points
      if (points_correctness === CorrectnessLevel.none_correct) {
        return CorrectnessLevel.none_correct;
      }
      let correctnesses = [
        return_code_correctness,
        points_correctness,
        student_tests_validity_correctness,
      ];
      correctnesses = correctnesses.filter(
        (val) => val !== CorrectnessLevel.not_available,
      );
      if (correctnesses.length === 0) {
        // All 3 were not_available
        return CorrectnessLevel.info_only;
      }
      correctnesses = correctnesses.filter(
        (val) => val !== CorrectnessLevel.info_only,
      );
      if (correctnesses.length === 0) {
        // All remaining were info_only
        return CorrectnessLevel.info_only;
      }
      if (correctnesses.every((val) => val === CorrectnessLevel.all_correct)) {
        return CorrectnessLevel.all_correct;
      }

      // We have a mix of all, some, and none correct
      return CorrectnessLevel.some_correct;
    };

    return {
      get_student_tests_validity_correctness,
      get_bugs_exposed_correctness,
      mutation_suite_correctness,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/components/submission_detail.scss" as *;

#mutation-test-suites-title {
  font-size: 19px;
  font-weight: bold;
  padding: 0 0 10px 0;
}
</style>
