<template>
  <div id="manage-projects-component">
    <div>
      <label for="new-project-name"> Create a New Project </label>
    </div>

    <div class="new-project-validation-wrapper">
      <validated-form
        ref="new_project_form"
        autocomplete="off"
        spellcheck="false"
        @submit="add_project"
      >
        <validated-input
          ref="new_project_name_input"
          v-model="new_project_name"
          :validators="[is_not_empty]"
          :aria_required="true"
          :num_rows="1"
          input_id="new-project-name"
          input_style="width: 100%;
                                      max-width: 500px;
                                      border: 1px solid #ced4da;"
          @input_validity_changed="new_project_name_is_valid = $event"
        >
        </validated-input>

        <APIErrors ref="api_errors"></APIErrors>

        <div class="button-footer">
          <button
            type="submit"
            :disabled="!new_project_name_is_valid || d_adding_project"
            class="save-button add-project-button"
          >
            Add Project
          </button>
        </div>
      </validated-form>
    </div>

    <div v-if="d_loading" class="loading-centered loading-medium">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
    <div
      v-else-if="!d_loading && projects.length === 0"
      class="no-projects-message"
    >
      This course has no projects.
    </div>
    <single-project
      v-else
      v-for="(project, index) of projects"
      :key="project.pk"
      ref="single_project"
      class="project"
      :course="course"
      :project="project"
    >
    </single-project>
  </div>
</template>

<script lang="ts">
import { Course, Project, ProjectObserver } from "ag-client-typescript";
import moment from "moment-timezone";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import SingleProject from "@/components/course_admin/manage_projects/single_project.vue";
import Tooltip from "@/components/tooltip.vue";
import ValidatedForm, {
  ValidatedFormExposed,
} from "@/components/validated_form.vue";
import ValidatedInput from "@/components/validated_input.vue";
import {
  new_handle_api_errors_async,
  new_handle_global_errors_async,
  new_make_error_handler_func,
} from "@/error_handling";
import { BeforeDestroy, Created } from "@/lifecycle";
import { toggle } from "@/utils";
import { is_not_empty } from "@/validators";
import { PropType, Ref, ref, onBeforeUnmount, defineComponent } from "vue";

export default defineComponent({
  name: "ManageProjects",
  components: {
    APIErrors,
    SingleProject,
    Tooltip,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    course: {
      type: Object as PropType<Course>,
      required: true,
    },
  },
  setup(props) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const new_project_form = ref(null) as Ref<ValidatedFormExposed | null>;

    const d_loading = ref(true);

    const projects = ref([]) as Ref<Project[]>;

    const new_project_name = ref("");

    const new_project_name_is_valid = ref(false);

    const d_adding_project = ref(false);

    const created = new_handle_global_errors_async(async () => {
      projects.value = await Project.get_all_from_course(props.course.pk);
      Project.subscribe(observer);
      d_loading.value = false;
    });

    onBeforeUnmount(() => {
      Project.unsubscribe(observer);
    });

    const sort_projects = () => {
      projects.value.sort((first, second) =>
        first.name.localeCompare(second.name),
      );
    };

    const add_project = new_handle_api_errors_async(
      new_make_error_handler_func(api_errors),
    )(() => {
      return toggle(d_adding_project, "value", async () => {
        d_adding_project.value = true;
        new_project_name.value.trim();
        let new_project: Project = await Project.create(props.course.pk, {
          name: new_project_name.value,
          timezone: moment.tz.guess(),
        });
        new_project_name.value = "";
        (<ValidatedFormExposed>new_project_form.value).reset_warning_state();
      });
    });

    const observer = {
      update_project_created: (new_project: Project) => {
        if (new_project.course === props.course.pk) {
          projects.value.push(new_project);
          sort_projects();
        }
      },
      update_project_changed: (project: Project): void => {},
    };

    created();

    return {
      is_not_empty,
      d_loading,
      projects,
      new_project_name,
      new_project_name_is_valid,
      d_adding_project,
      sort_projects,
      add_project,
      api_errors,
      new_project_form,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/button_styles.scss";
@import "@/styles/forms.scss";
@import "@/styles/loading.scss";

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.no-projects-message {
  padding: 0.5rem 0;
  color: darken($stormy-gray-dark, 10%);
}

#manage-projects-component {
  max-width: 350px;
  padding: 1rem;
}

#new-project-label {
  font-size: 1.25rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
}

.project {
  margin-bottom: 0.75rem;
}
</style>
