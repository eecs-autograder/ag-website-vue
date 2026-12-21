<template>
  <div id="handgrading-container">
    <div class="sidebar-container">
      <div class="sidebar-menu" role="region" aria-label="Sidebar">
        <div
          class="sidebar-header"
          :class="{ 'sidebar-header-closed': d_group_sidebar_collapsed }"
        >
          <button
            class="unstyled-button sidebar-collapse-button"
            :aria-label="`${d_group_sidebar_collapsed ? 'Open' : 'Close'} handgrading sidebar`"
            :aria-expanded="!d_group_sidebar_collapsed"
            aria-controls="handgrading-sidebar-content"
            @click="d_group_sidebar_collapsed = !d_group_sidebar_collapsed"
          >
            <i class="fas fa-bars" aria-hidden="true"></i>
          </button>
          <template v-if="!d_group_sidebar_collapsed">
            <div class="sidebar-header-text">
              {{ project.max_group_size === 1 ? "Students" : "Groups" }}
            </div>
            <div class="progress dropdown" v-if="!d_loading_result_summaries">
              <div ref="progress_text" tabindex="0">
                {{ num_finished }}/{{ total_num_to_grade }} ({{
                  staff_filtered_groups.length
                }}
                total)
                <i class="fas fa-caret-down" aria-hidden="true"></i>
              </div>

              <div id="filter-menu" class="menu">
                <div class="checkbox-input-container">
                  <label>
                    <input
                      v-model="d_include_staff"
                      id="include-staff"
                      type="checkbox"
                      class="checkbox"
                    />
                    Include Staff
                  </label>
                </div>

                <div id="select-status">
                  <div class="header">Status</div>
                  <div class="radio-container">
                    <input
                      type="radio"
                      name="status"
                      id="all"
                      class="radio"
                      v-model="d_status_filter"
                      :value="null"
                    />
                    <label class="label" for="all">All</label>
                  </div>
                  <div class="radio-container">
                    <input
                      type="radio"
                      name="status"
                      id="graded"
                      class="radio"
                      v-model="d_status_filter"
                      :value="HandgradingStatus.graded"
                    />
                    <label class="label" for="graded">{{
                      HandgradingStatus.graded
                    }}</label>
                  </div>
                  <div class="radio-container">
                    <input
                      type="radio"
                      name="status"
                      id="in-progress"
                      class="radio"
                      v-model="d_status_filter"
                      :value="HandgradingStatus.in_progress"
                    />
                    <label class="label" for="in-progress">{{
                      HandgradingStatus.in_progress
                    }}</label>
                  </div>
                  <div class="radio-container">
                    <input
                      type="radio"
                      name="status"
                      id="ungraded"
                      class="radio"
                      v-model="d_status_filter"
                      :value="HandgradingStatus.ungraded"
                    />
                    <label class="label" for="ungraded">{{
                      HandgradingStatus.ungraded
                    }}</label>
                  </div>
                  <div class="radio-container">
                    <input
                      type="radio"
                      name="status"
                      id="no-handgradeable-submission"
                      class="radio"
                      v-model="d_status_filter"
                      :value="HandgradingStatus.no_handgradeable_submission"
                    />
                    <label class="label" for="no-handgradeable-submission">{{
                      HandgradingStatus.no_handgradeable_submission
                    }}</label>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>
        <div
          id="handgrading-sidebar-content"
          class="sidebar-content"
          v-show="!d_group_sidebar_collapsed"
        >
          <template v-for="(group_summary, index) of username_filtered_groups">
            <div class="divider" v-if="index !== 0"></div>
            <group-summary-panel
              :key="group_summary.pk"
              :group_summary="group_summary"
              tabindex="0"
              role="button"
              @click="select_for_grading(group_summary)"
              @keydown.enter="select_for_grading(group_summary)"
              @keydown.space.prevent="select_for_grading(group_summary)"
              class="sidebar-item"
              :class="{
                active:
                  d_currently_grading !== null &&
                  d_currently_grading.group === group_summary.pk,
                disabled: !group_summary.has_handgradeable_submission,
              }"
            >
            </group-summary-panel>
          </template>

          <span role="status">
            <i
              v-if="d_loading_result_summaries"
              class="loading fa fa-spinner fa-pulse"
              role="img"
              aria-label="Loading"
            ></i>
          </span>
        </div>
        <div class="sidebar-footer" v-if="!d_group_sidebar_collapsed">
          <input
            type="text"
            v-model="d_search_text"
            class="input"
            placeholder="Search by username"
          />
        </div>
      </div>

      <!-- Note: Do NOT put position: relative on this tag -->
      <div class="body" :class="{ 'body-closed': d_group_sidebar_collapsed }">
        <handgrading
          v-if="d_currently_grading !== null && !d_loading_result"
          :readonly_handgrading_results="false"
          :is_first="previous === null"
          :is_last="next === null"
          :handgrading_result="d_currently_grading"
          @prev_group="select_for_grading(previous)"
          @next_group="select_for_grading(next)"
        ></handgrading>
        <div
          v-else-if="d_loading_result"
          class="loading-large loading-horiz-centered"
        >
          <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import * as ag_cli from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import { new_handle_global_errors_async } from "@/error_handling";
import { SafeMap } from "@/safe_map";
import { assert_not_null, toggle } from "@/utils";
import GroupSummaryPanel from "./group_summary_panel.vue";
import Handgrading from "./handgrading.vue";
import {
  get_handgrading_status,
  HandgradingStatus,
} from "./handgrading_status";
import {
  PropType,
  Ref,
  ref,
  computed,
  onBeforeUnmount,
  defineComponent,
} from "vue";

export default defineComponent({
  name: "HandgradingContainer",
  components: {
    GroupSummaryPanel,
    Handgrading,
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
    handgrading_rubric: {
      type: ag_cli.HandgradingRubric as PropType<ag_cli.HandgradingRubric>,
      required: true,
    },
  },
  setup(props) {
    const d_currently_grading = ref(
      null,
    ) as Ref<ag_cli.HandgradingResult | null>;

    const d_result_summaries = ref([]) as Ref<
      ag_cli.GroupWithHandgradingResultSummary[]
    >;

    const d_loading_result_summaries = ref(true);

    const d_group_sidebar_collapsed = ref(false);

    const d_grading_sidebar_collapsed = ref(false);

    const d_filters_collapsed = ref(true);

    const d_search_text = ref("");

    const d_status_filter = ref(null) as Ref<HandgradingStatus | null>;

    const d_include_staff = ref(false);

    const d_staff = ref(new Set<string>()) as Ref<Set<string>>;

    const d_loading_result = ref(false);

    const staff_filtered_groups = computed(() => {
      if (d_include_staff.value) {
        return d_result_summaries.value;
      }
      return d_result_summaries.value.filter(
        (group) => !d_staff.value.has(group.member_names[0]),
      );
    });

    const status_filtered_groups = computed(() => {
      if (d_status_filter.value === null) {
        return staff_filtered_groups.value;
      }
      return staff_filtered_groups.value.filter(
        (group) => get_handgrading_status(group) === d_status_filter.value,
      );
    });

    const username_filtered_groups = computed(() => {
      let search = d_search_text.value.trim();
      if (search === "") {
        return status_filtered_groups.value;
      }
      return status_filtered_groups.value.filter((group) =>
        group.member_names.some((username) => username.includes(search)),
      );
    });

    const num_finished = computed((): number => {
      return staff_filtered_groups.value.filter(
        (group) => get_handgrading_status(group) === HandgradingStatus.graded,
      ).length;
    });

    const total_num_to_grade = computed(() => {
      return staff_filtered_groups.value.filter(
        (group) =>
          get_handgrading_status(group) !==
          HandgradingStatus.no_handgradeable_submission,
      ).length;
    });

    const previous = computed(() => {
      let index = index_of_currently_grading.value - 1;
      while (index >= 0) {
        if (staff_filtered_groups.value[index].has_handgradeable_submission) {
          return staff_filtered_groups.value[index];
        }
        index -= 1;
      }
      return null;
    });

    const next = computed(() => {
      let index = index_of_currently_grading.value + 1;
      while (index < staff_filtered_groups.value.length) {
        if (staff_filtered_groups.value[index].has_handgradeable_submission) {
          return staff_filtered_groups.value[index];
        }
        index += 1;
      }
      return null;
    });

    const index_of_currently_grading = computed(() => {
      assert_not_null(d_currently_grading.value);
      return staff_filtered_groups.value.findIndex(
        (group) => group.pk === d_currently_grading.value!.group,
      );
    });

    const created = new_handle_global_errors_async(async () => {
      let [staff, admins] = await Promise.all([
        props.course.get_staff(),
        props.course.get_admins(),
      ]);
      d_staff.value = new Set(
        [...staff, ...admins].map((user) => user.username),
      );
      await load_result_summaries();
      ag_cli.HandgradingResult.subscribe(observer);
    });

    onBeforeUnmount(() => {
      ag_cli.HandgradingResult.unsubscribe(observer);
    });

    const load_result_summaries = async () => {
      // Because the page urls aren't correct in the dev stack,
      // we'll just keep track of the current page number.
      let page_num = 1;
      let page_size = 500;
      let page: ag_cli.HandgradingResultPage;
      do {
        page = await ag_cli.HandgradingResult.get_all_summaries_from_project(
          props.project.pk,
          {
            page_size: page_size,
            page_num: page_num,
          },
        );
        d_result_summaries.value.push(...page.results);
        page_num += 1;
      } while (page.next !== null);
      d_loading_result_summaries.value = false;
    };

    const select_for_grading = new_handle_global_errors_async(
      async (group: ag_cli.GroupWithHandgradingResultSummary) => {
        if (group.has_handgradeable_submission) {
          await toggle(d_loading_result, "value", async () => {
            d_currently_grading.value =
              await ag_cli.HandgradingResult.get_or_create(group.pk);
          });
        }
      },
    );

    const update_summary = (handgrading_result: ag_cli.HandgradingResult) => {
      if (
        handgrading_result.handgrading_rubric.pk !== props.handgrading_rubric.pk
      ) {
        return;
      }
      let to_update = d_result_summaries.value.find(
        (summary) => summary.pk === handgrading_result.group,
      );
      assert_not_null(to_update);
      to_update.handgrading_result = {
        finished_grading: handgrading_result.finished_grading,
        total_points: handgrading_result.total_points,
        total_points_possible: handgrading_result.total_points_possible,
      };
    };

    const update_handgrading_result_deleted = (
      handgrading_result: ag_cli.HandgradingResult,
    ): void => {};

    const observer = {
      update_handgrading_result_created: (
        handgrading_result: ag_cli.HandgradingResult,
      ): void => {
        update_summary(handgrading_result);
      },
      update_handgrading_result_changed: (
        handgrading_result: ag_cli.HandgradingResult,
      ): void => {
        update_summary(handgrading_result);
      },
    };

    created();

    return {
      d_currently_grading,
      d_result_summaries,
      d_loading_result_summaries,
      d_group_sidebar_collapsed,
      d_grading_sidebar_collapsed,
      d_filters_collapsed,
      d_search_text,
      d_status_filter,
      d_include_staff,
      d_staff,
      HandgradingStatus,
      d_loading_result,
      staff_filtered_groups,
      status_filtered_groups,
      username_filtered_groups,
      num_finished,
      total_num_to_grade,
      previous,
      next,
      index_of_currently_grading,
      load_result_summaries,
      select_for_grading,
      update_summary,
      update_handgrading_result_deleted,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/button_styles.scss";
@import "@/styles/colors.scss";
@import "@/styles/collapsible_sidebar.scss";
@import "@/styles/forms.scss";
@import "@/styles/loading.scss";
@import "@/styles/static_dropdown.scss";

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.loading {
  padding: 0.625rem;
  width: 100%;
  text-align: center;
}

$sidebar-width: 275px;
$border-color: $gray-blue-1;
$sidebar-footer-height: 2.625rem;

$active-color: $light-blue;

@include collapsible_sidebar(
  $sidebar-width: $sidebar-width,
  $sidebar-header-height: 2.5rem,
  $border-color: $border-color,
  $background-color: white,
  $hover-color: lighten($active-color, 5%),
  $active-color: $active-color,
  $sidebar-footer-height: $sidebar-footer-height,
  $stretch: true
);

.sidebar-container {
  .sidebar-menu {
    .sidebar-header {
      // Create a new stacking context
      z-index: inherit;

      .progress {
        margin-left: auto;
        font-size: 0.875rem;
        color: $navy-blue;
      }
    }

    // This is specific to this component.
    .sidebar-footer {
      position: fixed;
      bottom: 0;

      height: $sidebar-footer-height;
      width: $sidebar-width;
      background-color: $white-gray;
      padding: 0.375rem;
    }
  }
}

#filter-menu {
  color: black;
}

#select-status {
  padding-left: 0.25rem;

  .header {
    font-size: 1rem;
    font-weight: bold;
  }
}

.divider {
  border-top: 1px solid $border-color;
}

.dropdown {
  @include static-dropdown($open-on-hover: true);
}
</style>
