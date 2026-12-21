<template>
  <div>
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
        ag_test_command_result.student_description !== null &&
        ag_test_command_result.student_description !== ''
      "
      :text="ag_test_command_result.student_description"
      ref="student_description"
    ></description-renderer>

    <description-renderer
      v-if="
        ag_test_command_result.student_on_fail_description !== null &&
        ag_test_command_result.student_on_fail_description !== ''
      "
      :text="ag_test_command_result.student_on_fail_description"
      ref="student_on_fail_description"
    ></description-renderer>

    <div ref="warnings" v-if="custom_scoring_error_msg" class="fieldset">
      <div class="legend"> Warnings </div>
      <info-blurb>
        Something unexpected happened while grading this test.
        <br />
        It might be a minor configuration issue, or the instructor script might
        have done something unexpected. Please notify your instructor so that
        they can diagnose and resolve this.
      </info-blurb>
      <div class="warning">
        {{ custom_scoring_error_msg }}
      </div>
    </div>

    <div ref="correctness" v-if="show_correctness_fieldset" class="fieldset">
      <div class="legend"> Correctness </div>

      <div
        class="feedback-section"
        ref="return_code_correctness"
        v-if="
          ag_test_command_result.return_code_correct !== null ||
          ag_test_command_result.timed_out
        "
      >
        <div class="feedback-row">
          <div class="feedback-label">Exit status:</div>
          <div class="feedback">
            <div class="short-output">
              <span
                v-if="
                  ag_test_command_result.timed_out !== null &&
                  ag_test_command_result.timed_out
                "
              >
                <i class="far fa-clock timed-out-icon" aria-hidden="true"></i>
                <span class="timed-out-msg"> (Timed out) </span>
              </span>
              <span
                v-else-if="ag_test_command_result.return_code_correct !== null"
              >
                <i
                  v-if="ag_test_command_result.return_code_correct"
                  class="fas fa-check correct-icon"
                  role="img"
                  aria-label="Correct"
                ></i>
                <i
                  v-else
                  class="fas fa-times incorrect-icon"
                  role="img"
                  aria-label="Incorrect"
                ></i>
              </span>
            </div>
          </div>
        </div>

        <div
          v-if="ag_test_command_result.return_code_points_possible > 0"
          class="feedback-row"
        >
          <div class="feedback-label hanging-indent"> Points: </div>
          <div class="feedback">
            <div class="short-output">
              {{ ag_test_command_result.return_code_points }}/{{
                ag_test_command_result.return_code_points_possible
              }}
            </div>
          </div>
        </div>

        <div
          v-if="
            ag_test_command_result.return_code_correct === false &&
            ag_test_command_result.expected_return_code !== null
          "
          class="feedback-row"
        >
          <div class="feedback-label hanging-indent"> Info: </div>
          <div class="feedback">
            <div v-if="!ag_test_command_result.timed_out" class="short-output">
              Expected {{ ag_test_command_result.expected_return_code }} status,
              but was {{ ag_test_command_result.actual_return_code }}
            </div>

            <div v-else class="short-output">
              Expected {{ ag_test_command_result.expected_return_code }} status,
              but command timed out
            </div>
          </div>
        </div>
      </div>

      <div
        class="feedback-section"
        ref="stdout_correctness"
        v-if="ag_test_command_result.stdout_correct !== null"
      >
        <div class="feedback-row">
          <div class="feedback-label"> Output: </div>
          <div class="feedback">
            <div class="short-output">
              <span v-if="ag_test_command_result.stdout_correct">
                <i
                  class="fas fa-check correct-icon"
                  role="img"
                  aria-label="Correct"
                ></i>
              </span>
              <span v-else>
                <i
                  class="fas fa-times incorrect-icon"
                  role="img"
                  aria-label="Incorrect"
                ></i>
              </span>
            </div>
          </div>
        </div>

        <div
          v-if="ag_test_command_result.stdout_points_possible > 0"
          class="feedback-row"
        >
          <div class="feedback-label hanging-indent"> Points: </div>
          <div class="feedback">
            <div class="short-output">
              {{ ag_test_command_result.stdout_points }}/{{
                ag_test_command_result.stdout_points_possible
              }}
            </div>
          </div>
        </div>
      </div>

      <div
        class="feedback-section"
        ref="stderr_correctness"
        v-if="ag_test_command_result.stderr_correct !== null"
      >
        <div class="feedback-row">
          <div class="feedback-label"> Error output: </div>
          <div class="feedback">
            <div class="short-output">
              <span v-if="ag_test_command_result.stderr_correct">
                <i
                  class="fas fa-check correct-icon"
                  role="img"
                  aria-label="Correct"
                ></i>
              </span>
              <span v-else>
                <i
                  class="fas fa-times incorrect-icon"
                  role="img"
                  aria-label="Incorrect"
                ></i>
              </span>
            </div>
          </div>
        </div>

        <div
          v-if="ag_test_command_result.stderr_points_possible > 0"
          class="feedback-row"
        >
          <div class="feedback-label hanging-indent"> Points: </div>
          <div class="feedback">
            <div class="short-output">
              {{ ag_test_command_result.stderr_points }}/{{
                ag_test_command_result.stderr_points_possible
              }}
            </div>
          </div>
        </div>
      </div>

      <div
        class="feedback-section"
        v-if="ag_test_command_result.custom_scoring_used"
        ref="custom_scoring_correctness"
      >
        <div class="feedback-row">
          <div class="feedback-label"> {{ custom_scoring_label }}: </div>
          <div class="feedback">
            <div class="short-output">
              <span v-if="only_custom_scoring_points_available">
                {{ ag_test_command_result.custom_scoring_points }}/{{
                  ag_test_command_result.custom_scoring_points_possible
                }}
              </span>
              <span v-else>
                {{
                  ag_test_command_result.custom_scoring_points < 0
                    ? ag_test_command_result.custom_scoring_points
                    : `+${ag_test_command_result.custom_scoring_points}`
                }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="
        d_output_size !== null &&
        (d_output_size.stdout_diff_size !== null ||
          d_output_size.stderr_diff_size !== null)
      "
      class="fieldset"
      ref="diffs"
    >
      <div class="legend"> Output Diffs </div>

      <div class="feedback-section">
        <div
          v-if="d_output_size.stdout_diff_size !== null"
          class="feedback-row"
        >
          <div v-if="d_stdout_diff !== null" class="diff-container">
            <diff
              ref="stdout_diff"
              :diff_contents="d_stdout_diff"
              diff_max_height="50vh"
              :progress="d_stdout_diff_load_progress"
              left_header="Expected Output"
              right_header="Student Output"
            >
            </diff>
          </div>
        </div>
      </div>

      <div class="feedback-section">
        <div
          v-if="d_output_size.stderr_diff_size !== null"
          class="feedback-row"
        >
          <div v-if="d_stderr_diff !== null" class="diff-container">
            <diff
              ref="stderr_diff"
              :diff_contents="d_stderr_diff"
              diff_max_height="50vh"
              :progress="d_stderr_diff_load_progress"
              left_header="Expected Error Output"
              right_header="Student Error Output"
            >
            </diff>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="
        ag_test_command_result.actual_return_code !== null ||
        (d_output_size !== null &&
          (d_output_size.stdout_size !== null ||
            d_output_size.stderr_size !== null))
      "
      class="fieldset"
      ref="actual_output"
    >
      <div class="legend"> Actual Output </div>

      <div
        class="feedback-section"
        v-if="d_output_size && d_output_size.stdout_size !== null"
        ref="actual_stdout_section"
      >
        <div class="feedback-row">
          <div class="feedback-label"> Output: </div>
          <div class="feedback">
            <div
              v-if="d_output_size && d_output_size.stdout_size === 0"
              class="short-output"
              >No output</div
            >
            <div v-else-if="d_stdout_content !== null" class="lengthy-output">
              <view-file
                :file_contents="d_stdout_content"
                view_file_max_height="50vh"
                :progress="d_stdout_load_progress"
                ref="stdout"
              ></view-file>
            </div>
          </div>
        </div>
      </div>

      <div
        class="feedback-section"
        v-if="d_output_size && d_output_size.stderr_size !== null"
        ref="actual_stderr_section"
      >
        <div class="feedback-row">
          <div class="feedback-label"> Error output: </div>
          <div class="feedback">
            <div
              v-if="d_output_size && d_output_size.stderr_size === 0"
              class="short-output"
              >No output</div
            >
            <div v-else-if="d_stderr_content !== null" class="lengthy-output">
              <view-file
                :file_contents="d_stderr_content"
                view_file_max_height="50vh"
                :progress="d_stderr_load_progress"
                ref="stderr"
              ></view-file>
            </div>
          </div>
        </div>
      </div>

      <div
        class="feedback-section"
        v-if="ag_test_command_result.actual_return_code !== null"
        ref="actual_return_code_section"
      >
        <div class="feedback-row">
          <div class="feedback-label"> Exit status: </div>
          <div class="feedback">
            <div
              :class="[
                'short-output',
                {
                  'actual-return-code-incorrect':
                    ag_test_command_result.return_code_correct === false,
                },
                {
                  'actual-return-code-correct':
                    ag_test_command_result.return_code_correct === true,
                },
              ]"
            >
              {{ ag_test_command_result.actual_return_code }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {
  AGTestCommand,
  AGTestCommandResultFeedback,
  CustomScoringError,
  ExpectedReturnCode,
  FeedbackCategory,
  ResultOutput,
  Submission,
  ValueFeedbackLevel,
} from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import Diff from "@/components/diff.vue";
import DescriptionRenderer from "@/components/project_view/submission_detail/description_renderer.vue";
import InfoBlurb from "@/components/InfoBlurb.vue";
import ViewFile from "@/components/view_file/view_file.vue";
import { handle_global_errors_async } from "@/error_handling";
import {
  PropType,
  inject,
  Ref,
  ref,
  computed,
  watch,
  defineComponent,
} from "vue";

export default defineComponent({
  name: "AGTestCommandResultDetail",
  components: {
    DescriptionRenderer,
    Diff,
    InfoBlurb,
    ViewFile,
  },
  props: {
    submission: {
      type: Object as PropType<Submission>,
      required: true,
    },
    ag_test_command_result: {
      type: Object as PropType<AGTestCommandResultFeedback>,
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

    const d_output_size = ref(
      null,
    ) as Ref<ResultOutput.AGTestCommandResultOutputSize | null>;

    const d_stdout_content = ref(null) as Ref<Promise<string> | null>;

    const d_stderr_content = ref(null) as Ref<Promise<string> | null>;

    const d_stdout_load_progress = ref<number | null>(null);

    const d_stderr_load_progress = ref<number | null>(null);

    const d_stdout_diff = ref(null) as Ref<Promise<string[]> | null>;

    const d_stderr_diff = ref(null) as Ref<Promise<string[]> | null>;

    const d_stdout_diff_load_progress = ref<number | null>(null);

    const d_stderr_diff_load_progress = ref<number | null>(null);

    const only_custom_scoring_points_available = computed(() => {
      if (!props.ag_test_command_result.custom_scoring_used) {
        return false;
      }
      return (
        props.ag_test_command_result.return_code_points_possible === 0 &&
        props.ag_test_command_result.stdout_points_possible === 0 &&
        props.ag_test_command_result.stderr_points_possible === 0
      );
    });

    const custom_scoring_label = computed(() => {
      if (props.ag_test_command_result.custom_scoring_label !== null) {
        return props.ag_test_command_result.custom_scoring_label;
      } else if (only_custom_scoring_points_available.value) {
        return "Points";
      } else {
        return "Instructor score adjustment";
      }
    });

    const custom_scoring_error_msg = computed(() => {
      switch (props.ag_test_command_result.custom_scoring_error) {
        case CustomScoringError.none:
          return null;
        case CustomScoringError.exceeded_max_points:
          return (
            "The custom score that was parsed from the output exceeded the max custom scoring" +
            " points possible. The max custom scoring points possible were awarded instead of" +
            " the parsed value"
          );
        case CustomScoringError.failed_to_find_pattern:
          return "Failed to find a custom score matching the configured pattern in output";
        case CustomScoringError.non_integer:
          return "The parsed custom score value was a non-integer. Only integer values are supported";
        default: {
          const _exhaustiveCheck: never =
            props.ag_test_command_result.custom_scoring_error;
          return _exhaustiveCheck;
        }
      }
    });

    const show_correctness_fieldset = computed(() => {
      return (
        props.ag_test_command_result.return_code_correct !== null ||
        (props.ag_test_command_result.timed_out !== null &&
          props.ag_test_command_result.timed_out!) ||
        props.ag_test_command_result.actual_return_code !== null ||
        props.ag_test_command_result.stdout_correct !== null ||
        props.ag_test_command_result.stderr_correct !== null ||
        props.ag_test_command_result.custom_scoring_used
      );
    });

    const on_fdbk_category_change = (
      new_value: FeedbackCategory,
      old_value: FeedbackCategory,
    ) => {
      return get_output();
    };

    const created = async () => {
      if (d_globals.user_roles.is_staff) {
        const ag_test_command = await AGTestCommand.get_by_pk(
          props.ag_test_command_result.ag_test_command_pk,
        );
        d_staff_description.value = ag_test_command.staff_description;
      }
      return get_output();
    };

    const get_output = handle_global_errors_async(async () => {
      d_stdout_content.value = null;
      d_stderr_content.value = null;
      d_stdout_diff.value = null;
      d_stderr_diff.value = null;
      d_output_size.value =
        await ResultOutput.get_ag_test_cmd_result_output_size(
          props.submission.pk,
          props.ag_test_command_result.pk,
          props.fdbk_category,
        );
      load_stdout_diff();
      load_stderr_diff();
      load_stdout_content();
      load_stderr_content();
    });

    const load_stdout_content = () => {
      if (
        d_output_size.value!.stdout_size === null ||
        d_output_size.value!.stdout_size === 0
      ) {
        return;
      }
      d_stdout_load_progress.value = null;
      d_stdout_content.value = ResultOutput.get_ag_test_cmd_result_stdout(
        props.submission.pk,
        props.ag_test_command_result.pk,
        props.fdbk_category,
        (event: ProgressEvent) => {
          if (event.lengthComputable) {
            d_stdout_load_progress.value =
              100 * ((1.0 * event.loaded) / event.total);
          }
        },
      );
    };

    const load_stderr_content = () => {
      if (
        d_output_size.value!.stderr_size === null ||
        d_output_size.value!.stderr_size === 0
      ) {
        return;
      }
      d_stderr_load_progress.value = null;
      d_stderr_content.value = ResultOutput.get_ag_test_cmd_result_stderr(
        props.submission.pk,
        props.ag_test_command_result.pk,
        props.fdbk_category,
        (event: ProgressEvent) => {
          if (event.lengthComputable) {
            d_stderr_load_progress.value =
              100 * ((1.0 * event.loaded) / event.total);
          }
        },
      );
    };

    const load_stdout_diff = () => {
      if (
        d_output_size.value!.stdout_diff_size === null ||
        d_output_size.value!.stdout_diff_size === 0
      ) {
        return;
      }
      d_stdout_diff_load_progress.value = null;
      d_stdout_diff.value = ResultOutput.get_ag_test_cmd_result_stdout_diff(
        props.submission.pk,
        props.ag_test_command_result.pk,
        props.fdbk_category,
        (event: ProgressEvent) => {
          if (event.lengthComputable) {
            d_stdout_diff_load_progress.value =
              100 * ((1.0 * event.loaded) / event.total);
          }
        },
      );
    };

    const load_stderr_diff = () => {
      if (
        d_output_size.value!.stderr_diff_size === null ||
        d_output_size.value!.stderr_diff_size === 0
      ) {
        return;
      }
      d_stderr_diff_load_progress.value = null;
      d_stderr_diff.value = ResultOutput.get_ag_test_cmd_result_stderr_diff(
        props.submission.pk,
        props.ag_test_command_result.pk,
        props.fdbk_category,
        (event: ProgressEvent) => {
          if (event.lengthComputable) {
            d_stderr_diff_load_progress.value =
              100 * ((1.0 * event.loaded) / event.total);
          }
        },
      );
    };

    void created();

    watch(() => props.fdbk_category, on_fdbk_category_change);

    return {
      d_globals,
      d_staff_description,
      d_output_size,
      d_stdout_content,
      d_stderr_content,
      d_stdout_load_progress,
      d_stderr_load_progress,
      d_stdout_diff,
      d_stderr_diff,
      d_stdout_diff_load_progress,
      d_stderr_diff_load_progress,
      ExpectedReturnCode,
      ValueFeedbackLevel,
      CustomScoringError,
      only_custom_scoring_points_available,
      custom_scoring_label,
      custom_scoring_error_msg,
      show_correctness_fieldset,
      on_fdbk_category_change,
      get_output,
      load_stdout_content,
      load_stderr_content,
      load_stdout_diff,
      load_stderr_diff,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/colors.scss" as *;
@use "@/styles/components/submission_detail.scss" as *;

.not-available-icon,
.correct-icon,
.incorrect-icon,
.timed-out-icon {
  padding: 0 5px 0 0;
}

.actual-return-code-correct {
  color: $ocean-blue;
}

.actual-return-code-incorrect {
  color: color.adjust($warning-red, $lightness: 5%);
}

.diff-container {
  background-color: white;
  border: 2px solid $pebble-medium;
  border-radius: 3px;
  margin-bottom: 5px;
}

.warning {
  word-wrap: break-word;
  padding: 0.625rem 0.875rem;
  margin-bottom: -1px; /* Prevent double borders */
  color: #721c24;
  background-color: #f8d7da;
  border: 1px solid #f5c6cb;
}
</style>
