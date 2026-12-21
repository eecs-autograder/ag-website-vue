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
import { new_handle_global_errors_async } from "@/error_handling";
import {
  assert_not_null,
  format_course_name,
  format_datetime,
  get_query_param,
} from "@/utils";
import { useRoute, useRouter } from "vue-router/composables";
import {
  inject,
  Ref,
  ref,
  computed,
  onMounted,
  onBeforeUnmount,
  watch,
  defineComponent,
} from "vue";

const TAB_LABELS: {
  [tab: string]: string;
} = {
  submit: "Submit",
  my_submissions: "My Submissions",
  student_lookup: "Student Lookup",
  handgrading: "Handgrading",
  handgrading_result: "Handgrading Score",
};

export default defineComponent({
  name: "ProjectView",
  components: {
    GroupRegistration,
    Handgrading,
    HandgradingContainer,
    StudentLookup,
    SubmissionList,
    Submit,
  },
  setup() {
    const route = useRoute();

    const router = useRouter();

    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_current_tab = ref<string>("submit");

    const d_loading = ref(true);

    const d_load_my_submissions = ref(false);

    const project = ref(null) as Ref<Project | null>;

    const course = ref(null) as Ref<Course | null>;

    const group = ref(null) as Ref<Group | null>;

    const handgrading_rubric = ref(null) as Ref<HandgradingRubric | null>;

    const handgrading_result = ref(null) as Ref<HandgradingResult | null>;

    const d_loaded_tabs = ref(new Set()) as Ref<Set<string>>;

    const d_title = ref<string>(null);

    const page_title = computed(() => {
      if (project.value === null || course.value === null) {
        return "Autograder.io";
      }
      let project_title = `${project.value.name} – ${format_course_name(course.value)} | Autograder.io`;
      let tab_label = TAB_LABELS[d_current_tab.value];
      return tab_label === undefined
        ? project_title
        : `${tab_label} – ${project_title}`;
    });

    const can_submit = computed(() => {
      return (
        !d_globals.user_roles.is_handgrader ||
        d_globals.user_roles.is_student ||
        d_globals.user_roles.is_staff
      );
    });

    const on_page_title_change = (new_value: string) => {
      d_title.value = new_value;
    };

    onMounted(
      new_handle_global_errors_async(async () => {
        project.value = await Project.get_by_pk(
          Number(route.params.project_id),
        );
        course.value = await Course.get_by_pk(project.value.course);
        let groups_is_member_of =
          await d_globals.current_user!.groups_is_member_of();
        let result = groups_is_member_of.find(
          (group) => group.project === project.value!.pk,
        );
        if (result !== undefined) {
          group.value = result;
        }
        await d_globals.set_current_project(project.value, course.value);
        await Promise.all([load_handgrading(), load_handgrading_result()]);
        initialize_current_tab();
        Group.subscribe(observer);
        d_loading.value = false;
      }),
    );

    onBeforeUnmount(() => {
      Group.unsubscribe(observer);
    });

    const initialize_current_tab = () => {
      let requested_tab = get_query_param(route.query, "current_tab");
      if (requested_tab !== null) {
        set_current_tab(requested_tab);
      } else {
        if (d_globals.user_roles.is_handgrader) {
          d_current_tab.value = "handgrading";
        }
        mark_tab_as_loaded(d_current_tab.value);
      }
    };

    const set_current_tab = (tab_id: string) => {
      if (
        (tab_id === "my_submissions" && group.value === null) ||
        (tab_id === "handgrading" && handgrading_rubric.value === null) ||
        (tab_id === "handgrading_result" && handgrading_result.value === null)
      ) {
        return;
      }
      d_current_tab.value = tab_id;
      router
        .replace({
          query: {
            ...route.query,
            current_tab: tab_id,
          },
        })
        .catch((err) => {}); // Ignore "NavigationDuplicated"
      mark_tab_as_loaded(tab_id);
    };

    const mark_tab_as_loaded = (tab_id: string) => {
      if (!d_loaded_tabs.value.has(tab_id)) {
        let new_loaded_tabs = new Set(d_loaded_tabs.value);
        new_loaded_tabs.add(tab_id);
        d_loaded_tabs.value = new_loaded_tabs;
      }
    };

    const load_handgrading = async () => {
      assert_not_null(project.value);
      if (!project.value!.has_handgrading_rubric) {
        return;
      }
      if (d_globals.user_roles.is_staff || d_globals.user_roles.is_handgrader) {
        handgrading_rubric.value = await HandgradingRubric.get_from_project(
          project.value!.pk,
        );
      }
    };

    const load_handgrading_result = async () => {
      if (group.value === null) {
        return;
      }
      try {
        handgrading_result.value = await HandgradingResult.get_by_group_pk(
          group.value.pk,
        );
      } catch (e) {
        if (
          !(e instanceof HttpError) ||
          (e.status !== 403 && e.status !== 404)
        ) {
          // istanbul ignore next
          throw e;
        }
      }
    };

    const on_submit = new_handle_global_errors_async(async () => {
      set_current_tab("my_submissions");
      return group.value!.refresh();
    });

    const observer = {
      update_group_changed: (_: Group): void => {},
      update_group_created: (new_group: Group): void => {
        let has_current_user =
          new_group.member_names.find(
            (member) => member === d_globals.current_user!.username,
          ) !== undefined;
        if (
          project.value !== null &&
          new_group.project === project.value.pk &&
          has_current_user
        ) {
          group.value = new_group;
        }
      },
      update_group_merged: (
        new_group: Group,
        group1_pk: number,
        group2_pk: number,
      ): void => {},
    };

    watch(() => page_title.value, on_page_title_change);

    return {
      d_globals,
      d_current_tab,
      d_loading,
      d_load_my_submissions,
      project,
      course,
      group,
      handgrading_rubric,
      handgrading_result,
      d_loaded_tabs,
      format_datetime,
      d_title,
      page_title,
      can_submit,
      on_page_title_change,
      initialize_current_tab,
      set_current_tab,
      mark_tab_as_loaded,
      load_handgrading,
      load_handgrading_result,
      on_submit,
    };
  },
});
</script>

<style lang="scss" scoped>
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
