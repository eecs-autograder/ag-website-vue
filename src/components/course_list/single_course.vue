<template>
  <div
    ref="single-course-component"
    class="single-course-component"
    aria-label="course"
  >
    <div class="entity">
      <router-link
        :to="`/web/course/${course.pk}`"
        class="info course-info"
        :class="{ 'round-bottom-corners': !is_admin }"
      >
        <div class="course-name name">{{ course.name }} </div>
        <div class="course-subtitle">{{ course.subtitle }}</div>
      </router-link>

      <div class="toolbox" v-if="is_admin">
        <div
          class="clone-course tool-icon"
          role="button"
          @click="show_clone_course_modal"
          @keydown.enter="show_clone_course_modal"
          @keydown.space.prevent="show_clone_course_modal"
          :title="'Clone ' + course.name"
          tabindex="0"
        >
          <i class="fas fa-copy" aria-hidden="true"> </i>
        </div>
        <router-link
          :to="`/web/course_admin/${course.pk}`"
          :title="'Edit ' + course.name"
        >
          <div class="edit-course-settings tool-icon">
            <i class="fas fa-cog" aria-hidden="true"></i>
          </div>
        </router-link>
      </div>
    </div>

    <modal
      v-if="d_show_clone_course_modal"
      @close="d_show_clone_course_modal = false"
      ref="clone_course_modal"
      aria_label="Clone course"
      :include_closing_x="!d_cloning"
      :click_outside_to_close="!d_cloning"
      size="large"
    >
      <div class="modal-header" role="heading" aria-level="1">
        Clone
        <span class="course-to-copy">"{{ format_course_name(course) }}"</span>
      </div>
      <ValidatedForm
        ref="clone_course_form"
        autocomplete="off"
        @submit="make_copy_of_course"
      >
        <div class="cloned-course-name form-field-wrapper">
          <label for="clone-course-name" class="label"> Name </label>
          <ValidatedInput
            ref="copy_of_course_name"
            v-model="new_course_name"
            input_style="width: 100%; max-width: 500px;"
            :validators="[is_not_empty]"
            input_id="clone-course-name"
            :num_rows="1"
            @input_validity_changed="clone_course_form_is_valid = $event"
          >
          </ValidatedInput>
        </div>

        <div class="form-field-wrapper">
          <label for="clone-course-semester" class="label"> Semester </label>
          <div class="dropdown">
            <select
              data-testid="semester"
              v-model="new_course_semester"
              id="clone-course-semester"
              class="select"
            >
              <option
                v-for="(semester, index) of semesters"
                :key="index"
                :value="semester"
                >{{ semester }}</option
              >
            </select>
          </div>
        </div>

        <div class="form-field-wrapper">
          <label for="clone-course-year" class="label"> Year </label>
          <ValidatedInput
            ref="copy_of_course_year"
            v-model="new_course_year"
            :num_rows="1"
            input_id="clone-course-year"
            input_style="width: 65px;"
            :validators="[is_not_empty, is_number, is_valid_course_year]"
            @input_validity_changed="clone_course_form_is_valid = $event"
          >
          </ValidatedInput>
        </div>

        <APIErrors ref="api_errors"></APIErrors>

        <div class="button-footer modal-button-footer">
          <button
            type="submit"
            class="create-clone-button"
            :disabled="!clone_course_form_is_valid || d_cloning"
          >
            Clone Course
          </button>
          <div
            class="loading-vertically-centered"
            role="status"
            v-if="d_cloning"
          >
            <i
              class="fa fa-spinner fa-pulse"
              role="img"
              aria-label="Loading"
            ></i>
          </div>
        </div>
      </ValidatedForm>
    </modal>
  </div>
</template>

<script lang="ts">
import { Course, Semester } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import Modal from "@/components/modal.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
} from "@/components/validated_input.vue";
import {
  handle_api_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { format_course_name } from "@/utils";
import {
  is_not_empty,
  is_number,
  make_min_value_validator,
} from "@/validators";
import { PropType, Ref, ref, nextTick, defineComponent } from "vue";

export default defineComponent({
  name: "SingleCourse",
  components: {
    APIErrors,
    Modal,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    course: {
      type: Object as PropType<Course>,
      required: true,
    },
    is_admin: {
      type: Boolean,
      default: false,
    },
  },
  setup(props) {
    const copy_of_course_name = ref(null) as Ref<ValidatedInputExposed | null>;

    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const new_course_name = ref("");

    const new_course_semester = ref(Semester.fall) as Ref<Semester>;

    const new_course_year = ref<number>(2000);

    const semesters = ref([
      Semester.fall,
      Semester.winter,
      Semester.spring,
      Semester.summer,
    ]);

    const clone_course_form_is_valid = ref(false);

    const d_cloning = ref(false);

    const d_show_clone_course_modal = ref(false);

    const is_valid_course_year = make_min_value_validator(2000);

    const created = () => {
      new_course_name.value = props.course.name;
      if (props.course.semester !== null) {
        new_course_semester.value = props.course.semester;
      }
      const current_year = new Date().getFullYear();
      new_course_year.value =
        props.course.year !== null ? props.course.year : current_year;
    };

    const show_clone_course_modal = () => {
      d_show_clone_course_modal.value = true;
      void nextTick(() => {
        (<ValidatedInputExposed>copy_of_course_name.value).focus();
      });
    };

    const make_copy_of_course = handle_api_errors_async(
      make_error_handler_func(api_errors),
    )(async () => {
      try {
        d_cloning.value = true;
        await props.course.copy(
          new_course_name.value,
          new_course_semester.value,
          new_course_year.value,
        );
        d_show_clone_course_modal.value = false;
      } finally {
        d_cloning.value = false;
      }
    });

    created();

    return {
      new_course_name,
      new_course_semester,
      new_course_year,
      semesters,
      clone_course_form_is_valid,
      d_cloning,
      d_show_clone_course_modal,
      is_not_empty,
      is_number,
      is_valid_course_year,
      format_course_name,
      show_clone_course_modal,
      make_copy_of_course,
      copy_of_course_name,
      api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/colors.scss" as *;
@use "@/styles/components/entity_with_toolbox.scss" as *;
@use "@/styles/button_styles.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/loading.scss" as *;
@use "@/styles/modal.scss" as *;

* {
  box-sizing: border-box;
}

.course-subtitle {
  color: color.adjust($stormy-gray-dark, $lightness: -15%);

  font-size: 1rem;
  padding-top: 0.25rem;
  min-height: 1.25rem;

  line-height: 1;
}

/**** Modal *******************************************************************/

.course-to-copy {
  color: $ocean-blue;
  margin-left: 0.125rem;
}

.cloned-course-name {
  margin-top: 0.5rem;
}

.create-clone-button {
  @extend .green-button;
}
</style>
