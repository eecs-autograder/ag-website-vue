<template>
  <div>
    <course-form
      :course="course"
      @form_validity_changed="d_settings_form_is_valid = $event"
      @submit="save_course_settings"
      ref="course_form"
    >
      <div class="api-errors-container">
        <APIErrors ref="api_errors"></APIErrors>
      </div>

      <div class="button-footer">
        <button
          id="save-button"
          class="save-button"
          type="submit"
          :disabled="!d_settings_form_is_valid || d_saving"
          >Save</button
        >

        <div class="last-saved-timestamp" role="status">
          <template v-if="!d_saving">
            Last saved: {{ format_datetime_short(course.last_modified) }}
          </template>
          <i
            v-else
            class="loading fa fa-spinner fa-pulse"
            role="img"
            aria-label="Saving"
          ></i>
        </div>
      </div>
    </course-form>

    <div class="danger-zone-container" role="region" aria-label="delete course">
      <div class="danger-text">
        Delete Course: {{ course.name }} {{ course.semester }} {{ course.year }}
      </div>
      <button
        data-testid="show_delete_course_modal_button"
        class="delete-button"
        type="button"
        @click="d_show_delete_course_modal = true"
      >
        Delete
      </button>

      <modal
        v-if="d_show_delete_course_modal"
        @close="d_show_delete_course_modal = false"
        ref="delete_course_modal"
        size="large"
        :click_outside_to_close="!d_deleting"
        :show_closing_x="!d_deleting"
        aria_labelledby="delete-course-modal-title"
        aria_describedby="delete-course-modal-description"
        initial_focus="#delete-course-modal-title"
      >
        <h2 id="delete-course-modal-title" class="modal-header" tabindex="-1"
          >Confirm Delete</h2
        >
        <div class="modal-body">
          <div id="delete-course-modal-description">
            Are you sure you want to pseudo-delete the course
            <span class="item-to-delete"
              >{{ course.name }} {{ course.semester }} {{ course.year }}</span
            >? <br /><br />
            All associated projects will become inaccessible.<br />
            This action can be undone occasionally if you ask your system
            administrator nicely. :)
          </div>
          <APIErrors ref="delete_errors"></APIErrors>
          <div class="modal-button-footer">
            <button
              data-testid="delete_course_button"
              class="red-button"
              :disabled="d_deleting"
              @click="delete_course"
            >
              Delete
            </button>

            <button
              class="modal-cancel-button white-button"
              @click="d_show_delete_course_modal = false"
            >
              Cancel
            </button>
          </div>
        </div>
      </modal>
    </div>
  </div>
</template>

<script lang="ts">
import { Course, Semester } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import Modal from "@/components/modal.vue";
import Tooltip from "@/components/tooltip.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput from "@/components/validated_input.vue";
import {
  new_handle_api_errors_async,
  new_make_error_handler_func,
} from "@/error_handling";
import { deep_copy, format_datetime_short, safe_assign, toggle } from "@/utils";
import {
  is_integer,
  is_non_negative,
  is_not_empty,
  is_number,
  make_min_value_validator,
  string_to_num,
} from "@/validators";
import CourseForm, { CourseFormData } from "./course_form.vue";
import { useRouter } from "vue-router/composables";
import { PropType, Ref, ref, defineComponent } from "vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";

export default defineComponent({
  name: "CourseSettings",
  components: {
    APIErrors,
    CourseForm,
    Modal,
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
    const router = useRouter();

    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const delete_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_course = ref(
      new Course({
        pk: 0,
        name: "",
        semester: Semester.fall,
        year: 0,
        subtitle: "",
        num_late_days: 0,
        allowed_guest_domain: "",
        last_modified: "",
      }),
    ) as Ref<Course>;

    const d_saving = ref(false);

    const semesters = [
      Semester.fall,
      Semester.winter,
      Semester.spring,
      Semester.summer,
    ];

    const d_settings_form_is_valid = ref(true);

    const d_show_delete_course_modal = ref(false);

    const d_deleting = ref(false);

    const is_valid_course_year = make_min_value_validator(2000);

    const created = () => {
      d_course.value = deep_copy(props.course, Course);
    };

    const save_course_settings = new_handle_api_errors_async(
      new_make_error_handler_func(api_errors),
    )((form_data: CourseFormData) => {
      return toggle(d_saving, "value", () => {
        safe_assign(d_course.value, form_data);
        return d_course.value.save();
      });
    });

    const delete_course = new_handle_api_errors_async(
      new_make_error_handler_func(delete_errors),
    )(() => {
      return toggle(d_deleting, "value", async () => {
        await props.course.delete();
        return router.push({
          name: "course_list",
        });
      });
    });

    created();

    return {
      d_course,
      d_saving,
      semesters,
      d_settings_form_is_valid,
      d_show_delete_course_modal,
      d_deleting,
      Semester,
      is_non_negative,
      is_not_empty,
      is_integer,
      is_number,
      is_valid_course_year,
      string_to_num,
      format_datetime_short,
      save_course_settings,
      delete_course,
      api_errors,
      delete_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/button_styles.scss";
@import "@/styles/forms.scss";
@import "@/styles/loading.scss";
@import "@/styles/modal.scss";

.suffix-element {
  padding-left: 0.625rem;
}

.api-errors-container {
  max-width: 500px;
}
</style>
