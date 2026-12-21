<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" aria-label="Loading" role="img"></i>
    </div>
  </div>
  <div v-else id="project-admin">
    <nav class="navbar default-navbar">
      <div
        class="nav-link"
        role="link"
        tabindex="0"
        :class="{ active: d_current_tab === 'settings' }"
        @click="set_current_tab('settings')"
        @keydown.enter="set_current_tab('settings')"
      >
        Settings
      </div>
      <div
        class="nav-link"
        role="link"
        tabindex="0"
        :class="{ active: d_current_tab === 'instructor_files' }"
        @click="set_current_tab('instructor_files')"
        @keydown.enter="set_current_tab('instructor_files')"
      >
        Instructor Files
      </div>
      <div
        class="nav-link"
        role="link"
        tabindex="0"
        :class="{ active: d_current_tab === 'expected_student_files' }"
        @click="set_current_tab('expected_student_files')"
        @keydown.enter="set_current_tab('expected_student_files')"
      >
        Student Files
      </div>
      <div
        class="nav-link"
        role="link"
        tabindex="0"
        :class="{ active: d_current_tab === 'test_cases' }"
        @click="set_current_tab('test_cases')"
        @keydown.enter="set_current_tab('test_cases')"
      >
        Test Cases
      </div>
      <div
        class="nav-link"
        role="link"
        tabindex="0"
        :class="{ active: d_current_tab === 'mutation_testing' }"
        @click="set_current_tab('mutation_testing')"
        @keydown.enter="set_current_tab('mutation_testing')"
      >
        Mutation Testing
      </div>
      <div
        class="nav-link"
        role="link"
        tabindex="0"
        :class="{ active: d_current_tab === 'edit_groups' }"
        @click="set_current_tab('edit_groups')"
        @keydown.enter="set_current_tab('edit_groups')"
      >
        Groups & Extensions
      </div>
      <div
        class="nav-link"
        role="link"
        tabindex="0"
        :class="{ active: d_current_tab === 'download_grades' }"
        @click="set_current_tab('download_grades')"
        @keydown.enter="set_current_tab('download_grades')"
      >
        Grades & Files
      </div>
      <div
        class="nav-link"
        role="link"
        tabindex="0"
        :class="{ active: d_current_tab === 'rerun_tests' }"
        @click="set_current_tab('rerun_tests')"
        @keydown.enter="set_current_tab('rerun_tests')"
      >
        Rerun
      </div>
      <div
        class="nav-link"
        role="link"
        tabindex="0"
        :class="{ active: d_current_tab === 'handgrading' }"
        @click.self="set_current_tab('handgrading')"
        @keydown.enter.self="set_current_tab('handgrading')"
      >
        Handgrading
        <router-link
          v-if="d_project !== null"
          :to="`/web/project/${d_project.pk}?current_tab=handgrading`"
        >
          <i
            id="project-handgrading-link"
            class="fas fa-clipboard-check"
            role="img"
            aria-label="To handgrading grade submissions page"
          ></i>
        </router-link>
      </div>
      <div
        class="nav-link"
        role="link"
        tabindex="0"
        :class="{ active: d_current_tab === 'stats' }"
        @click="set_current_tab('stats')"
        @keydown.enter="set_current_tab('stats')"
      >
        Stats (Beta)
      </div>
    </nav>

    <main class="body">
      <project-settings
        v-show="d_current_tab === 'settings'"
        v-if="d_loaded_tabs.has('settings')"
        :project="d_project"
      >
      </project-settings>
      <instructor-files
        v-show="d_current_tab === 'instructor_files'"
        v-if="d_loaded_tabs.has('instructor_files')"
        :project="d_project"
      ></instructor-files>
      <expected-student-files
        v-show="d_current_tab === 'expected_student_files'"
        v-if="d_loaded_tabs.has('expected_student_files')"
        :project="d_project"
      ></expected-student-files>
      <ag-test-suites
        v-show="d_current_tab === 'test_cases'"
        v-if="d_loaded_tabs.has('test_cases')"
        :project="d_project"
      ></ag-test-suites>
      <mutation-suites
        v-show="d_current_tab === 'mutation_testing'"
        v-if="d_loaded_tabs.has('mutation_testing')"
        :project="d_project"
      ></mutation-suites>
      <edit-groups
        v-show="d_current_tab === 'edit_groups'"
        v-if="d_loaded_tabs.has('edit_groups')"
        :course="d_globals.current_course"
        :project="d_project"
      ></edit-groups>
      <download-grades
        v-show="d_current_tab === 'download_grades'"
        v-if="d_loaded_tabs.has('download_grades')"
        :project="d_project"
      >
      </download-grades>
      <rerun-submissions
        v-show="d_current_tab === 'rerun_tests'"
        v-if="d_loaded_tabs.has('rerun_tests')"
        :project="d_project"
      ></rerun-submissions>
      <handgrading-settings
        v-show="d_current_tab === 'handgrading'"
        v-if="d_loaded_tabs.has('handgrading')"
        :project="d_project"
      ></handgrading-settings>
      <project-stats
        v-show="d_current_tab === 'stats'"
        v-if="d_loaded_tabs.has('stats')"
        :course="d_globals.current_course"
        :project="d_project"
      />
    </main>
  </div>
</template>

<script lang="ts">
import {
  ExpectedStudentFile,
  ExpectedStudentFileObserver,
  InstructorFile,
  InstructorFileObserver,
  Project,
  ProjectObserver,
} from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import { ArraySet } from "@/array_set";
import AGTestSuites from "@/components/project_admin/ag_tests/ag_test_suites.vue";
import DownloadGrades from "@/components/project_admin/download_grades.vue";
import EditGroups from "@/components/project_admin/edit_groups/edit_groups.vue";
import ExpectedStudentFiles from "@/components/project_admin/expected_student_files/expected_student_files.vue";
import HandgradingSettings from "@/components/project_admin/handgrading_settings/handgrading_settings.vue";
import InstructorFiles from "@/components/project_admin/instructor_files/instructor_files.vue";
import MutationSuites from "@/components/project_admin/mutation_suites/mutation_suites.vue";
import ProjectSettings from "@/components/project_admin/project_settings.vue";
import ProjectStats from "@/components/project_admin/project_stats/project_stats.vue";
import RerunSubmissions from "@/components/project_admin/rerun_submissions/rerun_submissions.vue";
import { use_title } from "@/composables/use_title";
import { new_handle_global_errors_async } from "@/error_handling";
import { BeforeDestroy, Created, Destroyed, Mounted } from "@/lifecycle";
import {
  assert_not_null,
  deep_copy,
  format_course_name,
  get_query_param,
  safe_assign,
} from "@/utils";
import { useRoute } from "vue-router/composables";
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
import { use_current_tab } from "@/composables/use_current_tab";

const TAB_LABELS: {
  [tab: string]: string;
} = {
  settings: "Settings",
  instructor_files: "Instructor Files",
  expected_student_files: "Student Files",
  test_cases: "Test Cases",
  mutation_testing: "Mutation Testing",
  edit_groups: "Groups & Extensions",
  download_grades: "Grades & Files",
  rerun_tests: "Rerun",
  handgrading: "Handgrading",
  stats: "Stats (Beta)",
};

export default defineComponent({
  name: "ProjectAdmin",
  components: {
    "ag-test-suites": AGTestSuites,
    DownloadGrades,
    EditGroups,
    ExpectedStudentFiles,
    HandgradingSettings,
    InstructorFiles,
    MutationSuites,
    ProjectSettings,
    ProjectStats,
    RerunSubmissions,
  },
  setup() {
    const route = useRoute();

    const {
      d_current_tab,
      d_loaded_tabs,
      current_tab,
      loaded_tabs,
      initialize_current_tab,
      set_current_tab,
      mark_tab_as_loaded,
    } = use_current_tab();

    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_loading = ref(true);

    const d_project = ref(null) as Ref<Project | null>;

    const d_title = ref<string>(null);

    const page_title = computed(() => {
      let course = d_globals.current_course;
      if (d_project.value === null || course === null) {
        return "Autograder.io";
      }
      let project_title = `${d_project.value.name} Admin – ${format_course_name(course)} | Autograder.io`;
      let tab_label =
        current_tab.value === null ? undefined : TAB_LABELS[current_tab.value];
      return tab_label === undefined
        ? project_title
        : `${tab_label} – ${project_title}`;
    });

    const on_page_title_change = (new_value: string) => {
      d_title.value = new_value;
    };

    const created = new_handle_global_errors_async(async () => {
      d_project.value = await Project.get_by_pk(
        Number(route.params.project_id),
      );
      await d_globals.set_current_project(d_project.value);
      Project.subscribe(observer);
      InstructorFile.subscribe(observer);
      ExpectedStudentFile.subscribe(observer);
      d_loading.value = false;
    });

    onMounted(() => {
      return initialize_current_tab("settings");
    });

    onBeforeUnmount(() => {
      Project.unsubscribe(observer);
      InstructorFile.unsubscribe(observer);
      ExpectedStudentFile.unsubscribe(observer);
    });

    const observer = {
      update_project_created: (project: Project): void => {},
      update_project_changed: (project: Project): void => {
        if (project.pk === d_project.value!.pk) {
          d_project.value = deep_copy(project, Project);
        }
      },
      update_instructor_file_created: (instructor_file: InstructorFile) => {
        if (
          d_project.value === null ||
          instructor_file.project !== d_project.value.pk
        ) {
          return;
        }
        assert_not_null(d_project.value.instructor_files);
        d_project.value.instructor_files.push(instructor_file);
        d_project.value.instructor_files.sort(
          (first: InstructorFile, second: InstructorFile) =>
            first.name.localeCompare(second.name),
        );
      },
      update_instructor_file_deleted: (instructor_file: InstructorFile) => {
        if (
          d_project.value === null ||
          instructor_file.project !== d_project.value.pk
        ) {
          return;
        }
        assert_not_null(d_project.value.instructor_files);
        d_project.value.instructor_files.splice(
          d_project.value.instructor_files.findIndex(
            (file) => file.pk === instructor_file.pk,
          ),
          1,
        );
      },
      update_instructor_file_renamed: (instructor_file: InstructorFile) => {
        if (
          d_project.value === null ||
          instructor_file.project !== d_project.value.pk
        ) {
          return;
        }
        assert_not_null(d_project.value.instructor_files);
        let index = d_project.value.instructor_files.findIndex(
          (file) => file.pk === instructor_file.pk,
        );
        d_project.value.instructor_files[index] = instructor_file;
        d_project.value.instructor_files.sort(
          (first: InstructorFile, second: InstructorFile) =>
            first.name.localeCompare(second.name),
        );
      },
      update_expected_student_file_created: (
        expected_student_file: ExpectedStudentFile,
      ): void => {
        if (
          d_project.value === null ||
          expected_student_file.project !== d_project.value.pk
        ) {
          return;
        }
        d_project.value.expected_student_files.push(expected_student_file);
        d_project.value.expected_student_files.sort(
          (first: ExpectedStudentFile, second: ExpectedStudentFile) => {
            return first.pattern.localeCompare(second.pattern);
          },
        );
      },
      update_expected_student_file_changed: (
        expected_student_file: ExpectedStudentFile,
      ): void => {
        if (
          d_project.value === null ||
          expected_student_file.project !== d_project.value.pk
        ) {
          return;
        }
        let index = d_project.value.expected_student_files.findIndex(
          (file) => file.pk === expected_student_file.pk,
        );
        d_project.value.expected_student_files[index] = expected_student_file;
        d_project.value.expected_student_files.sort(
          (first: ExpectedStudentFile, second: ExpectedStudentFile) => {
            return first.pattern.localeCompare(second.pattern);
          },
        );
      },
      update_expected_student_file_deleted: (
        expected_student_file: ExpectedStudentFile,
      ): void => {
        if (
          d_project.value === null ||
          expected_student_file.project !== d_project.value.pk
        ) {
          return;
        }
        d_project.value.expected_student_files.splice(
          d_project.value.expected_student_files.findIndex(
            (item) => item.pk === expected_student_file.pk,
          ),
          1,
        );
      },
      update_instructor_file_content_changed: (
        instructor_file: InstructorFile,
        new_content: Blob,
      ): void => {},
    };

    created();

    watch(() => page_title.value, on_page_title_change);

    return {
      d_globals,
      d_current_tab,
      d_loaded_tabs,
      current_tab,
      loaded_tabs,
      initialize_current_tab,
      set_current_tab,
      mark_tab_as_loaded,
      d_loading,
      d_project,
      d_title,
      page_title,
      on_page_title_change,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/colors.scss";
@import "@/styles/global.scss";
@import "@/styles/loading.scss";
@import "@/styles/navbar.scss";

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

#project-admin {
  height: 100%;
  width: 100%;
}

@include navbar(
  $background-color: $navbar-background-color,
  $hover-color: $navbar-hover-color,
  $active-color: $navbar-active-color,
  $border-color: $navbar-hover-color
);

#project-handgrading-link {
  margin-left: 0.375rem;
  color: $ocean-blue;
}

.body {
  height: 100%;
}
</style>
