<template>
  <div id="create-expected-student-file-component">
    <expected-student-file-form
      ref="form"
      @submit="create_expected_student_file($event)"
      @on_form_validity_changed="pattern_is_valid = $event"
    >
      <template slot="form_footer">
        <APIErrors ref="api_errors"> </APIErrors>
        <button
          class="add-file-button"
          type="submit"
          :disabled="!pattern_is_valid"
        >
          Add File
        </button>
      </template>
    </expected-student-file-form>
  </div>
</template>

<script lang="ts">
import {
  ExpectedStudentFile,
  NewExpectedStudentFileData,
  Project,
} from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import ExpectedStudentFileForm from "@/components/project_admin/expected_student_files/expected_student_file_form.vue";
import {
  new_handle_api_errors_async,
  new_make_error_handler_func,
} from "@/error_handling";
import { PropType, ref, Ref, defineComponent } from "vue";

export default defineComponent({
  name: "CreateExpectedStudentFile",
  components: {
    APIErrors,
    ExpectedStudentFileForm,
  },
  props: {
    project: {
      type: Object as PropType<Project>,
      required: true,
    },
  },
  setup(props) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const form = ref(null) as Ref<InstanceType<
      typeof ExpectedStudentFileForm
    > | null>;

    const d_create_pending = ref(false);

    const pattern_is_valid = ref(false);

    const create_expected_student_file = new_handle_api_errors_async(
      new_make_error_handler_func(api_errors),
    )(async (new_expected_student_file_data: NewExpectedStudentFileData) => {
      try {
        d_create_pending.value = true;
        api_errors.value?.clear();
        await ExpectedStudentFile.create(
          props.project.pk,
          new_expected_student_file_data,
        );
        (<InstanceType<typeof ExpectedStudentFileForm>>form.value).reset();
      } finally {
        d_create_pending.value = false;
      }
    });

    return {
      d_create_pending,
      pattern_is_valid,
      create_expected_student_file,
      api_errors,
      form,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/button_styles.scss";

#create-expected-student-file-component {
  border-radius: 2px;
  box-sizing: border-box;
  margin-bottom: 12px;
  width: 100%;
}

.add-file-button {
  @extend .green-button;
}

.add-file-button {
  margin-top: 12px;
}
</style>
