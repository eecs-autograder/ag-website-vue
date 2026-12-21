<template>
  <div class="sidebar-container">
    <div
      id="my-submissions-sidebar-container"
      class="sidebar-menu"
      role="region"
      aria-label="Sidebar"
    >
      <template v-if="ultimateSubmissionAvailable && !d_collapsed">
        <div class="header">Final Graded Submission</div>
        <submission-panel
          :submission="d_ultimate_submission"
          :class="{
            active:
              d_selected_submission !== null &&
              d_selected_submission.pk === d_ultimate_submission.pk,
          }"
          role="button"
          tabindex="0"
          @click.native="d_selected_submission = d_ultimate_submission"
          @keydown.space.native.prevent="
            d_selected_submission = d_ultimate_submission
          "
          @keydown.enter.native="d_selected_submission = d_ultimate_submission"
        ></submission-panel>
      </template>

      <div
        class="sidebar-header"
        :class="{ 'sidebar-header-closed': d_collapsed }"
      >
        <span
          class="collapse-sidebar-button"
          role="button"
          tabindex="0"
          aria-label="Toggle sidebar"
          aria-controls="my-submissions-sidebar-container"
          :aria-expanded="!d_collapsed"
          @click="d_collapsed = !d_collapsed"
          @keydown.space.prevent="d_collapsed = !d_collapsed"
          @keydown.enter="d_collapsed = !d_collapsed"
        >
          <i class="fas fa-bars" aria-hidden="true"></i>
        </span>
        <span class="header-text" v-if="!d_collapsed"> All Submissions </span>
      </div>

      <div class="sidebar-content" v-if="!d_collapsed">
        <div class="list-loading-container" v-if="d_loading">
          <i
            class="loading-horiz-centered loading-medium fa fa-spinner fa-pulse"
            role="img"
            aria-label="Loading"
          ></i>
        </div>
        <template v-else>
          <div class="no-submissions" v-if="d_submissions.length === 0"
            >No submissions</div
          >
          <template v-for="(submission, index) of d_submissions">
            <div v-if="index !== 0" class="divider"></div>
            <submission-panel
              data-testid="all_submissions_submission_panel"
              :submission="
                d_ultimate_submission !== null &&
                d_ultimate_submission.pk === submission.pk
                  ? d_ultimate_submission
                  : submission
              "
              :key="submission.pk"
              :class="{
                active:
                  d_selected_submission !== null &&
                  d_selected_submission.pk === submission.pk,
              }"
              role="button"
              tabindex="0"
              @click.native="d_selected_submission = submission"
              @keydown.space.native.prevent="d_selected_submission = submission"
              @keydown.enter.native="d_selected_submission = submission"
            ></submission-panel>
          </template>
        </template>
      </div>
    </div>

    <div :class="['body', { 'body-closed': d_collapsed }]">
      <div v-if="unrated_hints.length !== 0" style="margin: 0.875rem">
        <h3>Hints</h3>
        <div style="margin-bottom: 0.25rem">
          We appreciate your feedback. Were these hints useful?
        </div>

        <div
          class="unlocked-hint-wrapper"
          v-for="hint of unrated_hints"
          :key="hint.pk"
        >
          <unlocked-hint :hint="hint"></unlocked-hint>
        </div>
      </div>

      <div v-if="d_selected_submission !== null">
        <submission-detail
          ref="submission_detail"
          :submission_with_results="d_selected_submission"
          :is_ultimate_submission="is_ultimate_submission"
          :course="course"
          :group="group"
        >
        </submission-detail>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {
  Course,
  FeedbackCategory,
  GradingStatus,
  Group,
  HttpClient,
  HttpError,
  Project,
  Submission,
  SubmissionData,
  SubmissionObserver,
  SubmissionResults,
  SubmissionWithResults,
} from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import SubmissionDetail from "@/components/project_view/submission_detail/submission_detail.vue";
import SubmissionPanel from "@/components/submission_list/submission_panel.vue";
import { new_handle_global_errors_async } from "@/error_handling";
import { BeforeDestroy, Created } from "@/lifecycle";
import { Poller } from "@/poller";
import { safe_assign, zip } from "@/utils";
import UnlockedHint from "../project_view/submission_detail/mutant_hints/unlocked_hint.vue";
import {
  HintRatingData,
  MutantHintObserver,
  MutantHintService,
  UnlockedHintData,
} from "../project_view/submission_detail/mutant_hints/mutant_hint_service";
import {
  PropType,
  inject,
  Ref,
  provide,
  ref,
  computed,
  onBeforeUnmount,
  watch,
  defineComponent,
} from "vue";

export class UnratedMutantHintData {
  unrated_hints: UnlockedHintData[] = [];
}

export default defineComponent({
  name: "SubmissionList",
  components: {
    SubmissionDetail,
    SubmissionPanel,
    UnlockedHint,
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
  setup(props) {
    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_loading = ref(true);

    const d_submissions = ref([]) as Ref<SubmissionWithResults[]>;

    const d_selected_submission = ref(
      null,
    ) as Ref<SubmissionWithResults | null>;

    const d_ultimate_submission = ref(
      null,
    ) as Ref<SubmissionWithResults | null>;

    const plain_submissions_poller = ref(null) as Ref<Poller | null>;

    const d_collapsed = ref(false);

    const d_all_unlocked_mutant_hints = ref([]) as Ref<UnlockedHintData[]>;

    const unrated_mutant_hint_data = ref(
      new UnratedMutantHintData(),
    ) as Ref<UnratedMutantHintData>;

    const ultimateSubmissionAvailable = computed(() => {
      return d_ultimate_submission.value !== null && !d_loading.value;
    });

    const is_ultimate_submission = computed((): boolean => {
      return (
        d_selected_submission.value !== null &&
        d_ultimate_submission.value !== null &&
        d_selected_submission.value.pk === d_ultimate_submission.value.pk
      );
    });

    const unrated_hints = computed(() => {
      return d_all_unlocked_mutant_hints.value.filter(
        (hint) => hint.hint_rating === null,
      );
    });

    const on_group_changed = (new_value: Group, old_value: Group) => {
      return initialize(new_value);
    };

    const created = () => {
      Submission.subscribe(observer);
      MutantHintService.subscribe(observer);
      return initialize(props.group);
    };

    onBeforeUnmount(() => {
      Submission.unsubscribe(observer);
      MutantHintService.unsubscribe(observer);
      if (plain_submissions_poller.value !== null) {
        plain_submissions_poller.value.stop();
      }
    });

    const initialize = new_handle_global_errors_async(async (group: Group) => {
      d_loading.value = true;

      // Reset these two values in case we're changing submissions.
      d_selected_submission.value = null;
      d_ultimate_submission.value = null;
      // We have to load d_submissions first, as get_ultimate_submission
      // needs its value when the current user is staff.
      d_submissions.value = await Submission.get_all_from_group_with_results(
        group.pk,
      );
      await get_ultimate_submission();
      if (d_submissions.value.length !== 0) {
        let submission_being_graded = d_submissions.value.find(
          (submission) =>
            submission.status === GradingStatus.received ||
            submission.status === GradingStatus.queued ||
            submission.status === GradingStatus.being_graded,
        );
        if (submission_being_graded !== undefined) {
          d_selected_submission.value = submission_being_graded;
        } else if (d_ultimate_submission.value !== null) {
          d_selected_submission.value = d_ultimate_submission.value;
        } else {
          d_selected_submission.value = d_submissions.value[0];
        }
      }
      if (plain_submissions_poller.value !== null) {
        plain_submissions_poller.value.stop();
      }
      plain_submissions_poller.value = new Poller(
        () => refresh_submissions(),
        30,
      );
      // tslint:disable-next-line no-floating-promises
      plain_submissions_poller.value.start_after_delay();
      d_loading.value = false;
      d_all_unlocked_mutant_hints.value =
        await MutantHintService.get_all_unlocked_hints(props.group.pk);
      d_all_unlocked_mutant_hints.value.sort((a, b) => a.pk - b.pk);
      unrated_mutant_hint_data.value.unrated_hints = unrated_hints.value;
    });

    const refresh_submissions = async () => {
      let submissions = await Submission.get_all_from_group(props.group.pk);
      if (submissions_differ(submissions)) {
        d_submissions.value = await Submission.get_all_from_group_with_results(
          props.group.pk,
        );
        if (d_selected_submission.value !== null) {
          d_selected_submission.value = d_submissions.value.find(
            (submission) => submission.pk === d_selected_submission.value!.pk,
          )!;
        }
      }
    };

    const submissions_differ = (new_submissions: Submission[]): boolean => {
      if (new_submissions.length !== d_submissions.value.length) {
        return true;
      }
      let last_modified_pairs = zip(
        d_submissions.value.map((s) => s.last_modified),
        new_submissions.map((s) => s.last_modified),
      );
      return Array.from(last_modified_pairs).some(
        (pair) => pair[0] !== pair[1],
      );
    };

    const get_ultimate_submission = async () => {
      try {
        let ultimate_submission =
          await Submission.get_final_graded_submission_from_group(
            props.group.pk,
          );
        // For staff, we want to use the feedback config deduced by the server
        // in Submission.get_all_from_group_with_results (could be max or
        // staff viewer).
        // For students, we want to request ultimate submission feedback and
        // use that.
        if (d_globals.user_roles.is_staff) {
          d_ultimate_submission.value = d_submissions.value.find(
            (submission) => submission.pk === ultimate_submission.pk,
          )!;
        } else {
          let results = await SubmissionResults.get_submission_result(
            ultimate_submission.pk,
            FeedbackCategory.ultimate_submission,
          );
          d_ultimate_submission.value = {
            results: results,
            ...ultimate_submission,
          };
        }
      } catch (e) {
        // 403 status: can't view ultimate submission
        // 404 status: no submissions
        if (
          !(e instanceof HttpError) ||
          (e.status !== 403 && e.status !== 404)
        ) {
          // istanbul ignore next
          throw e;
        }
      }
    };

    const observer = {
      update_submission_created: (submission: Submission): void => {
        if (submission.group !== props.group.pk) {
          return;
        }
        let submission_with_empty_results: SubmissionWithResults = {
          results: {
            pk: submission.pk,
            total_points: 0,
            total_points_possible: 0,
            ag_test_suite_results: [],
            mutation_test_suite_results: [],
          },
          ...JSON.parse(JSON.stringify(submission)),
        };
        d_submissions.value.unshift(submission_with_empty_results);
        // Future proofing: we only want to switch to the new submission
        // if it was made by the current user.
        if (submission.submitter === d_globals.current_user!.username) {
          d_selected_submission.value = submission_with_empty_results;
        }
      },
      update_submission_changed: (submission: Submission): void => {
        if (submission.group !== props.group.pk) {
          return;
        }
        let index = d_submissions.value.findIndex(
          (s) => s.pk === submission.pk,
        );
        if (index !== -1) {
          safe_assign(
            d_submissions.value[index],
            new SubmissionData(submission),
          );
        }
      },
      update_hint_unlocked: (hint: UnlockedHintData): void => {
        d_all_unlocked_mutant_hints.value.push(hint);
        unrated_mutant_hint_data.value.unrated_hints = unrated_hints.value;
      },
      update_hint_rated: (hint_pk: number, data: HintRatingData): void => {
        let index = d_all_unlocked_mutant_hints.value.findIndex(
          (item) => item.pk === hint_pk,
        );
        if (index !== -1) {
          // Since the top-level list of hints only shows unrated hints, we don't
          // need to explicitly remove it from the list.
          d_all_unlocked_mutant_hints.value[index].hint_rating =
            data.hint_rating;
          d_all_unlocked_mutant_hints.value[index].user_comment =
            data.user_comment;
          unrated_mutant_hint_data.value.unrated_hints = unrated_hints.value;
        }
      },
    };

    provide("unrated_mutant_hint_data", unrated_mutant_hint_data.value);

    created();

    watch(() => props.group, on_group_changed);

    return {
      d_globals,
      d_loading,
      d_submissions,
      d_selected_submission,
      d_ultimate_submission,
      plain_submissions_poller,
      d_collapsed,
      d_all_unlocked_mutant_hints,
      unrated_mutant_hint_data,
      ultimateSubmissionAvailable,
      is_ultimate_submission,
      unrated_hints,
      on_group_changed,
      initialize,
      refresh_submissions,
      submissions_differ,
      get_ultimate_submission,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/colors.scss";
@import "@/styles/collapsible_sidebar.scss";
@import "@/styles/loading.scss";

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.list-loading-container {
  margin-top: 1rem;
}

@mixin header($font-size, $padding-x, $padding-y: none) {
  font-weight: bold;
  font-size: $font-size;

  @if $padding-y == none {
    $padding-y: $padding-x;
  }

  padding: $padding-y $padding-x;
}

$active-color: lighten($light-blue, 3%);
$border-color: $pebble-medium;

@include collapsible-sidebar(
  $sidebar-width: 300px,
  $sidebar-header-height: 2.5rem,
  $border-color: $border-color,
  $background-color: white,
  $active-color: $active-color,
  $stretch: true
);

.sidebar-container {
  .sidebar-menu {
    z-index: 3;
    border-left: none;
    border-top: none;
    border-bottom: none;
  }

  .sidebar-header {
    @include header(1.125rem, 0.5rem);

    display: flex;
    align-items: center;

    .header-text {
      padding-left: 0.5rem;
    }

    .collapse-sidebar-button .fa-bars:hover {
      color: $stormy-gray-dark;
      cursor: pointer;
    }
  }

  .sidebar-header-closed {
    border-bottom: 1px solid $border-color;
  }
}

.header {
  @include header(1.125rem, 0.625rem);
}

.active {
  background-color: $active-color;
}

.no-submissions {
  padding: 0.375rem 0.5rem;
  color: darken($stormy-gray-dark, 15%);
}

.screen-too-small-msg {
  margin-top: 0.25rem;
  margin-left: 0.5rem;
  font-size: 1.125rem;
  .fa-exclamation-triangle {
    color: darken($light-yellow, 20%);
  }

  @media only screen and (min-width: 500px) {
    display: none;
  }
}

.unlocked-hint-wrapper {
  margin-bottom: 0.5rem;
}
</style>
