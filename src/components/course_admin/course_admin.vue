<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
  </div>
  <div v-else class="course-admin-component" ref="course_admin_component">
    <nav class="navbar default-navbar">
      <div
        class="nav-link"
        role="link"
        tabindex="0"
        ref="settings_tab"
        :class="{ active: current_tab === 'settings' }"
        @click="set_current_tab('settings')"
        @keydown.enter="set_current_tab('settings')"
      >
        Settings
      </div>

      <div
        class="nav-link dropdown-link"
        ref="roster_tab"
        :class="{ active: current_tab.endsWith('roster') }"
      >
        <div class="dropdown">
          <div class="roster-tab-header" tabindex="0">
            Roster {{ role_selected === "" ? "" : `(${role_selected})` }}
          </div>
          <div class="menu">
            <div
              class="menu-item"
              role="link"
              tabindex="0"
              v-for="role of roles"
              :key="role"
              @click="
                role_selected = role;
                set_current_tab(role + '_roster');
              "
              @keydown.enter="
                role_selected = role;
                set_current_tab(role + '_roster');
              "
            >
              {{ role }}
            </div>
          </div>
        </div>
      </div>

      <div
        class="nav-link"
        role="link"
        tabindex="0"
        ref="projects_tab"
        :class="{ active: current_tab === 'projects' }"
        @click="set_current_tab('projects')"
        @keydown.enter="set_current_tab('projects')"
      >
        Projects
      </div>

      <div
        class="nav-link"
        role="link"
        tabindex="0"
        ref="late_days_tab"
        v-if="d_course.num_late_days !== 0"
        :class="{ active: current_tab === 'late_days' }"
        @click="set_current_tab('late_days')"
        @keydown.enter="set_current_tab('late_days')"
      >
        Late Day Tokens
      </div>

      <div
        class="nav-link"
        role="link"
        tabindex="0"
        ref="sandbox_images"
        :class="{ active: current_tab === 'sandbox_images' }"
        @click="set_current_tab('sandbox_images')"
        @keydown.enter="set_current_tab('sandbox_images')"
      >
        Sandbox Images
      </div>
    </nav>

    <main class="body">
      <course-settings
        v-show="current_tab === 'settings'"
        v-if="loaded_tabs.has('settings')"
        :course="d_course"
        class="body-padding"
      />

      <admin-roster
        v-show="current_tab === RosterChoice.admin + '_roster'"
        v-if="loaded_tabs.has(RosterChoice.admin + '_roster')"
        :course="d_course"
        class="body-padding"
      />

      <staff-roster
        v-show="current_tab === RosterChoice.staff + '_roster'"
        v-if="loaded_tabs.has(RosterChoice.staff + '_roster')"
        :course="d_course"
        class="body-padding"
      />

      <student-roster
        v-show="current_tab === RosterChoice.student + '_roster'"
        v-if="loaded_tabs.has(RosterChoice.student + '_roster')"
        :course="d_course"
        class="body-padding"
      />

      <handgrader-roster
        v-show="current_tab === RosterChoice.handgrader + '_roster'"
        v-if="loaded_tabs.has(RosterChoice.handgrader + '_roster')"
        :course="d_course"
        class="body-padding"
      />

      <manage-projects
        v-show="current_tab === 'projects'"
        v-if="loaded_tabs.has('projects')"
        :course="d_course"
        class="body-padding"
      />

      <!-- Intentionally using v-if here because we don't have pub/sub for roster updates. -->
      <edit-late-days
        v-if="current_tab === 'late_days'"
        :course="d_course"
        class="body-padding"
      />

      <sandbox-images
        v-show="current_tab === 'sandbox_images'"
        v-if="loaded_tabs.has('sandbox_images')"
        :course="d_course"
      />
    </main>
  </div>
</template>

<script lang="ts">
import { Course, CourseObserver } from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import CourseSettings from "@/components/course_admin/course_settings.vue";
import EditLateDays from "@/components/course_admin/edit_late_days.vue";
import ManageProjects from "@/components/course_admin/manage_projects/manage_projects.vue";
import AdminRoster from "@/components/course_admin/roster/admin_roster.vue";
import HandgraderRoster from "@/components/course_admin/roster/handgrader_roster.vue";
import StaffRoster from "@/components/course_admin/roster/staff_roster.vue";
import StudentRoster from "@/components/course_admin/roster/student_roster.vue";
import Dropdown from "@/components/dropdown.vue";
import SandboxImages from "@/components/sandbox_images/sandbox_images.vue";
import { use_title } from "@/composables/use_title";
import { new_handle_global_errors_async } from "@/error_handling";
import { BeforeDestroy, Mounted } from "@/lifecycle";
import { format_course_name, get_query_param, safe_assign } from "@/utils";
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

export enum RosterChoice {
  admin = "Admin",
  staff = "Staff",
  student = "Student",
  handgrader = "Handgrader",
}

const TAB_LABELS: {
  [tab: string]: string;
} = {
  settings: "Settings",
  [RosterChoice.admin + "_roster"]: "Admin Roster",
  [RosterChoice.staff + "_roster"]: "Staff Roster",
  [RosterChoice.student + "_roster"]: "Student Roster",
  [RosterChoice.handgrader + "_roster"]: "Handgrader Roster",
  projects: "Projects",
  late_days: "Late Day Tokens",
  sandbox_images: "Sandbox Images",
};

export default defineComponent({
  name: "CourseAdmin",
  components: {
    AdminRoster,
    HandgraderRoster,
    StaffRoster,
    StudentRoster,
    ManageProjects,
    EditLateDays,
    SandboxImages,
    CourseSettings,
    Dropdown,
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

    const role_selected = ref("");

    const roles = [
      RosterChoice.admin,
      RosterChoice.staff,
      RosterChoice.student,
      RosterChoice.handgrader,
    ];

    const d_course = ref(null) as Ref<Course | null>;

    const d_title = ref<string>(null);

    const page_title = computed(() => {
      if (d_course.value === null) {
        return "Autograder.io";
      }
      let course_title = `${format_course_name(d_course.value)} Admin | Autograder.io`;
      let tab_label =
        current_tab.value === null ? undefined : TAB_LABELS[current_tab.value];
      return tab_label === undefined
        ? course_title
        : `${tab_label} – ${course_title}`;
    });

    const on_page_title_change = (new_value: string) => {
      d_title.value = new_value;
    };

    onMounted(
      new_handle_global_errors_async(async () => {
        d_course.value = await Course.get_by_pk(Number(route.params.course_id));
        await d_globals.set_current_course(d_course.value);
        let requested_tab = get_query_param(route.query, "current_tab");
        if (
          requested_tab === "late_days" &&
          d_course.value!.num_late_days === 0
        ) {
          set_current_tab("settings");
        } else {
          initialize_current_tab("settings");
        }
        let query_val = get_query_param(route.query, "current_tab");
        if (query_val === RosterChoice.admin + "_roster") {
          role_selected.value = RosterChoice.admin;
        } else if (query_val === RosterChoice.staff + "_roster") {
          role_selected.value = RosterChoice.staff;
        } else if (query_val === RosterChoice.student + "_roster") {
          role_selected.value = RosterChoice.student;
        } else if (query_val === RosterChoice.handgrader + "_roster") {
          role_selected.value = RosterChoice.handgrader;
        }
        d_loading.value = false;
        Course.subscribe(observer);
      }),
    );

    onBeforeUnmount(() => {
      Course.unsubscribe(observer);
    });

    const observer = {
      update_course_created: (course: Course): void => {},
      update_course_changed: (course: Course): void => {
        if (d_course.value !== null && course.pk === d_course.value.pk) {
          safe_assign(d_course.value, course);
        }
      },
    };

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
      role_selected,
      roles,
      d_course,
      RosterChoice,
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
@import "@/styles/static_dropdown.scss";

.course-admin-component {
  height: 100%;
}

@include navbar(
  $background-color: $navbar-background-color,
  $hover-color: $navbar-hover-color,
  $active-color: $navbar-active-color,
  $border-color: $navbar-hover-color
);

.dropdown {
  @include static-dropdown($open-on-hover: true);

  .menu-item {
    padding: 0.375rem;
  }
}

.roster-tab-header {
  padding: $default-nav-link-padding;
}

.nav-link.dropdown-link {
  padding: 0;
}

.roster-dropdown-row {
  font-size: 1rem;
}

.body {
  height: 100%;
}

.body-padding {
  padding: 1rem;
}
</style>
