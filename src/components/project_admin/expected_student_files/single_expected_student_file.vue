<template>
  <div class="single-expected-student-file">
    <div :class="[editing ? 'editing-file' : 'file']">
      <div class="special">
        <div :class="['pattern', { 'editing-pattern': editing }]">
          {{ expected_student_file.pattern }}
          <span v-if="editing" class="editing-message">(Editing)</span>
        </div>

        <div v-show="!editing" class="icon-holder">
          <button
            class="delete-file"
            :title="'Delete ' + expected_student_file.pattern"
            @click="show_delete_modal"
          >
            <i class="fas fa-trash delete-file-icon" aria-hidden="true"></i>
          </button>
          <button
            class="edit-file"
            :title="'Edit ' + expected_student_file.pattern"
            @click="edit_expected_student_file"
            :aria-controls="`edit-single-file-form-${component_uuid}`"
            :aria-expanded="editing"
          >
            <i class="fas fa-edit edit-file-icon" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <span v-if="wildcard_is_present">
        <div class="matches-label">
          Minimum number of matches: {{ expected_student_file.min_num_matches }}
        </div>
        <div class="matches-label">
          Maximum number of matches: {{ expected_student_file.max_num_matches }}
        </div>
      </span>
    </div>

    <div
      v-show="editing"
      :id="`edit-single-file-form-${component_uuid}`"
      :class="editing ? 'form-editing' : 'form-not-editing'"
    >
      <expected-student-file-form
        ref="form"
        @submit="update_expected_student_file($event)"
        :expected_student_file="expected_student_file"
        @on_form_validity_changed="pattern_is_valid = $event"
      >
        <template slot="form_footer">
          <APIErrors ref="api_errors"> </APIErrors>

          <div class="button-footer">
            <button
              class="save-button"
              type="submit"
              :disabled="!pattern_is_valid"
            >
              Save
            </button>
            <button
              class="cancel-save-button"
              type="button"
              @click="cancel_update"
            >
              Cancel
            </button>
          </div>
        </template>
      </expected-student-file-form>
    </div>

    <modal
      v-if="d_show_delete_expected_student_file_modal"
      @close="d_show_delete_expected_student_file_modal = false"
      ref="delete_expected_student_file_modal"
      size="large"
      :include_closing_x="true"
      click_outside_to_close
      :aria_labelledby="`delete-expected-file-modal-title-${component_uuid}`"
      :aria_describedby="`delete-expected-file-modal-description-${component_uuid}`"
      :initial_focus="`#delete-expected-file-modal-title-${component_uuid}`"
    >
      <h2
        :id="`delete-expected-file-modal-title-${component_uuid}`"
        class="modal-header"
        tabindex="-1"
        >Confirm Delete</h2
      >
      <div :id="`delete-expected-file-modal-description-${component_uuid}`">
        Are you sure you want to delete
        <b class="file-to-delete">{{ expected_student_file.pattern }}</b>?
        <br /><br />
        This action cannot be undone. <br />
        Any test cases that rely on this file may have to be updated before they
        run correctly again.
      </div>
      <div class="button-footer-right modal-button-footer">
        <button
          class="modal-delete-button"
          type="button"
          :disabled="d_delete_pending"
          @click="delete_expected_student_file"
        >
          Delete
        </button>
        <button
          class="modal-cancel-button"
          type="button"
          ref="modal_cancel_button"
          @click="d_show_delete_expected_student_file_modal = false"
        >
          Cancel
        </button>
      </div>
    </modal>
  </div>
</template>

<script lang="ts">
import { ExpectedStudentFile } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import Modal from "@/components/modal.vue";
import ExpectedStudentFileForm, {
  ExpectedStudentFileFormData,
} from "@/components/project_admin/expected_student_files/expected_student_file_form.vue";
import {
  new_handle_api_errors_async,
  new_handle_global_errors_async,
  new_make_error_handler_func,
} from "@/error_handling";
import { generate_uid, safe_assign } from "@/utils";
import {
  PropType,
  Ref,
  ref,
  computed,
  nextTick,
  watch,
  defineComponent,
} from "vue";

export default defineComponent({
  name: "SingleExpectedStudentFile",
  components: {
    APIErrors,
    ExpectedStudentFileForm,
    Modal,
  },
  props: {
    expected_student_file: {
      type: Object as PropType<ExpectedStudentFile>,
      required: true,
    },
  },
  setup(props) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const form = ref(null) as Ref<InstanceType<
      typeof ExpectedStudentFileForm
    > | null>;

    const modal_cancel_button = ref(null) as Ref<HTMLElement | null>;

    const editing = ref(false);

    const d_delete_pending = ref(false);

    const d_expected_student_file = ref(
      new ExpectedStudentFile({
        pk: 0,
        project: 0,
        pattern: "",
        min_num_matches: 1,
        max_num_matches: 1,
        last_modified: "",
      }),
    ) as Ref<ExpectedStudentFile>;

    const d_saving = ref(false);

    const pattern_is_valid = ref(false);

    const d_show_delete_expected_student_file_modal = ref(false);

    const wildcard_is_present = computed(() => {
      return props.expected_student_file.pattern.match("[*?![\\]]") !== null;
    });

    const component_uuid = computed(() => {
      return generate_uid();
    });

    const created = () => {
      d_expected_student_file.value = new ExpectedStudentFile(
        props.expected_student_file,
      );
    };

    const on_expected_student_file_changed = (
      new_file: ExpectedStudentFile,
      old_file: ExpectedStudentFile,
    ) => {
      d_expected_student_file.value.pattern = new_file.pattern;
      d_expected_student_file.value.min_num_matches = new_file.min_num_matches;
      d_expected_student_file.value.max_num_matches = new_file.max_num_matches;
    };

    const update_expected_student_file = new_handle_api_errors_async(
      new_make_error_handler_func(api_errors),
    )(async (file: ExpectedStudentFileFormData) => {
      try {
        d_saving.value = true;
        api_errors.value?.clear();
        safe_assign(d_expected_student_file.value, file);
        await d_expected_student_file.value.save();
        (<InstanceType<typeof ExpectedStudentFileForm>>form.value).reset();
        editing.value = false;
      } finally {
        d_saving.value = false;
      }
    });

    const cancel_update = () => {
      (<InstanceType<typeof ExpectedStudentFileForm>>form.value).reset();
      editing.value = false;
    };

    const edit_expected_student_file = async () => {
      editing.value = true;
      await nextTick();
      (<InstanceType<typeof ExpectedStudentFileForm>>form.value).focus();
    };

    const show_delete_modal = async () => {
      d_show_delete_expected_student_file_modal.value = true;
      await nextTick();
      (<HTMLElement>modal_cancel_button.value).focus();
    };

    const delete_expected_student_file = new_handle_global_errors_async(
      async () => {
        try {
          d_delete_pending.value = true;
          await props.expected_student_file.delete();
          d_show_delete_expected_student_file_modal.value = false;
        } finally {
          d_delete_pending.value = false;
        }
      },
    );

    created();

    watch(() => props.expected_student_file, on_expected_student_file_changed);

    return {
      editing,
      d_delete_pending,
      d_expected_student_file,
      d_saving,
      pattern_is_valid,
      d_show_delete_expected_student_file_modal,
      wildcard_is_present,
      component_uuid,
      on_expected_student_file_changed,
      update_expected_student_file,
      cancel_update,
      edit_expected_student_file,
      show_delete_modal,
      delete_expected_student_file,
      api_errors,
      form,
      modal_cancel_button,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/button_styles.scss";
@import "@/styles/colors.scss";
@import "@/styles/forms.scss";
@import "@/styles/modal.scss";

.single-expected-student-file {
  border-radius: 2px;
  box-sizing: border-box;
  width: 100%;
}

.editing-message {
  font-weight: normal;
  padding-left: 5px;
  vertical-align: top;
}

.matches-label {
  margin: 0.25rem 0;
  color: lighten(black, 20);
}

.editing-file,
.file {
  padding: 0.25rem 0.25rem 0.25rem 0.625rem;
}

.editing-file {
  background-color: hsl(212, 50%, 90%);
  border: 2px solid hsl(212, 50%, 90%);
  border-radius: 3px 3px 0 0;
}

.special {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.file {
  border: 2px solid hsl(210, 20%, 96%);
  border-radius: 3px;
  margin-bottom: 0.25rem;
}

.file:hover {
  background-color: hsl(220, 30%, 95%);
  border: 2px solid hsl(220, 30%, 94%);
}

.form-editing {
  border: 2px solid hsl(212, 50%, 90%);
  border-top: none;
  border-radius: 0 0 3px 3px;
  margin-bottom: 0.25rem;
  padding: 0 0.5rem;
}

.pattern {
  display: inline-block;
  font-size: 1rem;
  font-weight: bold;
  word-wrap: break-word;
  word-break: break-word;
}

.icon-holder {
  display: inline-block;
  text-align: right;
}

.edit-file,
.delete-file {
  background: none;

  border-radius: 3px;
  border: 2px solid transparent;
  color: hsl(212, 50%, 27%);
  display: inline-block;
  padding: 0.25rem;
}

.delete-file {
  margin-right: 0.25rem;
}

.edit-file-icon,
.delete-file-icon {
  font-size: 0.875rem;
}

.file:hover {
  .edit-file:hover,
  .delete-file:hover {
    background-color: white;
    cursor: pointer;
    border: 2px solid hsl(212, 50%, 87%);
  }
}

.save-button {
  @extend .green-button;
}

.save-button:disabled,
.save-button:disabled:hover {
  @extend .gray-button;
}

.cancel-save-button {
  @extend .white-button;
}

/* ---------------- MODAL ---------------- */

.file-to-delete {
  color: darken($ocean-blue, 5%);
}

.modal-cancel-button {
  @extend .white-button;
}

.modal-delete-button {
  @extend .red-button;
}
</style>
