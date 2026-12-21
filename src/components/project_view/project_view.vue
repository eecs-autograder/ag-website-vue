<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
  </div>
  <div v-else id="project-view">
    <nav class="navbar default-navbar">
      <div
        class="nav-link"
        ref="submit_tab"
        :class="{ active: d_current_tab === 'submit' }"
        role="link"
        tabindex="0"
        @click="set_current_tab('submit')"
        @keydown.enter="set_current_tab('submit')"
        v-if="can_submit"
      >
        Submit
      </div>
      <div
        class="nav-link"
        ref="my_submissions_tab"
        :class="{
          active: d_current_tab === 'my_submissions',
          disabled: group === null,
        }"
        role="link"
        tabindex="0"
        @click="set_current_tab('my_submissions')"
        @keydown.enter="set_current_tab('my_submissions')"
        v-if="can_submit"
      >
        My Submissions
      </div>
      <div
        class="nav-link"
        ref="student_lookup_tab"
        :class="{ active: d_current_tab === 'student_lookup' }"
        role="link"
        tabindex="0"
        @click="set_current_tab('student_lookup')"
        @keydown.enter="set_current_tab('student_lookup')"
        v-if="d_globals.user_roles.is_staff"
      >
        Student Lookup
      </div>
      <div
        class="nav-link"
        ref="handgrading_tab"
        :class="{ active: d_current_tab === 'handgrading' }"
        role="link"
        tabindex="0"
        @click.self="set_current_tab('handgrading')"
        @keydown.enter.self="set_current_tab('handgrading')"
        v-if="handgrading_rubric !== null"
      >
        Handgrading
        <template v-if="d_globals.user_roles.is_admin">
          <router-link
            :to="`/web/project_admin/${project.pk}?current_tab=handgrading`"
          >
            <i
              id="edit-handgrading-link"
              class="fas fa-cog cog"
              role="img"
              aria-label="To handgrading admin page"
            ></i>
          </router-link>
        </template>
      </div>
      <div
        class="nav-link"
        ref="handgrading_result_tab"
        :class="{ active: d_current_tab === 'handgrading_result' }"
        role="link"
        tabindex="0"
        @click.self="set_current_tab('handgrading_result')"
        @keydown.enter="set_current_tab('handgrading_result')"
        v-if="handgrading_result !== null"
      >
        Handgrading Score
      </div>
    </nav>

    <main>
      <div
        v-if="can_submit && d_loaded_tabs.has('submit')"
        v-show="d_current_tab === 'submit'"
      >
        <group-registration
          v-if="group === null"
          ref="group_registration"
          :project="project"
          :course="course"
        >
        </group-registration>
        <submit
          v-else
          @submitted="on_submit"
          :course="course"
          :project="project"
          :group="group"
        ></submit>
      </div>

      <submission-list
        v-if="can_submit && d_loaded_tabs.has('my_submissions')"
        v-show="d_current_tab === 'my_submissions'"
        :course="course"
        :project="project"
        :group="group"
      ></submission-list>

      <student-lookup
        v-show="d_current_tab === 'student_lookup'"
        v-if="d_loaded_tabs.has('student_lookup')"
        :course="course"
        :project="project"
      ></student-lookup>

      <handgrading-container
        v-show="d_current_tab === 'handgrading'"
        v-if="handgrading_rubric !== null && d_loaded_tabs.has('handgrading')"
        :course="course"
        :project="project"
        :handgrading_rubric="handgrading_rubric"
      ></handgrading-container>

      <handgrading
        v-show="d_current_tab === 'handgrading_result'"
        v-if="
          handgrading_result !== null && d_loaded_tabs.has('handgrading_result')
        "
        :handgrading_result="handgrading_result"
        :readonly_handgrading_results="true"
      ></handgrading>
    </main>
  </div>
</template>

<script lang="ts">
import { Component, Inject, Vue, Watch } from "vue-property-decorator";

import {
  Course,
  Group,
  GroupObserver,
  HandgradingResult,
  HandgradingRubric,
  HttpError,
  Project,
} from "ag-client-typescript";

import { GlobalData } from "@/app.vue";
import GroupRegistration from "@/components/project_view/group_registration/group_registration.vue";
import Handgrading from "@/components/project_view/handgrading/handgrading.vue";
import HandgradingContainer from "@/components/project_view/handgrading/handgrading_container.vue";
import StudentLookup from "@/components/project_view/student_lookup.vue";
import Submit from "@/components/project_view/submit.vue";
import SubmissionList from "@/components/submission_list/submission_list.vue";
import { use_title } from "@/composables/use_title";
import { handle_global_errors_async } from "@/error_handling";
import {
  assert_not_null,
  format_course_name,
  format_datetime,
  get_query_param,
} from "@/utils";

const TAB_LABELS: { [tab: string]: string } = {
  submit: "Submit",
  my_submissions: "My Submissions",
  student_lookup: "Student Lookup",
  handgrading: "Handgrading",
  handgrading_result: "Handgrading Score",
};

@Component({
  components: {
    GroupRegistration,
    Handgrading,
    HandgradingContainer,
    StudentLookup,
    SubmissionList,
    Submit,
  },
  setup() {
    return { d_title: use_title("Autograder.io") };
  },
})
export default class ProjectView extends Vue implements GroupObserver {
  @Inject({ from: "globals", default: new GlobalData() })
  globals!: GlobalData;
  d_globals = this.globals;

  d_current_tab: string = "submit";
  d_loading = true;

  d_load_my_submissions = false;

  project: Project | null = null;
  course: Course | null = null;
  group: Group | null = null;
  handgrading_rubric: HandgradingRubric | null = null;
  handgrading_result: HandgradingResult | null = null;

  // The identifiers for tabs that have been clicked on and therefore
  // have had there content loaded.
  d_loaded_tabs: Set<string> = new Set();

  readonly format_datetime = format_datetime;

  d_title!: string;

  get page_title() {
    if (this.project === null || this.course === null) {
      return "Autograder.io";
    }
    let project_title = `${this.project.name} – ${format_course_name(this.course)} | Autograder.io`;
    let tab_label = TAB_LABELS[this.d_current_tab];
    return tab_label === undefined
      ? project_title
      : `${tab_label} – ${project_title}`;
  }

  @Watch("page_title")
  on_page_title_change(new_value: string) {
    this.d_title = new_value;
  }

  @handle_global_errors_async
  async mounted() {
    this.project = await Project.get_by_pk(
      Number(this.$route.params.project_id),
    );
    this.course = await Course.get_by_pk(this.project.course);

    let groups_is_member_of =
      await this.d_globals.current_user!.groups_is_member_of();
    let result = groups_is_member_of.find(
      (group) => group.project === this.project!.pk,
    );
    if (result !== undefined) {
      this.group = result;
    }

    await this.d_globals.set_current_project(this.project, this.course);
    await Promise.all([
      this.load_handgrading(),
      this.load_handgrading_result(),
    ]);
    this.initialize_current_tab();

    Group.subscribe(this);
    this.d_loading = false;
  }

  beforeDestroy() {
    Group.unsubscribe(this);
  }

  private initialize_current_tab() {
    let requested_tab = get_query_param(this.$route.query, "current_tab");
    if (requested_tab !== null) {
      this.set_current_tab(requested_tab);
    } else {
      if (this.d_globals.user_roles.is_handgrader) {
        this.d_current_tab = "handgrading";
      }
      this.mark_tab_as_loaded(this.d_current_tab);
    }
  }

  private set_current_tab(tab_id: string) {
    if (
      (tab_id === "my_submissions" && this.group === null) ||
      (tab_id === "handgrading" && this.handgrading_rubric === null) ||
      (tab_id === "handgrading_result" && this.handgrading_result === null)
    ) {
      return;
    }

    this.d_current_tab = tab_id;
    this.$router
      .replace({
        query: { ...this.$route.query, current_tab: tab_id },
      })
      .catch((err) => {}); // Ignore "NavigationDuplicated"
    this.mark_tab_as_loaded(tab_id);
  }

  private mark_tab_as_loaded(tab_id: string) {
    if (!this.d_loaded_tabs.has(tab_id)) {
      let new_loaded_tabs = new Set(this.d_loaded_tabs);
      new_loaded_tabs.add(tab_id);
      this.d_loaded_tabs = new_loaded_tabs;
    }
  }

  private async load_handgrading() {
    assert_not_null(this.project);
    if (!this.project!.has_handgrading_rubric) {
      return;
    }

    if (
      this.d_globals.user_roles.is_staff ||
      this.d_globals.user_roles.is_handgrader
    ) {
      this.handgrading_rubric = await HandgradingRubric.get_from_project(
        this.project!.pk,
      );
    }
  }

  private async load_handgrading_result() {
    if (this.group === null) {
      return;
    }

    try {
      this.handgrading_result = await HandgradingResult.get_by_group_pk(
        this.group.pk,
      );
    } catch (e) {
      if (!(e instanceof HttpError) || (e.status !== 403 && e.status !== 404)) {
        // istanbul ignore next
        throw e;
      }
    }
  }

  // Whether to show the "submit" and "my submissions" tabs
  get can_submit() {
    return (
      !this.d_globals.user_roles.is_handgrader ||
      this.d_globals.user_roles.is_student ||
      this.d_globals.user_roles.is_staff
    );
  }

  @handle_global_errors_async
  async on_submit() {
    this.set_current_tab("my_submissions");
    return this.group!.refresh();
  }

  update_group_changed(_: Group): void {}

  update_group_created(new_group: Group): void {
    let has_current_user =
      new_group.member_names.find(
        (member) => member === this.d_globals.current_user!.username,
      ) !== undefined;
    if (
      this.project !== null &&
      new_group.project === this.project.pk &&
      has_current_user
    ) {
      this.group = new_group;
    }
  }

  update_group_merged(
    new_group: Group,
    group1_pk: number,
    group2_pk: number,
  ): void {}
}
</script>

<style scoped lang="scss">
@import "@/styles/colors.scss";
@import "@/styles/global.scss";
@import "@/styles/loading.scss";
@import "@/styles/navbar.scss";

@include navbar(
  $background-color: $navbar-background-color,
  $hover-color: $navbar-hover-color,
  $active-color: $navbar-active-color,
  $border-color: $navbar-hover-color
);

#edit-handgrading-link {
  margin-left: 0.375rem;
  color: $ocean-blue;
  font-size: 1.1em;
}

#edit-handgrading-link:hover {
  color: lighten($ocean-blue, 5%);
}
</style>
