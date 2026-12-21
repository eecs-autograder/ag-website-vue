<template>
  <div id="ag-case-setup-result">
    <div
      class="fieldset"
      role="region"
      :aria-label="`${ag_test_suite_result.ag_test_suite_name} test suite setup result`"
      v-if="
        (ag_test_suite_result.setup_timed_out !== null &&
          ag_test_suite_result.setup_timed_out) ||
        ag_test_suite_result.setup_return_code !== null
      "
    >
      <div class="legend"> Correctness </div>
      <div id="exit-status-section">
        <div class="feedback-row">
          <div class="feedback-label"> Exit status: </div>
          <div class="feedback">
            <div class="correctness-output">
              <span
                v-if="
                  ag_test_suite_result.setup_timed_out !== null &&
                  this.ag_test_suite_result.setup_timed_out === true
                "
              >
                <i class="far fa-clock timed-out-icon" aria-hidden="true"></i>
                <span class="timed-out-msg"> (Timed out) </span>
              </span>
              <span v-else>
                {{ ag_test_suite_result.setup_return_code }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="
        d_output_size !== null &&
        (d_output_size.setup_stdout_size !== null ||
          d_output_size.setup_stderr_size !== null)
      "
      class="fieldset"
      role="region"
      :aria-label="`${ag_test_suite_result.ag_test_suite_name} test suite setup output`"
      ref="actual_output"
    >
      <div class="legend"> Actual Output </div>

      <div
        v-if="d_output_size.setup_stdout_size !== null"
        ref="setup_stdout_section"
        class="feedback-row"
      >
        <div class="feedback-label"> Output: </div>
        <div class="feedback">
          <div v-if="d_output_size.setup_stdout_size === 0" class="short-output"
            >No output</div
          >
          <div
            v-else-if="d_setup_stdout_content !== null"
            class="lengthy-output"
          >
            <view-file
              :file_contents="d_setup_stdout_content"
              view_file_max_height="50vh"
              :progress="d_setup_stdout_load_progress"
              ref="setup_stdout"
            ></view-file>
          </div>
        </div>
      </div>

      <div
        v-if="d_output_size.setup_stderr_size !== null"
        ref="setup_stderr_section"
        class="feedback-row"
      >
        <div class="feedback-label"> Error output: </div>
        <div class="feedback">
          <div v-if="d_output_size.setup_stderr_size === 0" class="short-output"
            >No output</div
          >
          <div
            v-else-if="d_setup_stderr_content !== null"
            class="lengthy-output"
          >
            <view-file
              :file_contents="d_setup_stderr_content"
              view_file_max_height="50vh"
              :progress="d_setup_stderr_load_progress"
              ref="setup_stderr"
            ></view-file>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {
  AGTestSuiteResultFeedback,
  FeedbackCategory,
  ResultOutput,
  Submission,
} from "ag-client-typescript";
import ViewFile from "@/components/view_file/view_file.vue";
import { new_handle_global_errors_async } from "@/error_handling";
import { PropType, Ref, ref, watch, defineComponent } from "vue";

export default defineComponent({
  name: "AGTestSuiteSetupResultDetail",
  components: {
    ViewFile,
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
  },
  setup(props) {
    const d_setup_stdout_content = ref(null) as Ref<Promise<string> | null>;

    const d_setup_stderr_content = ref(null) as Ref<Promise<string> | null>;

    const d_setup_stdout_load_progress = ref<number | null>(null);

    const d_setup_stderr_load_progress = ref<number | null>(null);

    const d_output_size = ref(
      null,
    ) as Ref<ResultOutput.AGTestSuiteResultOutputSize | null>;

    const on_fdbk_category_change = (
      new_value: FeedbackCategory,
      old_value: FeedbackCategory,
    ) => {
      return get_output();
    };

    const created = async () => {
      await get_output();
    };

    const get_output = new_handle_global_errors_async(async () => {
      d_setup_stdout_content.value = null;
      d_setup_stderr_content.value = null;
      d_output_size.value =
        await ResultOutput.get_ag_test_suite_result_output_size(
          props.submission.pk,
          props.ag_test_suite_result.pk,
          props.fdbk_category,
        );
      load_setup_stdout();
      load_setup_stderr();
    });

    const load_setup_stdout = () => {
      if (
        d_output_size.value!.setup_stdout_size === null ||
        d_output_size.value!.setup_stdout_size === 0
      ) {
        return;
      }
      d_setup_stdout_load_progress.value = null;
      d_setup_stdout_content.value =
        ResultOutput.get_ag_test_suite_result_setup_stdout(
          props.submission.pk,
          props.ag_test_suite_result.pk,
          props.fdbk_category,
          (event: ProgressEvent) => {
            if (event.lengthComputable) {
              d_setup_stdout_load_progress.value =
                100 * ((1.0 * event.loaded) / event.total);
            }
          },
        );
    };

    const load_setup_stderr = () => {
      if (
        d_output_size.value!.setup_stderr_size === null ||
        d_output_size.value!.setup_stderr_size === 0
      ) {
        return;
      }
      d_setup_stderr_load_progress.value = null;
      d_setup_stderr_content.value =
        ResultOutput.get_ag_test_suite_result_setup_stderr(
          props.submission.pk,
          props.ag_test_suite_result.pk,
          props.fdbk_category,
          (event: ProgressEvent) => {
            if (event.lengthComputable) {
              d_setup_stderr_load_progress.value =
                100 * ((1.0 * event.loaded) / event.total);
            }
          },
        );
    };

    created();

    watch(() => props.fdbk_category, on_fdbk_category_change);

    return {
      d_setup_stdout_content,
      d_setup_stderr_content,
      d_setup_stdout_load_progress,
      d_setup_stderr_load_progress,
      d_output_size,
      on_fdbk_category_change,
      get_output,
      load_setup_stdout,
      load_setup_stderr,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/components/submission_detail.scss";

.timed-out-icon {
  padding: 0 0.125rem 0 0.375rem;
}
</style>
