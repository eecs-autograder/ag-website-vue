<template>
  <div class="project-stats">
    <div class="beta-msg">
      This page is still in an experimental phase. If you encounter a bug or
      have an idea for a new graph, please post a comment in
      <a
        href="https://github.com/eecs-autograder/autograder.io/issues/4"
        target="_blank"
      >
        this issue on GitHub.
      </a>
    </div>

    <div class="queue-size-wrapper">
      <span class="num-queued-submissions">
        <template v-if="d_num_queued_submissions === null">...</template>
        <template v-else>{{ d_num_queued_submissions }}</template>
      </span>
      submission(s) currently in the queue
      <button
        type="button"
        class="unstyled-button"
        aria-label="Refresh queue count"
        @click="load_num_queued_submissions"
      >
        <i class="fas fa-sync-alt" aria-hidden="true"></i>
      </button>
    </div>

    <div class="checkbox-input-container">
      <label class="checkbox-label">
        <input
          data-testid="include_staff_checkbox"
          type="checkbox"
          class="checkbox"
          v-model="d_include_staff"
        />
        Include staff
      </label>
    </div>

    <div class="stats-section">
      <collapsible
        class="stats-collapsible-header"
        :include_caret="true"
        :indentation_level="null"
        @click="initial_load_submission_results"
        :use_v_if="true"
        ref="histogram_collapsible"
      >
        <template v-slot:header_text>
          <div class="stats-header-text"> Summary </div>
        </template>
        <!-- Lazy slot evaluation.
             See https://github.com/vuejs/vue/issues/8578#issuecomment-488183335 -->
        <template #default>
          <div class="load-data-button-wrapper">
            <button
              type="button"
              class="blue-button"
              @click="reload_submission_results"
              :disabled="d_loading_submission_results"
            >
              Reload Data
            </button>
          </div>

          <progress-bar
            v-if="d_loading_submission_results"
            :progress="d_submission_results_progress"
          />
          <submission-score-histogram
            v-if="submission_results !== null"
            :ultimate_submission_entries="submission_results"
          />

          <score-table
            v-if="submission_results !== null"
            :submission_results="submission_results"
          />
        </template>
      </collapsible>
    </div>

    <div class="stats-section">
      <collapsible
        class="stats-collapsible-header"
        :include_caret="true"
        :indentation_level="null"
        @click="initial_load_all_submissions"
        :use_v_if="true"
        ref="submissions_over_time_collapsible"
      >
        <template v-slot:header_text>
          <div class="stats-header-text"> Submissions Over Time </div>
        </template>

        <template #default>
          <div class="load-data-button-wrapper">
            <button
              type="button"
              class="blue-button"
              @click="reload_all_submissions"
              :disabled="d_loading_all_submissions"
            >
              Reload Data
            </button>
          </div>
          <progress-bar
            v-if="d_loading_all_submissions"
            :progress="d_all_submissions_progress"
          />
          <submissions-over-time-graph
            v-if="all_submissions !== null"
            :submissions="all_submissions"
          />
        </template>
      </collapsible>
    </div>

    <div class="stats-section">
      <collapsible
        class="stats-collapsible-header"
        :include_caret="true"
        :indentation_level="null"
        @click="initial_load_submission_results"
        :use_v_if="true"
        ref="pass_fail_counts_collapsible"
      >
        <template v-slot:header_text>
          <div class="stats-header-text"> Pass/Fail Counts Per Test Case </div>
        </template>

        <template #default>
          <div class="load-data-button-wrapper">
            <button
              type="button"
              class="blue-button"
              @click="reload_submission_results"
              :disabled="d_loading_submission_results"
            >
              Reload Data
            </button>
          </div>
          <progress-bar
            v-if="d_loading_submission_results"
            :progress="d_submission_results_progress"
          />
          <pass-fail-counts
            ref="pass_fail_counts"
            v-if="submission_results !== null"
            :project="project"
            :ultimate_submission_entries="submission_results"
          />
        </template>
      </collapsible>
    </div>

    <div class="stats-section">
      <collapsible
        class="stats-collapsible-header"
        :include_caret="true"
        :indentation_level="null"
        @click="initial_load_final_score_vs_first_submission"
        :use_v_if="true"
        ref="final_score_vs_first_submission_collapsible"
      >
        <template v-slot:header_text>
          <div class="stats-header-text">
            Final Score vs. First Submission Time
          </div>
        </template>

        <template #default>
          <div class="load-data-button-wrapper">
            <button
              type="button"
              class="blue-button"
              @click="reload_final_score_vs_first_submission"
              :disabled="
                d_loading_submission_results || d_loading_all_submissions
              "
              data-testid="reload_final_score_vs_first_submission_button"
            >
              Reload Data
            </button>
          </div>
          <progress-bar
            v-if="d_loading_first_submissions_by_group"
            :progress="
              (d_submission_results_progress + d_all_submissions_progress) / 2
            "
          />

          <first-submission-time-vs-final-score
            ref="final_score_vs_first_submission"
            v-if="submission_results !== null && d_all_submissions !== null"
            :project="project"
            :ultimate_submission_entries="submission_results"
            :first_submissions_by_group="
              d_first_submissions_by_group as SafeMap<
                number,
                FirstSubmissionData
              >
            "
          />
        </template>
      </collapsible>
    </div>
  </div>
</template>

<script lang="ts">
import * as ag_cli from "ag-client-typescript";
import CollapsibleContent from "@/components/CollapsibleContent.vue";
import ProgressBar from "@/components/progress_bar.vue";
import { handle_global_errors_async } from "@/error_handling";
import { SafeMap } from "@/safe_map";
import { toggle } from "@/utils";
import FirstSubmissionTimeVsFinalScore from "./first_submission_time_vs_final_score.vue";
import PassFailCounts from "./pass_fail_counts.vue";
import ScoreTable from "./score_table.vue";
import SubmissionScoreHistogram from "./submission_score_histogram/submission_score_histogram.vue";
import SubmissionsOverTimeGraph from "./submissions_over_time_graph.vue";
import { PropType, Ref, ref, computed, defineComponent } from "vue";

export interface FirstSubmissionData {
  group: ag_cli.Group;
  first_submission: ag_cli.Submission;
}

export default defineComponent({
  name: "ProjectStats",
  components: {
    Collapsible: CollapsibleContent,
    PassFailCounts,
    ProgressBar,
    ScoreTable,
    SubmissionScoreHistogram,
    SubmissionsOverTimeGraph,
    FirstSubmissionTimeVsFinalScore,
  },
  props: {
    course: {
      type: ag_cli.Course as PropType<ag_cli.Course>,
      required: true,
    },
    project: {
      type: ag_cli.Project as PropType<ag_cli.Project>,
      required: true,
    },
  },
  setup(props) {
    const d_include_staff = ref(true);

    const d_staff_usernames = ref(new Set<string>());

    const d_num_queued_submissions = ref<number | null>(null);

    const d_loading_submission_results = ref(false);

    const d_submission_results_progress = ref(0);

    const d_submission_results = ref(null) as Ref<
      ag_cli.FullUltimateSubmissionResult[] | null
    >;

    const d_loading_all_submissions = ref(false);

    const d_all_submissions_progress = ref(0);

    const d_all_submissions = ref(null) as Ref<ag_cli.Submission[] | null>;

    const d_loading_first_submissions_by_group = ref(false);

    const d_first_submissions_by_group = ref(
      new SafeMap<number, FirstSubmissionData>(),
    );

    const submission_results = computed(() => {
      if (d_submission_results.value === null || d_include_staff.value) {
        return d_submission_results.value;
      }
      return d_submission_results.value.filter(
        (result) => !d_staff_usernames.value.has(result.username),
      );
    });

    const all_submissions = computed((): ag_cli.Submission[] | null => {
      if (d_all_submissions.value === null || d_include_staff.value) {
        return d_all_submissions.value;
      }
      const result = d_all_submissions.value.filter(
        (submission) => !d_staff_usernames.value.has(submission.submitter),
      );
      return result;
    });

    const created = handle_global_errors_async(async () => {
      const [staff, admins] = await Promise.all([
        props.course.get_staff(),
        props.course.get_admins(),
      ]);
      d_staff_usernames.value = new Set(
        [...staff, ...admins].map((user) => user.username),
      );
      await load_num_queued_submissions();
    });

    const load_num_queued_submissions = handle_global_errors_async(async () => {
      const response = await ag_cli.HttpClient.get_instance().get<number>(
        `/projects/${props.project.pk}/num_queued_submissions/`,
      );
      d_num_queued_submissions.value = response.data;
    });

    const initial_load_submission_results = async () => {
      if (
        d_submission_results.value === null &&
        !d_loading_submission_results.value
      ) {
        await reload_submission_results();
      }
    };

    const reload_submission_results = handle_global_errors_async(() => {
      return toggle(d_loading_submission_results, "value", async () => {
        d_submission_results.value = null;
        d_submission_results_progress.value = 0;
        let page_num = 1;
        const page_size = 200;
        const results = [];
        let page: ag_cli.FullUltimateSubmissionResultPage;
        do {
          page =
            await ag_cli.SubmissionResults.get_all_ultimate_submission_results(
              props.project.pk,
              {
                page_num: page_num,
                page_size: page_size,
                // Staff will be filtered out after we load the data
                include_staff: true,
                // The less-surprising behavior for this is to include students with extensions.
                // @ts-expect-error: missing from the ag-client types
                include_pending_extensions: true,
              },
            );
          results.push(...page.results);
          d_submission_results_progress.value =
            ((page_num * page_size) / page.count) * 100;
          page_num += 1;
        } while (page.next !== null);
        d_submission_results.value = results;
      });
    });

    const initial_load_all_submissions = async () => {
      if (
        d_all_submissions.value === null &&
        !d_loading_all_submissions.value
      ) {
        await reload_all_submissions();
      }
    };

    const reload_all_submissions = handle_global_errors_async(() => {
      return toggle(d_loading_all_submissions, "value", async () => {
        d_all_submissions.value = null;
        d_all_submissions_progress.value = 0;
        d_first_submissions_by_group.value = new SafeMap();
        const groups = await ag_cli.Group.get_all_from_project(
          props.project.pk,
        );
        let num_loaded_groups = 0;
        const all_submissions = [];
        for (const group of groups) {
          const submissions = await ag_cli.Submission.get_all_from_group(
            group.pk,
          );
          all_submissions.push(...submissions);
          if (submissions.length !== 0) {
            d_first_submissions_by_group.value.set(group.pk, {
              group: group,
              first_submission: submissions[0],
            });
          }
          num_loaded_groups += 1;
          d_all_submissions_progress.value =
            (num_loaded_groups / groups.length) * 100;
        }
        d_all_submissions.value = all_submissions;
      });
    });

    const initial_load_final_score_vs_first_submission = () => {
      return toggle(d_loading_first_submissions_by_group, "value", async () => {
        await initial_load_submission_results();
        await initial_load_all_submissions();
      });
    };

    const reload_final_score_vs_first_submission = () => {
      return toggle(d_loading_first_submissions_by_group, "value", async () => {
        await reload_submission_results();
        await reload_all_submissions();
      });
    };

    void created();

    return {
      d_include_staff,
      d_staff_usernames,
      d_num_queued_submissions,
      d_loading_submission_results,
      d_submission_results_progress,
      d_submission_results,
      d_loading_all_submissions,
      d_all_submissions_progress,
      d_all_submissions,
      d_loading_first_submissions_by_group,
      d_first_submissions_by_group,
      submission_results,
      all_submissions,
      load_num_queued_submissions,
      initial_load_submission_results,
      reload_submission_results,
      initial_load_all_submissions,
      reload_all_submissions,
      initial_load_final_score_vs_first_submission,
      reload_final_score_vs_first_submission,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/button_styles.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/section_header.scss" as *;

.project-stats {
  margin: 0.75rem 0 0.75rem 0.5rem;
}

.beta-msg {
  max-width: 500px;
  margin-bottom: 0.5rem;
}

.load-data-button-wrapper {
  margin-bottom: 0.75rem;
}

.stats-collapsible-header {
  margin: 1rem 0 0.55rem;
}

.stats-header-text {
  @include section-header($with-left-divider: false);
  font-size: 1.25rem;
}
</style>
