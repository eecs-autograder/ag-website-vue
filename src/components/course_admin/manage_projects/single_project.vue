<template>
  <div id="single-project-component">
    <div class="project-wrapper entity">
      <router-link
        :to="`/web/project/${project.pk}`"
        class="project-name name info"
      >
        <div class="project-name-container">
          <span class="left-text">{{ project.name }}</span>
          <span class="right-text tool-icon">
            <i
              class="fa fa-eye"
              role="img"
              title="Project is visible to students"
              v-if="project.visible_to_students"
            ></i>
            <i
              class="fa fa-eye-slash"
              role="img"
              title="Project is hidden from students"
              v-else
            ></i>
          </span>
        </div>
      </router-link>

      <div class="toolbox">
        <div
          class="copy-project tool-icon"
          tabindex="0"
          role="button"
          :title="'Clone ' + project.name"
          @click="start_clone_dialog"
          @keydown.enter="start_clone_dialog"
          @keydown.space.prevent="start_clone_dialog"
        >
          <i class="fas fa-copy" aria-hidden="true"></i>
        </div>

        <router-link
          :to="`/web/project_admin/${project.pk}`"
          class="edit-project tool-icon"
          title="Edit project"
        >
          <i class="fas fa-cog" aria-hidden="true"></i>
        </router-link>
      </div>
    </div>

    <modal
      v-if="d_show_clone_project_modal"
      @close="d_show_clone_project_modal = false"
      ref="clone_project_modal"
      size="large"
      aria_label="Clone project"
      :click_outside_to_close="!d_cloning"
      :include_closing_x="!d_cloning"
    >
      <div class="modal-header">
        Clone <span class="project-to-clone">"{{ project.name }}"</span>
      </div>
      <div>
        <div class="cloned-project-name form-field-wrapper">
          <label for="cloned-project-name" class="label"> Name </label>
          <validated-input
            ref="cloned_project_name_input"
            input_id="cloned-project-name"
            v-model="cloned_project_name"
            :aria_required="true"
            :validators="[is_not_empty]"
            :num_rows="1"
            input_style="width: 100%"
            @input_validity_changed="cloned_project_name_is_valid = $event"
          >
          </validated-input>
        </div>

        <div class="form-field-wrapper">
          <label for="add-to-course" class="label"> Add to course: </label>
          <select-object
            ref="cloning_destinations_dropdown"
            input_id="add-to-course"
            :items="cloning_destinations"
            v-model="course_to_clone_to"
            id_field="pk"
          >
            <template v-slot:option-text="{ item }">
              {{ item.name }} {{ item.semester }} {{ item.year }}
            </template>
          </select-object>
        </div>

        <APIErrors ref="api_errors"></APIErrors>

        <div class="button-footer modal-button-footer">
          <button
            @click="clone_project"
            class="clone-project-button"
            :disabled="!cloned_project_name_is_valid || d_cloning"
            >Clone Project</button
          >
          <div class="loading-vertically-centered" v-if="d_cloning">
            <i
              class="fa fa-spinner fa-pulse"
              role="img"
              aria-label="Loading"
            ></i>
          </div>
        </div>
      </div>
    </modal>
  </div>
</template>

<script lang="ts">
import { Course, Project } from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import Modal from "@/components/modal.vue";
import SelectObject from "@/components/select_object.vue";
import Tooltip from "@/components/tooltip.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
} from "@/components/validated_input.vue";
import {
  handle_api_errors_async,
  handle_global_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { format_course_name, toggle } from "@/utils";
import { is_not_empty } from "@/validators";
import { PropType, inject, Ref, ref, nextTick, defineComponent } from "vue";

export default defineComponent({
  name: "SingleProject",
  components: {
    APIErrors,
    Modal,
    SelectObject,
    Tooltip,
    ValidatedForm,
    ValidatedInput,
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
  },
  setup(props) {
    const cloned_project_name_input = ref(
      null,
    ) as Ref<ValidatedInputExposed | null>;

    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const cloning_destinations = ref([]) as Ref<Course[]>;

    const course_to_clone_to = ref(null) as Ref<Course | null>;

    const cloned_project_name = ref<string>("");

    const cloned_project_name_is_valid = ref(false);

    const d_show_clone_project_modal = ref(false);

    const d_cloning = ref(false);

    const course_index = ref<number>(0);

    const created = handle_global_errors_async(async () => {
      course_to_clone_to.value = props.course;
      cloning_destinations.value =
        await d_globals.current_user!.courses_is_admin_for();
      course_index.value = cloning_destinations.value.findIndex(
        (course) => course.pk === props.course.pk,
      );
    });

    const start_clone_dialog = async () => {
      cloned_project_name.value = "";
      course_to_clone_to.value = props.course;
      d_show_clone_project_modal.value = true;
      await nextTick();
      (<ValidatedInputExposed>cloned_project_name_input.value).focus();
    };

    const clone_project = handle_api_errors_async(
      make_error_handler_func(api_errors),
    )(() => {
      return toggle(d_cloning, "value", async () => {
        const new_project = await props.project.copy_to_course(
          course_to_clone_to.value!.pk,
          cloned_project_name.value,
        );
        (<ValidatedInputExposed>(
          cloned_project_name_input.value
        )).reset_warning_state();
        d_show_clone_project_modal.value = false;
      });
    });

    void created();

    return {
      d_globals,
      is_not_empty,
      format_course_name,
      cloning_destinations,
      course_to_clone_to,
      cloned_project_name,
      cloned_project_name_is_valid,
      d_show_clone_project_modal,
      d_cloning,
      course_index,
      start_clone_dialog,
      clone_project,
      cloned_project_name_input,
      api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/button_styles.scss" as *;
@use "@/styles/components/entity_with_toolbox.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/loading.scss" as *;
@use "@/styles/modal.scss" as *;

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

/* ---------------- MODAL ---------------- */

.project-to-clone {
  color: $ocean-blue;
}

.cloned-project-name {
  max-width: 500px;
  margin-top: 0.5rem;
}

.clone-project-button {
  @extend .save-button;
}
</style>
