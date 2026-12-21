<template>
  <div
    v-if="ag_test_case_result.ag_test_command_results.length"
    class="ag-case-result"
  >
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
        ag_test_case_result.student_description !== null &&
        ag_test_case_result.student_description !== ''
      "
      :text="ag_test_case_result.student_description"
      ref="student_description"
    ></description-renderer>

    <template v-if="ag_test_case_result.ag_test_command_results.length > 1">
      <table class="results-table command-results-table">
        <colgroup>
          <col class="name-column" />
          <col class="correctness-column" />
          <col class="points-column" />
        </colgroup>

        <thead class="hidden-header">
          <tr>
            <th scope="col"><span class="sr-only">Command</span></th>
            <th scope="col"><span class="sr-only">Passed</span></th>
            <th scope="col"><span class="sr-only">Score</span></th>
          </tr>
        </thead>

        <result-panel
          v-for="ag_test_command_result of ag_test_case_result.ag_test_command_results"
          ref="ag_test_command_panel"
          :key="ag_test_command_result.pk"
          :name="ag_test_command_result.ag_test_command_name"
          :points_awarded="ag_test_command_result.total_points"
          :points_possible="ag_test_command_result.total_points_possible"
          :correctness_level="
            command_result_correctness(ag_test_command_result)
          "
          :is_command="true"
        >
          <AGTestCommandResultDetail
            :submission="submission"
            :ag_test_command_result="ag_test_command_result"
            :fdbk_category="fdbk_category"
          />
        </result-panel>
      </table>
    </template>
    <template v-else>
      <AGTestCommandResultDetail
        ref="ag_command_result"
        :submission="submission"
        :ag_test_command_result="ag_test_case_result.ag_test_command_results[0]"
        :fdbk_category="fdbk_category"
      />
    </template>
  </div>
</template>

<script lang="ts">
import {
  AGTestCase,
  AGTestCaseResultFeedback,
  AGTestCommandResultFeedback,
  FeedbackCategory,
  Submission,
} from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import AGTestCommandResultDetail from "@/components/project_view/submission_detail/ag_test_command_result_detail.vue";
import { CorrectnessLevel } from "@/components/project_view/submission_detail/correctness";
import CorrectnessIcon from "@/components/project_view/submission_detail/correctness_icon.vue";
import DescriptionRenderer from "@/components/project_view/submission_detail/description_renderer.vue";
import ResultPanel from "@/components/project_view/submission_detail/result_panel.vue";
import { Created } from "@/lifecycle";
import { PropType, inject, ref, defineComponent } from "vue";

export default defineComponent({
  name: "AGTestCaseResultDetail",
  components: {
    AGTestCommandResultDetail,
    ResultPanel,
    CorrectnessIcon,
    DescriptionRenderer,
  },
  props: {
    submission: {
      type: Object as PropType<Submission>,
      required: true,
    },
    ag_test_case_result: {
      type: Object as PropType<AGTestCaseResultFeedback>,
      required: true,
    },
    fdbk_category: {
      type: String as PropType<FeedbackCategory>,
      required: true,
    },
  },
  setup(props) {
    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_staff_description = ref<string | null>(null);

    const created = async () => {
      if (d_globals.user_roles.is_staff) {
        let ag_test_case = await AGTestCase.get_by_pk(
          props.ag_test_case_result.ag_test_case_pk,
        );
        d_staff_description.value = ag_test_case.staff_description;
      }
    };

    const command_result_correctness = (
      command_result: AGTestCommandResultFeedback,
    ) => {
      let return_code_correctness =
        command_result_return_code_correctness(command_result);
      let stdout_correctness = command_result_output_correctness(
        command_result.stdout_correct,
      );
      let stderr_correctness = command_result_output_correctness(
        command_result.stderr_correct,
      );
      let custom_scoring_correctness =
        command_result_custom_scoring_correctness(command_result);
      if (
        command_result.total_points < 0 ||
        (command_result.total_points === 0 &&
          command_result.total_points_possible !== 0)
      ) {
        return CorrectnessLevel.none_correct;
      }
      let show_info_only =
        command_result.stdout_points_possible === 0 &&
        command_result.stderr_points_possible === 0 &&
        (command_result.fdbk_settings.show_actual_stdout ||
          command_result.fdbk_settings.show_actual_stderr);
      let correctnesses = [
        return_code_correctness,
        stdout_correctness,
        stderr_correctness,
        custom_scoring_correctness,
      ];
      correctnesses = correctnesses.filter(
        (val) => val !== CorrectnessLevel.not_available,
      );
      if (correctnesses.length === 0) {
        if (show_info_only) {
          return CorrectnessLevel.info_only;
        }
        return CorrectnessLevel.not_available;
      }
      correctnesses = correctnesses.filter(
        (val) => val !== CorrectnessLevel.info_only,
      );
      if (correctnesses.length === 0) {
        return CorrectnessLevel.info_only;
      }
      if (correctnesses.every((val) => val === CorrectnessLevel.all_correct)) {
        return CorrectnessLevel.all_correct;
      }
      if (correctnesses.every((val) => val === CorrectnessLevel.none_correct)) {
        return CorrectnessLevel.none_correct;
      }
      return CorrectnessLevel.some_correct;
    };

    const command_result_return_code_correctness = (
      command_result: AGTestCommandResultFeedback,
    ) => {
      if (command_result.return_code_correct === null) {
        if (command_result.fdbk_settings.show_actual_return_code) {
          return CorrectnessLevel.info_only;
        }
        return CorrectnessLevel.not_available;
      } else if (command_result.return_code_correct) {
        return CorrectnessLevel.all_correct;
      }
      return CorrectnessLevel.none_correct;
    };

    const command_result_output_correctness = (
      output_is_correct: null | boolean,
    ) => {
      if (output_is_correct === null) {
        return CorrectnessLevel.not_available;
      } else if (output_is_correct) {
        return CorrectnessLevel.all_correct;
      }
      return CorrectnessLevel.none_correct;
    };

    const command_result_custom_scoring_correctness = (
      command_result: AGTestCommandResultFeedback,
    ) => {
      if (!command_result.custom_scoring_used) {
        return CorrectnessLevel.not_available;
      } else if (
        command_result.custom_scoring_points ===
        command_result.custom_scoring_points_possible
      ) {
        return CorrectnessLevel.all_correct;
      } else if (
        command_result.custom_scoring_points > 0 &&
        command_result.custom_scoring_points <
          command_result.custom_scoring_points_possible
      ) {
        return CorrectnessLevel.some_correct;
      }
      return CorrectnessLevel.none_correct;
    };

    created();

    return {
      d_globals,
      d_staff_description,
      CorrectnessLevel,
      command_result_correctness,
      command_result_return_code_correctness,
      command_result_output_correctness,
      command_result_custom_scoring_correctness,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/components/submission_detail.scss";
</style>
