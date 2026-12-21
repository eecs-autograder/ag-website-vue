<template>
  <div id="submit-component">
    <div id="deadline-container">
      <div id="deadline-text" v-if="project.soft_closing_time !== null">
        Due on
        <span id="deadline" class="date">
          {{ format_datetime(project.soft_closing_time) }}
        </span>
        {{ " "
        }}<span id="deadline-countdown">{{
          time_until_soft_closing_time
        }}</span>
      </div>
      <div id="extension-text" v-if="group.extended_due_date !== null">
        Extension:
        <span id="extension" class="date">
          {{ format_datetime(group.extended_due_date) }}
        </span>
        {{ " "
        }}<span id="extension-countdown">{{ time_until_extension }}</span>
      </div>
      <div
        id="late-days-used"
        class="limit-container"
        v-if="d_globals.current_user!.username in group.late_days_used"
      >
        <span class="allotment">{{
          group.late_days_used[d_globals.current_user!.username]
        }}</span>
        late day<template
          v-if="group.late_days_used[d_globals.current_user!.username] !== 1"
          >s</template
        >
        used on this project.
      </div>
    </div>

    <group-members :group="group"></group-members>

    <div id="all-limits-container">
      <div
        id="submissions-used"
        class="limit-container"
        v-if="project.submission_limit_per_day !== null"
      >
        <span class="allotment">
          {{ group.num_submits_towards_limit }}/{{ num_submissions_per_day }}
        </span>
        submissions used today.
      </div>
      <div
        id="submissions-used-towards-limit"
        class="limit-container"
        v-if="project.total_submission_limit !== null"
      >
        <span class="allotment">
          {{ group.num_submits_towards_limit }}/{{
            project.total_submission_limit
          }}
        </span>
        total submissions used <b>(forever!)</b>.
      </div>
      <div
        id="bonus-submissions-remaining"
        class="limit-container"
        v-if="
          project.num_bonus_submissions !== 0 ||
          group.bonus_submissions_remaining !== 0
        "
      >
        <span class="allotment">
          {{ group.bonus_submissions_remaining }}
        </span>
        bonus submission<template v-if="group.bonus_submissions_remaining !== 1"
          >s</template
        >
        remaining.
      </div>
      <div
        id="late-days-remaining"
        class="limit-container"
        v-if="show_late_day_count"
      >
        <i
          v-if="late_days_remaining === null"
          class="loading fa fa-spinner fa-pulse"
          role="img"
          aria-label="Loading"
        ></i>
        {{ " "
        }}<span class="allotment">
          {{ late_days_remaining }}
        </span>
        late day token<template v-if="late_days_remaining !== 1">s</template>
        remaining.
      </div>
    </div>

    <expected-student-files-list
      v-if="project.expected_student_files.length !== 0"
      :expected_student_files="project.expected_student_files"
    />

    <file-upload
      ref="submit_file_upload"
      @upload_files="process_files"
      :disable_upload_button="!honor_pledged_signed"
      role="region"
      aria-label="Upload files & submit"
    >
      <template v-slot:before_upload_button v-if="project.use_honor_pledge">
        <div class="honor-pledge-text">
          <div class="honor-pledge-header">
            You must agree to the honor pledge before submitting:
          </div>
          {{ project.honor_pledge_text }}
        </div>

        <div class="confirm-pledge">
          <label class="label">
            Sign your username "{{ expected_honor_pledge_signature }}" to
            confirm: <br />
            <input
              type="text"
              class="input"
              v-model="d_honor_pledge_signature"
            />
          </label>
        </div>
      </template>
      <template v-slot:upload_button_text>
        Submit
        <template v-if="submission_might_use_late_day">(Use late day)</template>
      </template>
    </file-upload>

    <modal
      ref="confirm_submit_modal"
      v-if="d_show_confirm_submit_modal"
      @close="d_show_confirm_submit_modal = false"
      size="large"
      :include_closing_x="false"
      aria_labelledby="confirm-submit-title"
      :aria_describedby="
        file_mismatches_present ? 'confirm-submit-description' : undefined
      "
      initial_focus="#confirm-submit-title"
    >
      <h2 id="confirm-submit-title" class="modal-header" tabindex="-1"
        >Confirm Submit</h2
      >
      <p
        v-if="file_mismatches_present"
        id="confirm-submit-description"
        class="mismatch-summary"
      >
        Some of your files don't match what this project expects. Review the
        warnings below before submitting.
      </p>
      <div class="file-list-header">Files to submit</div>
      <ul class="file-list">
        <li
          v-for="(filename, index) of submitted_filenames"
          :key="index"
          class="list-item"
          >{{ filename }}</li
        >
      </ul>

      <template
        v-if="
          missing_files.length !== 0 ||
          patterns_with_too_few_matches.length !== 0
        "
      >
        <div class="file-list-header">
          <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
          Missing files detected
          <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
        </div>
        <ul class="file-list">
          <li
            v-for="(filename, index) of missing_files"
            :key="index"
            class="list-item"
          >
            <div class="filename">{{ filename }}</div>
          </li>
          <li
            v-for="(mismatch, index) of patterns_with_too_few_matches"
            :key="index"
            class="list-item"
          >
            Expected at least
            <span class="num-files">{{ mismatch.num_expected }}</span>
            file(s) matching the pattern
            <span class="filename">{{ mismatch.pattern }}</span> but got
            <span class="num-files">{{ mismatch.actual_num }}</span>
          </li>
        </ul>
      </template>

      <template
        v-if="
          unexpected_files.length !== 0 ||
          patterns_with_too_many_matches.length !== 0
        "
      >
        <div class="file-list-header">
          <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
          Extra files detected (these will be discarded arbitrarily)
          <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
        </div>
        <ul class="file-list">
          <li
            v-for="(filename, index) of unexpected_files"
            :key="index"
            class="list-item filename"
            >"{{ filename }}"</li
          >
          <li
            v-for="(mismatch, index) of patterns_with_too_many_matches"
            :key="index"
            class="list-item"
          >
            Expected no more than
            <span class="num-files">{{ mismatch.num_expected }}</span>
            file(s) matching the pattern
            <span class="filename">{{ mismatch.pattern }}</span> but got
            <span class="num-files">{{ mismatch.actual_num }}</span>
          </li>
        </ul>
      </template>
      <div class="modal-button-footer">
        <button
          type="button"
          data-testid="submit_button"
          :class="file_mismatches_present ? 'orange-button' : 'green-button'"
          @click="submit"
          :disabled="d_submitting"
        >
          Submit <template v-if="file_mismatches_present">Anyway</template>
        </button>
        <button
          type="button"
          class="white-button"
          data-testid="cancel_submit_button"
          @click="d_show_confirm_submit_modal = false"
          :disabled="d_submitting"
          >Cancel</button
        >
      </div>
      <div id="submit-progress">
        <progress-bar
          v-if="d_submitting"
          :progress="d_submit_progress"
        ></progress-bar>
      </div>
      <APIErrors ref="api_errors"></APIErrors>
    </modal>
  </div>
</template>

<script lang="ts">
import {
  Course,
  ExpectedStudentFile,
  Group,
  Project,
  Submission,
  User,
} from "ag-client-typescript";
import { minimatch } from "minimatch";
import moment from "moment";
import { GlobalData } from "@/app.vue";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import FileUpload from "@/components/file_upload.vue";
import { FileUploadExposed } from "@/exposed_component_types/file_upload_exposed";
import Modal from "@/components/modal.vue";
import ProgressBar from "@/components/progress_bar.vue";
import GroupMembers from "@/components/project_view/group_members.vue";
import Tooltip from "@/components/tooltip.vue";
import {
  handle_api_errors_async,
  handle_global_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { assert_not_null, format_datetime, toggle } from "@/utils";
import ExpectedStudentFilesList from "./expected_student_files_list.vue";
import {
  PropType,
  inject,
  Ref,
  ref,
  computed,
  onUnmounted,
  defineComponent,
} from "vue";

interface ExpectedFilePatternMismatch {
  pattern: string;
  num_expected: number;
  actual_num: number;
}

const MINIMATCH_ARGS = {
  nobrace: true,
  noglobstar: true,
  noext: true,
  nocomment: true,
  nonegate: true,
};

export default defineComponent({
  name: "Submit",
  components: {
    APIErrors,
    ExpectedStudentFilesList,
    FileUpload,
    GroupMembers,
    Modal,
    ProgressBar,
    Tooltip,
  },
  props: {
    course: {
      type: Object as PropType<Course>,
      required: true,
    },
    project: {
      type: Object as PropType<Project>,
      required: true,
    },
    group: {
      type: Object as PropType<Group>,
      required: true,
    },
  },
  emits: ["submitted"],
  setup(props, { emit }) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const submit_file_upload = ref(null) as Ref<FileUploadExposed | null>;

    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_honor_pledge_signature = ref("");

    const d_submitting = ref(false);

    const d_submit_progress = ref(0);

    const d_show_confirm_submit_modal = ref(false);

    const submitted_files = ref([]) as Ref<File[]>;

    const submitted_filenames = ref([]) as Ref<string[]>;

    const unexpected_files = ref([]) as Ref<string[]>;

    const missing_files = ref([]) as Ref<string[]>;

    const patterns_with_too_few_matches = ref([]) as Ref<
      ExpectedFilePatternMismatch[]
    >;

    const patterns_with_too_many_matches = ref([]) as Ref<
      ExpectedFilePatternMismatch[]
    >;

    const late_days_remaining = ref<number | null>(null);

    const d_now = ref(moment()) as Ref<moment.Moment>;

    const d_now_timer_id = ref(null) as Ref<ReturnType<
      typeof setInterval
    > | null>;

    const time_until_soft_closing_time = computed(() => {
      if (props.group.extended_due_date !== null) {
        return "";
      }
      assert_not_null(props.project.soft_closing_time);
      const deadline = moment(props.project.soft_closing_time);
      if (d_now.value.isAfter(deadline)) {
        return "";
      }
      return format_time_until_deadline({
        deadline: deadline,
        now: d_now.value,
      });
    });

    const time_until_extension = computed(() => {
      assert_not_null(props.group.extended_due_date);
      const extension = moment(props.group.extended_due_date);
      if (d_now.value.isAfter(extension)) {
        return "";
      }
      return format_time_until_deadline({
        deadline: extension,
        now: d_now.value,
      });
    });

    const num_submissions_per_day = computed(() => {
      if (
        props.project.groups_combine_daily_submissions &&
        props.project.submission_limit_per_day !== null
      ) {
        return (
          props.project.submission_limit_per_day *
          props.group.member_names.length
        );
      }
      return props.project.submission_limit_per_day;
    });

    const show_late_day_count = computed((): boolean => {
      if (!props.project.allow_late_days) {
        return false;
      }
      if (props.course.num_late_days !== 0) {
        return true;
      }
      return (
        late_days_remaining.value !== null && late_days_remaining.value !== 0
      );
    });

    const submission_might_use_late_day = computed(() => {
      if (!props.project.allow_late_days) {
        return false;
      }
      if (
        late_days_remaining.value === null ||
        late_days_remaining.value === 0
      ) {
        return false;
      }
      if (props.project.soft_closing_time === null) {
        return false;
      }
      let deadline = moment(props.project.soft_closing_time);
      if (props.group.extended_due_date !== null) {
        deadline = moment(props.group.extended_due_date);
      }
      const late_days_used =
        props.group.late_days_used[d_globals.current_user!.username];
      if (late_days_used !== undefined) {
        deadline = deadline.add(late_days_used, "d");
      }
      return d_now.value.isAfter(deadline);
    });

    const file_mismatches_present = computed(() => {
      return (
        unexpected_files.value.length !== 0 ||
        missing_files.value.length !== 0 ||
        patterns_with_too_few_matches.value.length !== 0 ||
        patterns_with_too_many_matches.value.length !== 0
      );
    });

    const honor_pledged_signed = computed(() => {
      if (!props.project.use_honor_pledge || d_globals.user_roles.is_staff) {
        return true;
      }
      assert_not_null(d_globals.current_user);
      const signature = d_honor_pledge_signature.value.trim().toLowerCase();

      // Accept any substring of the current user's username that starts
      // with at least the part of the username before the "@" sign.
      // For example:
      // - YES: jameslp, jameslp@umich.edu, jameslp@umi
      // - NO: ameslp, jameslp@umich.eduuuuuu
      return (
        signature === expected_honor_pledge_signature.value ||
        (signature.startsWith(expected_honor_pledge_signature.value) &&
          d_globals.current_user.username.startsWith(signature))
      );
    });

    const expected_honor_pledge_signature = computed(() => {
      assert_not_null(d_globals.current_user);
      return d_globals.current_user.username.split("@")[0];
    });

    const created = handle_global_errors_async(async () => {
      d_now_timer_id.value = setInterval(() => {
        // istanbul ignore next
        d_now.value = moment();
      }, 30 * 1000);
      if (props.project.allow_late_days) {
        const late_days = await User.get_num_late_days(
          props.course.pk,
          d_globals.current_user!.pk,
        );
        late_days_remaining.value = late_days.late_days_remaining;
      }
    });

    onUnmounted(() => {
      if (d_now_timer_id.value !== null) {
        clearInterval(d_now_timer_id.value);
      }
    });

    const format_time_until_deadline = (params: {
      deadline: moment.Moment;
      now: moment.Moment;
    }): string => {
      const { deadline, now } = params;
      let month_later = now.clone();
      month_later = month_later.add(1, "months");
      if (month_later.isBefore(deadline)) {
        return "(> 1 month)";
      }
      const diff = moment.duration(deadline.diff(now));
      const days = diff.days();
      const hours = diff.hours();
      console.log(`now: ${now.format("LLL")}`);
      console.log(`deadline: ${deadline.format("LLL")}`);
      console.log(`hours: ${hours}`);
      const hours_str = `${hours} ${hours === 1 ? "hour" : "hours"}`;
      if (days >= 1) {
        return `(${days} ${days === 1 ? "day" : "days"} ${hours_str})`;
      }
      const minutes = diff.minutes();
      const minutes_str = `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
      if (hours >= 1) {
        return `(${hours_str} ${minutes_str})`;
      }
      if (diff.asMinutes() < 1) {
        return "(< 1 minute)";
      }
      return `(${minutes_str})`;
    };

    const process_files = (files: File[]) => {
      d_submit_progress.value = 0;
      submitted_files.value = files;
      submitted_filenames.value = files.map((file) => file.name);
      validate_files(files);
      d_show_confirm_submit_modal.value = true;
    };

    const validate_files = (files: File[]) => {
      unexpected_files.value = [];
      missing_files.value = [];
      patterns_with_too_few_matches.value = [];
      patterns_with_too_many_matches.value = [];
      check_for_unexpected_files(files);
      check_expected_file_counts(files);
    };

    const check_for_unexpected_files = (files: File[]) => {
      const filtered: File[] = [];
      for (const file of files) {
        if (!file_matches_any_patterns(file)) {
          unexpected_files.value.push(file.name);
        } else {
          filtered.push(file);
        }
      }
    };

    const file_matches_any_patterns = (file: File): boolean => {
      for (const expected_file of props.project.expected_student_files) {
        if (matches(file.name, expected_file.pattern)) {
          return true;
        }
      }
      return false;
    };

    const check_expected_file_counts = (files: File[]) => {
      const filenames = files.map((file) => file.name);
      for (const expected_file of props.project.expected_student_files) {
        const count = num_glob_matches(filenames, expected_file.pattern);
        if (expected_file_is_missing(expected_file, count)) {
          missing_files.value.push(expected_file.pattern);
        } else if (count < expected_file.min_num_matches) {
          patterns_with_too_few_matches.value.push({
            pattern: expected_file.pattern,
            num_expected: expected_file.min_num_matches,
            actual_num: count,
          });
        } else if (count > expected_file.max_num_matches) {
          patterns_with_too_many_matches.value.push({
            pattern: expected_file.pattern,
            num_expected: expected_file.max_num_matches,
            actual_num: count,
          });
        }
      }
    };

    const expected_file_is_missing = (
      expected_file: ExpectedStudentFile,
      num_matches: number,
    ) => {
      return (
        num_matches === 0 &&
        expected_file.min_num_matches === 1 &&
        expected_file.max_num_matches === 1
      );
    };

    const submit = handle_api_errors_async(make_error_handler_func(api_errors))(
      () => {
        (api_errors.value as APIErrorsExposed)?.clear();
        d_submit_progress.value = 0;
        return toggle(d_submitting, "value", async () => {
          await Submission.create(
            props.group.pk,
            submitted_files.value,
            (event: ProgressEvent) => {
              if (event.lengthComputable) {
                d_submit_progress.value =
                  100 * ((1.0 * event.loaded) / event.total);
              }
            },
          );
          (submit_file_upload.value as FileUploadExposed).clear_files();
          d_show_confirm_submit_modal.value = false;
          d_honor_pledge_signature.value = "";
          emit("submitted");
        });
      },
    );

    void created();

    return {
      d_globals,
      format_datetime,
      d_honor_pledge_signature,
      d_submitting,
      d_submit_progress,
      d_show_confirm_submit_modal,
      submitted_files,
      submitted_filenames,
      unexpected_files,
      missing_files,
      patterns_with_too_few_matches,
      patterns_with_too_many_matches,
      late_days_remaining,
      d_now,
      d_now_timer_id,
      time_until_soft_closing_time,
      time_until_extension,
      num_submissions_per_day,
      show_late_day_count,
      submission_might_use_late_day,
      file_mismatches_present,
      honor_pledged_signed,
      expected_honor_pledge_signature,
      format_time_until_deadline,
      process_files,
      validate_files,
      check_for_unexpected_files,
      file_matches_any_patterns,
      check_expected_file_counts,
      expected_file_is_missing,
      submit,
      api_errors,
      submit_file_upload,
    };
  },
});

function matches(name: string, pattern: string): boolean {
  return minimatch.match([name], pattern).length !== 0;
}

function num_glob_matches(names: string[], pattern: string): number {
  return minimatch.match(names, pattern).length;
}
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/loading.scss" as *;
@use "@/styles/modal.scss" as *;

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

#submit-component {
  padding: 0.875rem;
}

#deadline-container {
  margin-bottom: 0.875rem;

  #deadline-text {
    font-size: 1.375rem;
    margin-bottom: 0.375rem;
  }

  #deadline {
    color: $navy-blue;
  }

  #extension {
    color: $ocean-blue;
  }

  #extension-text {
    font-size: 1.1rem;
  }

  .date {
    font-weight: bold;
  }
}

#all-limits-container {
  margin: 0.875rem 0;
  font-size: 1.2rem;
}

.limit-container {
  margin: 0.25rem 0;
}

.allotment {
  color: color.adjust($green, $lightness: -5%);
  font-weight: bold;
}

.file-list-header {
  margin-top: 0.875rem;
  margin-bottom: 0.25rem;
  font-weight: bold;

  .fa-exclamation-triangle {
    color: $orange;
  }
}

.file-list {
  margin-left: 0.875rem;

  .list-item {
    margin: 0.25rem 0.875rem;
  }

  .filename {
    color: $ocean-blue;
  }

  .num-files {
    color: $cherry;
    font-weight: bold;
  }
}

.honor-pledge-text {
  margin: 1rem 0;
}

.honor-pledge-header {
  margin-bottom: 0.5rem;
  font-weight: bold;
}

.confirm-pledge {
  margin: 1rem 0;
}

.modal-header {
  font-size: 1.4rem;
}

.mismatch-summary {
  margin-top: 0.5rem;
}

#submit-progress {
  margin-top: 0.625rem;
}
</style>
