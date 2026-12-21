<template>
  <div id="submission-detail">
    <div id="submitted-by">
      Submitted by:
      <span id="submitter">{{ submission.submitter }}</span>
      on
      <span id="submission-timestamp">{{
        format_datetime(submission.timestamp)
      }}</span>
    </div>

    <div v-if="show_score" id="submission-score">
      Score:
      <b
        >{{ submission_result.total_points }}/{{
          submission_result.total_points_possible
        }}</b
      >
    </div>
    <div
      v-if="submission.status === GradingStatus.waiting_for_deferred"
      id="deferred-tests-message"
      class="info-spacing grading-status"
      role="status"
    >
      Core tests finished. You can submit again now!
    </div>
    <div
      v-else-if="submission.status === GradingStatus.finished_grading"
      id="deferred-tests-message"
      class="info-spacing grading-status"
      role="status"
    >
      All tests finished.
    </div>

    <div
      v-if="show_auto_update_msg"
      id="auto-update-message"
      class="info-spacing"
    >
      This page will update automatically.
    </div>

    <div
      v-if="
        submission.status !== GradingStatus.waiting_for_deferred &&
        submission.status !== GradingStatus.finished_grading
      "
      id="grading-status-section"
      class="grading-status info-spacing"
      role="status"
    >
      <div v-if="submission.status === GradingStatus.received">
        We got your submission! It should be queued soon.
      </div>
      <div v-else-if="submission.status === GradingStatus.queued">
        <i class="queued-symbol">Q</i>
        Your submission is at position {{ submission.position_in_queue }} in the
        queue.
      </div>
      <div v-else-if="submission.status === GradingStatus.being_graded">
        <i class="fas fa-list being-graded-symbol" aria-hidden="true"></i>
        Your submission is being graded!
      </div>
      <div v-else-if="submission.status === GradingStatus.removed_from_queue">
        <i class="fas fa-eject removed-symbol" aria-hidden="true"></i>
        You removed this submission from the queue. That means it won't be
        graded, and it won't count towards your daily submission limit.
      </div>
      <div v-else-if="submission.status === GradingStatus.rejected">
        <i class="fas fa-ban rejected-symbol" aria-hidden="true"></i>
        Your submission has been rejected because it did not pass certain
        required checks (see first test suite results). It won't be graded, and
        it won't count towards your daily submission limit.
      </div>
      <div v-else-if="submission.status === GradingStatus.error">
        <i class="fas fa-skull error-symbol" aria-hidden="true"></i>
        An unexpected error occurred while grading your submission. This
        submission will not count towards your daily limit. Please wait a few
        minutes and try your submission again. If the problem persists, please
        contact <b>{{ SYSADMIN_CONTACT }}</b> and include the information
        <b>"Submission ID: {{ submission.pk }}"</b> in your email.
      </div>
    </div>

    <div class="info-spacing">
      <button
        v-if="
          is_group_member &&
          (submission_with_results.status === GradingStatus.received ||
            submission_with_results.status === GradingStatus.queued)
        "
        id="remove-submission-from-queue-button"
        class="red-button"
        @click="d_show_remove_submission_from_queue_modal = true"
      >
        Remove from Queue
      </button>
    </div>

    <div
      v-if="submission.is_bonus_submission"
      id="is-bonus-submission-message"
      class="info-spacing"
    >
      <i class="fas fa-star bonus-icon" aria-hidden="true"></i>
      This submission used one of your bonus submissions.
    </div>

    <div
      v-if="does_not_count_for_current_user"
      id="does-not-count-for-user-message"
      class="info-spacing"
    >
      <i
        class="fas fa-exclamation-circle submission-does-not-count-icon"
        aria-hidden="true"
      ></i>
      Since you ran out of late day tokens, this submission will
      <b>NOT</b> count towards your final grade.
    </div>
    <div
      v-else-if="submission_with_results.does_not_count_for.length"
      class="info-spacing"
    >
      <div id="does-not-count-for-label">
        This submission does <span class="does-not-count">NOT</span> count for
        the following users:
      </div>
      <div id="does-not-count-for-list" role="list">
        <div
          v-for="(username, index) of submission.does_not_count_for"
          :key="index"
          class="does-not-count-for-list-item"
          role="listitem"
        >
          <span class="list-icon">
            <i
              class="fas fa-exclamation-circle submission-does-not-count-icon"
              aria-hidden="true"
            ></i>
          </span>
          <span class="username">{{ username }}</span>
        </div>
      </div>
    </div>

    <div class="submitted-files" role="list">
      <div
        v-for="(filename, index) of submission.submitted_filenames"
        :key="index"
        class="submitted-file"
        role="listitem"
      >
        <button
          data-testid="open_file_button"
          :class="[
            'unstyled-button',
            { 'current-file': current_filename === filename },
          ]"
          @click="view_file(filename)"
          >{{ filename }}</button
        >
        <button
          aria-label="Download file"
          class="unstyled-button"
          @click="download_file(filename)"
        >
          <i
            class="fa fa-file-download download-file-icon"
            aria-hidden="true"
          ></i>
        </button>
      </div>
    </div>

    <progress-overlay
      v-if="d_downloading_file"
      :progress="d_download_progress"
    ></progress-overlay>

    <div id="view-file-region" v-if="current_filename !== null">
      <code-theme-toggle
        class="code-theme-toggle-container"
      ></code-theme-toggle>
      <view-file
        id="view-file-container"
        :filename="current_filename"
        :file_contents="current_file_contents"
        :progress="load_contents_progress"
        view_file_max_height="50vh"
        :is_code_file="true"
      ></view-file>
    </div>

    <div class="discarded-files" v-if="submission.discarded_files.length !== 0">
      <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
      The following unexpected files were <b>discarded</b>:
      <div role="list">
        <div
          v-for="(filename, index) of submission.discarded_files"
          :key="index"
          class="discarded-file"
          role="listitem"
        >
          <i class="far fa-trash-alt" aria-hidden="true"></i>
          "{{ filename }}"
        </div>
      </div>
    </div>

    <div
      v-if="
        d_globals.user_roles.is_staff &&
        submission_with_results.status !== GradingStatus.removed_from_queue
      "
      id="adjust-feedback-section"
      class="info-spacing"
    >
      <label id="adjust-feedback-label" for="adjust-feedback-select">
        Adjust Feedback
      </label>
      <select
        id="adjust-feedback-select"
        class="select"
        :disabled="d_loading_results"
        :value="feedback_category"
        @change="
          load_adjusted_fdbk(
            ($event.target as HTMLSelectElement).value as FeedbackCategory,
          )
        "
      >
        <option
          v-if="d_globals.user_roles.is_admin || is_group_member"
          ref="normal_feedback_option"
          :value="FeedbackCategory.normal"
        >
          Normal
        </option>
        <option
          v-if="d_globals.user_roles.is_admin || is_group_member"
          ref="past_limit_feedback_option"
          :value="FeedbackCategory.past_limit_submission"
        >
          Past Limit
        </option>
        <option
          ref="ultimate_submission_feedback_option"
          :value="FeedbackCategory.ultimate_submission"
        >
          Final Graded
        </option>
        <option
          ref="staff_viewer_feedback_option"
          :value="FeedbackCategory.staff_viewer"
        >
          Student Lookup
        </option>
        <option
          v-if="d_globals.user_roles.is_admin || is_group_member"
          ref="max_feedback_option"
          :value="FeedbackCategory.max"
        >
          Max
        </option>
      </select>
    </div>

    <!-- show old hints here -->

    <mutation-suite-results
      ref="mutation_suite_results"
      v-if="submission_result.mutation_test_suite_results.length"
      :submission="submission"
      :mutation_test_suite_results="
        submission_result.mutation_test_suite_results
      "
      :fdbk_category="feedback_category"
    >
    </mutation-suite-results>

    <AGTestSuiteResultDetail
      v-for="(
        ag_test_suite_result, index
      ) of submission_result.ag_test_suite_results"
      :key="ag_test_suite_result.pk"
      :submission="submission"
      :ag_test_suite_result="ag_test_suite_result"
      :fdbk_category="feedback_category"
      :is_first_suite="index === 0"
    ></AGTestSuiteResultDetail>

    <modal
      v-if="d_show_remove_submission_from_queue_modal"
      @close="d_show_remove_submission_from_queue_modal = false"
      ref="remove_submission_from_queue_modal"
      size="large"
      click_outside_to_close
      aria_labelledby="remove-from-queue-modal-title"
      aria_describedby="remove-from-queue-modal-description"
      initial_focus="#remove-from-queue-modal-title"
    >
      <h2 id="remove-from-queue-modal-title" class="modal-header" tabindex="-1"
        >Confirm Remove from Queue</h2
      >
      <div class="modal-body">
        <div id="remove-from-queue-modal-description"
          >Are you sure you want to remove this submission from the grading
          queue?
          <ul>
            <li>This action cannot be undone</li>
            <li>Once removed, the submission will NOT be graded</li>
            <li
              >The next time you submit, that submission will be placed at the
              back of the grading queue
            </li>
          </ul>
        </div>
      </div>

      <APIErrors ref="api_errors"></APIErrors>

      <div class="modal-button-footer">
        <button
          id="confirm-remove-submission-from-queue-button"
          class="red-button"
          :disabled="d_removing_from_queue"
          @click="remove_submission_from_queue"
        >
          Remove from Queue
        </button>
        <button
          id="cancel-remove-submission-from-queue-button"
          class="white-button"
          @click="d_show_remove_submission_from_queue_modal = false"
        >
          Cancel
        </button>
      </div>
    </modal>
  </div>
</template>

<script lang="ts">
import {
  Course,
  FeedbackCategory,
  GradingStatus,
  Group,
  Submission,
  SubmissionResultFeedback,
  SubmissionResults,
  SubmissionWithResults,
} from "ag-client-typescript";
import * as FileSaver from "file-saver";
import { GlobalData } from "@/app.vue";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import Modal from "@/components/modal.vue";
import ProgressOverlay from "@/components/progress_overlay.vue";
import AGTestSuiteResultDetail from "@/components/project_view/submission_detail/ag_test_suite_result_detail.vue";
import { CorrectnessLevel } from "@/components/project_view/submission_detail/correctness";
import MutationSuiteResults from "@/components/project_view/submission_detail/mutation_suite_results.vue";
import ResultPanel from "@/components/project_view/submission_detail/result_panel.vue";
import CodeThemeToggle from "@/components/view_file/code_theme_toggle.vue";
import ViewFile from "@/components/view_file/view_file.vue";
import { SYSADMIN_CONTACT } from "@/constants";
import {
  handle_api_errors_async,
  handle_global_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { format_datetime, toggle } from "@/utils";
import {
  PropType,
  inject,
  Ref,
  ref,
  computed,
  watch,
  defineComponent,
} from "vue";
import { use_open_files } from "@/composables/use_open_files";

export default defineComponent({
  name: "SubmissionDetail",
  components: {
    APIErrors,
    AGTestSuiteResultDetail,
    CodeThemeToggle,
    Modal,
    MutationSuiteResults,
    ProgressOverlay,
    ResultPanel,
    ViewFile,
  },
  props: {
    submission_with_results: {
      type: Object as PropType<SubmissionWithResults>,
      required: true,
    },
    course: {
      type: Object as PropType<Course>,
      required: true,
    },
    group: {
      type: Object as PropType<Group>,
      required: true,
    },
    is_ultimate_submission: {
      type: Boolean,
      required: true,
    },
  },
  setup(props) {
    const {
      current_filename,
      load_contents_progress,
      current_file_contents,
      open_file,
      update_file,
      delete_file,
      close_all_files,
      rename_file,
    } = use_open_files();

    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_submission_fdbk_override = ref(
      null,
    ) as Ref<null | SubmissionResultFeedback>;

    const d_fdbk_category_override = ref(null) as Ref<FeedbackCategory | null>;

    const d_show_remove_submission_from_queue_modal = ref(false);

    const d_loading_results = ref(false);

    const d_removing_from_queue = ref(false);

    const d_downloading_file = ref(false);

    const d_download_progress = ref<number | null>(null);

    const submission = computed(() => {
      return new Submission(props.submission_with_results);
    });

    const submission_result = computed(() => {
      return d_submission_fdbk_override.value === null
        ? props.submission_with_results.results
        : d_submission_fdbk_override.value;
    });

    const show_score = computed(() => {
      return (
        (submission.value.status === GradingStatus.waiting_for_deferred ||
          submission.value.status === GradingStatus.finished_grading) &&
        submission_result.value !== null &&
        Number(submission_result.value.total_points_possible) !== 0
      );
    });

    const feedback_category = computed((): FeedbackCategory => {
      if (d_fdbk_category_override.value !== null) {
        return d_fdbk_category_override.value;
      }
      if (d_globals.user_roles!.is_staff) {
        if (
          is_group_member.value ||
          (props.is_ultimate_submission && d_globals.user_roles!.is_admin)
        ) {
          return FeedbackCategory.max;
        }
        return FeedbackCategory.staff_viewer;
      }
      if (props.is_ultimate_submission) {
        return FeedbackCategory.ultimate_submission;
      }
      if (submission.value.is_past_daily_limit) {
        return FeedbackCategory.past_limit_submission;
      }
      return FeedbackCategory.normal;
    });

    const show_auto_update_msg = computed(() => {
      return (
        submission.value.status === GradingStatus.received ||
        submission.value.status === GradingStatus.queued ||
        submission.value.status === GradingStatus.being_graded ||
        (d_globals.user_roles.is_staff &&
          submission.value.status === GradingStatus.waiting_for_deferred)
      );
    });

    const does_not_count_for_current_user = computed(() => {
      return (
        submission.value.does_not_count_for.findIndex(
          (username) => username === d_globals.current_user!.username,
        ) !== -1
      );
    });

    const is_group_member = computed(() => {
      return (
        props.group.member_names.findIndex(
          (member_name) => member_name === d_globals.current_user!.username,
        ) !== -1
      );
    });

    const on_selected_submission_change = (
      new_value: SubmissionWithResults,
      old_value: SubmissionWithResults,
    ) => {
      d_submission_fdbk_override.value = null;
      d_fdbk_category_override.value = null;
      close_all_files();
    };

    const load_adjusted_fdbk = handle_global_errors_async(
      (fdbk_category: FeedbackCategory) => {
        return toggle(d_loading_results, "value", async () => {
          d_submission_fdbk_override.value =
            await SubmissionResults.get_submission_result(
              submission.value.pk,
              fdbk_category,
            );
          d_fdbk_category_override.value = fdbk_category;
        });
      },
    );

    const view_file = (filename: string) => {
      open_file(filename, (progress_callback) =>
        submission.value.get_file_content(filename, progress_callback),
      );
    };

    const download_file = handle_global_errors_async((filename: string) => {
      d_download_progress.value = null;
      return toggle(d_downloading_file, "value", async () => {
        const content = submission.value.get_file_content(filename, (event) => {
          if (event.lengthComputable) {
            d_download_progress.value =
              100 * ((1.0 * event.loaded) / event.total);
          }
        });
        FileSaver.saveAs(new File([await content], filename));
      });
    });

    const remove_submission_from_queue = handle_api_errors_async(
      make_error_handler_func(api_errors),
    )(() => {
      return toggle(d_removing_from_queue, "value", async () => {
        await submission.value.remove_from_queue();
        d_show_remove_submission_from_queue_modal.value = false;
      });
    });

    watch(() => props.submission_with_results, on_selected_submission_change);

    return {
      d_globals,
      current_filename,
      load_contents_progress,
      current_file_contents,
      open_file,
      update_file,
      delete_file,
      close_all_files,
      rename_file,
      d_submission_fdbk_override,
      d_fdbk_category_override,
      d_show_remove_submission_from_queue_modal,
      d_loading_results,
      d_removing_from_queue,
      d_downloading_file,
      d_download_progress,
      CorrectnessLevel,
      FeedbackCategory,
      GradingStatus,
      format_datetime,
      SYSADMIN_CONTACT,
      submission,
      submission_result,
      show_score,
      feedback_category,
      show_auto_update_msg,
      does_not_count_for_current_user,
      is_group_member,
      on_selected_submission_change,
      load_adjusted_fdbk,
      view_file,
      download_file,
      remove_submission_from_queue,
      api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/modal.scss" as *;

* {
  box-sizing: border-box;
}

#submission-detail {
  margin: 0.875rem;
}

#submitted-by {
  font-size: 1.125rem;
  margin-bottom: 0.375rem;
}

#submitter {
  color: color.adjust($ocean-blue, $lightness: -10%);
}

#submission-timestamp {
  color: color.adjust($green, $lightness: -20%);
}

#submission-score {
  font-size: 1.25rem;
  margin: 0.625rem 0;
}

.grading-status {
  color: color.adjust($stormy-gray-dark, $lightness: -15%);

  .queued-symbol {
    font-weight: bold;
    color: color.adjust($sky-blue, $lightness: -10%);
  }

  .being-graded-symbol {
    color: $ocean-blue;
  }

  .finished-grading-symbol {
    color: green;
  }

  .removed-symbol {
    color: $orange;
  }

  .error-symbol,
  .rejected-symbol {
    color: crimson;
  }
}

.bonus-icon {
  color: color.adjust($light-blue, $lightness: -10%);
  padding-right: 0.375rem;
}

.submission-does-not-count-icon {
  color: $coral-pink;
  padding-right: 0.375rem;
}

.does-not-count-for-list-item {
  margin: 0.25rem 0;
  padding-left: 1rem;
}

.submitted-files {
  margin: 1rem 0 0.375rem;

  .submitted-file {
    margin: 0.25rem 0;
    color: color.adjust($ocean-blue, $lightness: -10%);
  }

  .current-file {
    color: black;
    cursor: default;
  }

  .download-file-icon {
    margin-left: 0.625rem;
  }
}

#view-file-region {
  position: relative;

  .code-theme-toggle-container {
    position: absolute;
    top: 0;
    right: 1px;
    margin-top: -1.875rem;
  }

  #view-file-container {
    margin-bottom: 0.625rem;
    border: 1px solid $pebble-medium;
  }
}

.discarded-files {
  margin: 0.625rem 0;
  font-size: 1rem;

  .discarded-file {
    margin: 0.25rem 0;
    padding-left: 1rem;
  }

  .fa-exclamation-triangle {
    color: color.adjust($light-yellow, $lightness: -25%);
  }

  .fa-trash-alt {
    color: $cherry;
  }
}

#adjust-feedback-label {
  padding-right: 0.125rem;
}

#adjust-feedback-select:disabled:hover {
  cursor: wait;
}

.info-spacing {
  margin: 0.625rem 0;
}
</style>
