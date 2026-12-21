<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
  </div>
  <main v-else id="project-list-component">
    <div v-if="d_projects.length === 0" id="no-projects-message">
      No projects have been published yet.
    </div>

    <template v-else>
      <div
        class="project entity"
        v-for="project of d_projects"
        :key="project.pk"
      >
        <router-link
          class="project-name info name"
          :class="{ 'round-bottom-corners': !d_globals.user_roles.is_admin }"
          :to="`/web/project/${project.pk}`"
        >
          <div class="project-name-container">
            <span class="left-text">{{ project.name }}</span>
            <span
              class="right-text tool-icon"
              v-if="!d_globals.user_roles.is_student"
            >
              <i
                class="fa fa-eye"
                role="img"
                title="Project is published"
                v-if="project.visible_to_students"
              ></i>
              <i
                class="fa fa-eye-slash"
                role="img"
                title="Project is hidden"
                v-else
              ></i>
            </span>
          </div>
        </router-link>
        <div class="toolbox" v-if="d_globals.user_roles.is_admin">
          <router-link
            :to="`/web/project_admin/${project.pk}`"
            class="edit-project tool-icon"
            :title="'Edit ' + project.name"
            v-if="d_globals.user_roles.is_admin"
          >
            <i class="fas fa-cog cog" aria-hidden="true"></i>
          </router-link>
        </div>
      </div>
    </template>
  </main>
</template>

<script lang="ts">
import { Component, Inject, Vue } from "vue-property-decorator";

import { Course, Project } from "ag-client-typescript";

import { GlobalData } from "@/app.vue";
import { use_title } from "@/composables/use_title";
import { handle_global_errors_async } from "@/error_handling";
import { format_course_name } from "@/utils";

@Component({
  setup() {
    return { d_title: use_title("Autograder.io") };
  },
})
export default class CourseView extends Vue {
  @Inject({ from: "globals", default: new GlobalData() })
  globals!: GlobalData;
  d_globals = this.globals;

  d_title!: string;

  private d_course: Course | null = null;
  d_loading = true;
  private d_projects: Project[] = [];

  @handle_global_errors_async
  async created() {
    this.d_course = await Course.get_by_pk(
      Number(this.$route.params.course_id),
    );
    this.d_title = `${format_course_name(this.d_course)} | Autograder.io`;
    this.d_projects = await Project.get_all_from_course(this.d_course.pk);

    await this.d_globals.set_current_course(this.d_course);
    this.d_loading = false;
  }
}
</script>

<style scoped lang="scss">
@import "@/styles/colors.scss";
@import "@/styles/components/entity_with_toolbox.scss";
@import "@/styles/loading.scss";

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

#project-list-component {
  margin: 0 0.5rem;
  max-width: 350px;
}

#no-projects-message {
  padding: 1rem 0;
}

.entity {
  margin: 0.75rem 0;
}
</style>
