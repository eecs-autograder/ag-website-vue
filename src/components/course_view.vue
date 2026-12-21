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
import { Course, Project } from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import { use_title } from "@/composables/use_title";
import { handle_global_errors_async } from "@/error_handling";
import { format_course_name } from "@/utils";
import { useRoute } from "vue-router/composables";
import { inject, Ref, ref, defineComponent } from "vue";

export default defineComponent({
  name: "CourseView",
  setup() {
    const route = useRoute();

    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_title = ref("Autograder.io");
    use_title(d_title);

    const d_course = ref(null) as Ref<Course | null>;

    const d_loading = ref(true);

    const d_projects = ref([]) as Ref<Project[]>;

    const created = handle_global_errors_async(async () => {
      d_course.value = await Course.get_by_pk(Number(route.params.course_id));
      d_title.value = `${format_course_name(d_course.value)} | Autograder.io`;
      d_projects.value = await Project.get_all_from_course(d_course.value.pk);
      await d_globals.set_current_course(d_course.value);
      d_loading.value = false;
    });

    created();

    return {
      d_globals,
      d_title,
      d_course,
      d_loading,
      d_projects,
    };
  },
});
</script>

<style lang="scss" scoped>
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
