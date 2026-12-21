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
import { Component, Inject, Prop, Vue } from "vue-property-decorator";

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

@Component({
  components: {
    AGTestCaseResultDetail,
    AGTestSuiteSetupResultDetail,
    DescriptionRenderer,
    ResultPanel,
  },
})
export default class AGTestSuiteResultDetail extends Vue implements Created {
  @Inject({ from: "globals", default: new GlobalData() })
  globals!: GlobalData;
  d_globals = this.globals;

  @Prop({ required: true, type: Submission })
  submission!: Submission;

  @Prop({ required: true, type: Object })
  ag_test_suite_result!: AGTestSuiteResultFeedback;

  @Prop({ required: true, type: String })
  fdbk_category!: FeedbackCategory;

  @Prop({ default: false, type: Boolean })
  is_first_suite!: boolean;

  d_staff_description: string | null = null;

  readonly CorrectnessLevel = CorrectnessLevel;

  async created() {
    if (this.d_globals.user_roles.is_staff) {
      let ag_test_suite = await AGTestSuite.get_by_pk(
        this.ag_test_suite_result.ag_test_suite_pk,
      );
      this.d_staff_description = ag_test_suite.staff_description;
    }
  }

  private get setup_correctness_level(): CorrectnessLevel {
    if (this.ag_test_suite_result.setup_name === null) {
      return CorrectnessLevel.not_available;
    }
    if (
      this.ag_test_suite_result.setup_return_code === null &&
      this.ag_test_suite_result.setup_timed_out === null
    ) {
      return CorrectnessLevel.info_only;
    }
    return setup_return_code_correctness(
      this.ag_test_suite_result.setup_return_code,
      this.ag_test_suite_result.setup_timed_out,
    );
  }

  private get first_incorrect_case(): AGTestCaseResultFeedback | null {
    if (
      !this.is_first_suite ||
      this.setup_correctness_level === CorrectnessLevel.none_correct
    ) {
      return null;
    }

    for (let ag_case of this.ag_test_suite_result.ag_test_case_results) {
      let case_correctness = this.case_result_correctness(ag_case);
      if (
        case_correctness === CorrectnessLevel.some_correct ||
        case_correctness === CorrectnessLevel.none_correct
      ) {
        return ag_case;
      }
    }
    return null;
  }

  case_result_correctness(case_result: AGTestCaseResultFeedback) {
    return ag_test_case_result_correctness(case_result);
  }

  case_result_return_code_correctness(case_result: AGTestCaseResultFeedback) {
    return ag_test_case_result_return_code_correctness(case_result);
  }

  case_result_output_correctness(case_result: AGTestCaseResultFeedback) {
    return ag_test_case_result_output_correctness(case_result);
  }
}
</script>

<style scoped lang="scss">
@import "@/styles/components/submission_detail.scss";

#ag-test-suite-name {
  font-size: 1.25rem;
  font-weight: bold;
  padding: 0 0 10px 0;
}
</style>
