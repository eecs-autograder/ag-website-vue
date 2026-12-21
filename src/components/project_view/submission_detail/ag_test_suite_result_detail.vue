<template>
  <div
    class="suite-result"
    role="region"
    :aria-label="`${ag_test_suite_result.ag_test_suite_name} suite results`"
  >
    <div id="ag-test-suite-name">{{
      ag_test_suite_result.ag_test_suite_name
    }}</div>

    <description-renderer
      v-if="
        d_globals.user_roles.is_staff &&
        d_staff_description !== null &&
        d_staff_description !== ''
      "
      :text="d_staff_description"
      ref="staff_description"
    ></description-renderer>

    <description-renderer
      v-if="
        ag_test_suite_result.student_description !== null &&
        ag_test_suite_result.student_description !== ''
      "
      :text="ag_test_suite_result.student_description"
      ref="student_description"
    ></description-renderer>

    <table class="results-table">
      <colgroup>
        <col class="name-column" />
        <col class="correctness-column" />
        <col class="points-column" />
      </colgroup>

      <thead>
        <tr>
          <th scope="col"> Test Case </th>
          <th scope="col"> Passed </th>
          <th scope="col"> Score </th>
        </tr>
      </thead>

      <result-panel
        v-if="ag_test_suite_result.setup_name !== null"
        ref="setup_result_panel"
        :name="
          ag_test_suite_result.setup_name !== ''
            ? ag_test_suite_result.setup_name
            : 'Setup'
        "
        :correctness_level="setup_correctness_level"
        :open_initially="
          is_first_suite &&
          setup_correctness_level === CorrectnessLevel.none_correct
        "
      >
        <AGTestSuiteSetupResultDetail
          :submission="submission"
          :ag_test_suite_result="ag_test_suite_result"
          :fdbk_category="fdbk_category"
        />
      </result-panel>

      <result-panel
        v-for="ag_test_case_result of ag_test_suite_result.ag_test_case_results"
        ref="test_result_panel"
        :key="ag_test_case_result.pk"
        :name="ag_test_case_result.ag_test_case_name"
        :correctness_level="case_result_correctness(ag_test_case_result)"
        :points_awarded="ag_test_case_result.total_points"
        :points_possible="ag_test_case_result.total_points_possible"
        :open_initially="
          first_incorrect_case !== null &&
          first_incorrect_case.pk === ag_test_case_result.pk
        "
        :is_multi_command_case="
          ag_test_case_result.ag_test_command_results.length > 1
        "
      >
        <AGTestCaseResultDetail
          :submission="submission"
          :ag_test_case_result="ag_test_case_result"
          :fdbk_category="fdbk_category"
          :ag_test_case_row_correctness_level="
            case_result_correctness(ag_test_case_result)
          "
        >
        </AGTestCaseResultDetail>
      </result-panel>
    </table>
  </div>
</template>

<script lang="ts">
import {
  AGTestCaseResultFeedback,
  AGTestSuite,
  AGTestSuiteResultFeedback,
  FeedbackCategory,
  Submission,
} from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import AGTestCaseResultDetail from "@/components/project_view/submission_detail/ag_test_case_result_detail.vue";
import AGTestSuiteSetupResultDetail from "@/components/project_view/submission_detail/ag_test_suite_setup_result_detail.vue";
import {
  ag_test_case_result_correctness,
  ag_test_case_result_output_correctness,
  ag_test_case_result_return_code_correctness,
  CorrectnessLevel,
  setup_return_code_correctness,
} from "@/components/project_view/submission_detail/correctness";
import DescriptionRenderer from "@/components/project_view/submission_detail/description_renderer.vue";
import ResultPanel from "@/components/project_view/submission_detail/result_panel.vue";
import { Created } from "@/lifecycle";
import { PropType, inject, ref, computed, defineComponent } from "vue";

export default defineComponent({
  name: "AGTestSuiteResultDetail",
  components: {
    AGTestCaseResultDetail,
    AGTestSuiteSetupResultDetail,
    DescriptionRenderer,
    ResultPanel,
  },
  props: {
    submission: {
      type: Object as PropType<Submission>,
      required: true,
    },
    ag_test_suite_result: {
      type: Object as PropType<AGTestSuiteResultFeedback>,
      required: true,
    },
    fdbk_category: {
      type: String as PropType<FeedbackCategory>,
      required: true,
    },
    is_first_suite: {
      type: Boolean,
      default: false,
    },
  },
  setup(props) {
    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_staff_description = ref<string | null>(null);

    const setup_correctness_level = computed((): CorrectnessLevel => {
      if (props.ag_test_suite_result.setup_name === null) {
        return CorrectnessLevel.not_available;
      }
      if (
        props.ag_test_suite_result.setup_return_code === null &&
        props.ag_test_suite_result.setup_timed_out === null
      ) {
        return CorrectnessLevel.info_only;
      }
      return setup_return_code_correctness(
        props.ag_test_suite_result.setup_return_code,
        props.ag_test_suite_result.setup_timed_out,
      );
    });

    const first_incorrect_case = computed(
      (): AGTestCaseResultFeedback | null => {
        if (
          !props.is_first_suite ||
          setup_correctness_level.value === CorrectnessLevel.none_correct
        ) {
          return null;
        }
        for (let ag_case of props.ag_test_suite_result.ag_test_case_results) {
          let case_correctness = case_result_correctness(ag_case);
          if (
            case_correctness === CorrectnessLevel.some_correct ||
            case_correctness === CorrectnessLevel.none_correct
          ) {
            return ag_case;
          }
        }
        return null;
      },
    );

    const created = async () => {
      if (d_globals.user_roles.is_staff) {
        let ag_test_suite = await AGTestSuite.get_by_pk(
          props.ag_test_suite_result.ag_test_suite_pk,
        );
        d_staff_description.value = ag_test_suite.staff_description;
      }
    };

    const case_result_correctness = (case_result: AGTestCaseResultFeedback) => {
      return ag_test_case_result_correctness(case_result);
    };

    const case_result_return_code_correctness = (
      case_result: AGTestCaseResultFeedback,
    ) => {
      return ag_test_case_result_return_code_correctness(case_result);
    };

    const case_result_output_correctness = (
      case_result: AGTestCaseResultFeedback,
    ) => {
      return ag_test_case_result_output_correctness(case_result);
    };

    created();

    return {
      d_globals,
      d_staff_description,
      CorrectnessLevel,
      setup_correctness_level,
      first_incorrect_case,
      case_result_correctness,
      case_result_return_code_correctness,
      case_result_output_correctness,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/components/submission_detail.scss";

#ag-test-suite-name {
  font-size: 1.25rem;
  font-weight: bold;
  padding: 0 0 10px 0;
}
</style>
