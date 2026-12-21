<template>
  <div class="single-instructor-file-component">
    <div v-if="editing">
      <validated-form
        autocomplete="off"
        spellcheck="false"
        ref="rename_form"
        @submit="rename_file"
      >
        <label class="sr-only" :for="`new-file-name-${label_uuid}`">
          New file name
        </label>
        <validated-input
          ref="file_name"
          v-model="new_file_name"
          :aria_required="true"
          :validators="[is_not_empty]"
          input_style="width: 200px;
                                     padding: 3px 5px;
                                     margin-right: 10px;"
          :input_id="`new-file-name-${label_uuid}`"
          @input_validity_changed="new_name_is_valid = $event"
        >
        </validated-input>
        <div class="edit-name-buttons">
          <button
            class="update-file-name-button"
            type="submit"
            :disabled="!new_name_is_valid"
            @click.stop
          >
            Save
          </button>
          <button
            class="update-file-name-cancel-button"
            @click.stop="cancel_renaming_file"
          >
            Cancel
          </button>
        </div>
      </validated-form>
      <APIErrors ref="api_errors"></APIErrors>
    </div>
    <div v-else class="not-editing">
      <input
        class="select-checkbox"
        aria-label="Select file for deletion"
        @click.stop
        :checked="selected_for_deletion"
        @change="
          $emit(
            'selected_for_deletion',
            ($event.target as HTMLInputElement).checked,
          )
        "
        type="checkbox"
      />
      <div class="file-info-actions">
        <div class="file-name">{{ file.name }}</div>
        <button
          class="edit-file-name"
          type="button"
          aria-label="Edit file name"
          @click.stop="begin_renaming_file"
          ><i class="fas fa-pencil-alt" aria-hidden="true"></i
        ></button>
        <button
          class="download-file"
          type="button"
          aria-label="Download file"
          @click.stop="download_file"
          ><i class="fas fa-file-download" aria-hidden="true"></i
        ></button>
        <button
          class="delete-file"
          type="button"
          aria-label="Delete file"
          @click.stop="$emit('delete_requested')"
          ><i class="far fa-trash-alt" aria-hidden="true"></i
        ></button>
      </div>
    </div>
    <div class="display-timestamp">
      {{ format_datetime(file.last_modified) }}
    </div>
    <progress-overlay
      v-if="d_downloading"
      :progress="d_download_progress"
    ></progress-overlay>
  </div>
</template>

<script lang="ts">
import { InstructorFile } from "ag-client-typescript";
import * as FileSaver from "file-saver";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import Modal from "@/components/modal.vue";
import ProgressOverlay from "@/components/progress_overlay.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
} from "@/components/validated_input.vue";
import {
  handle_api_errors_async,
  handle_global_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { format_datetime, generate_uid, toggle } from "@/utils";
import { is_not_empty } from "@/validators";
import { PropType, ref, computed, Ref, nextTick, defineComponent } from "vue";

export default defineComponent({
  name: "SingleInstructorFile",
  components: {
    APIErrors,
    Modal,
    ProgressOverlay,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    file: {
      type: Object as PropType<InstructorFile>,
      required: true,
    },
    selected_for_deletion: {
      type: Boolean,
      required: false,
    },
  },
  emits: ["selected_for_deletion", "delete_requested"],
  setup(props) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const file_name = ref(null) as Ref<ValidatedInputExposed | null>;

    const editing = ref(false);

    const new_file_name = ref<string>("");

    const new_name_is_valid = ref(true);

    const d_download_progress = ref<number | null>(null);

    const d_downloading = ref(false);

    const label_uuid = computed(() => {
      return generate_uid();
    });

    const rename_file = handle_api_errors_async(
      make_error_handler_func(api_errors),
    )(async () => {
      if (new_file_name.value !== props.file.name) {
        await props.file.rename(new_file_name.value);
      }
      editing.value = false;
    });

    const begin_renaming_file = () => {
      editing.value = true;
      new_file_name.value = props.file.name;
      void nextTick(() => {
        (file_name.value as ValidatedInputExposed).focus({
          select: true,
        });
      });
    };

    const cancel_renaming_file = () => {
      editing.value = false;
    };

    const download_file = handle_global_errors_async(() => {
      d_download_progress.value = null;
      return toggle(d_downloading, "value", async () => {
        const file_content = props.file.get_content((event: ProgressEvent) => {
          if (event.lengthComputable) {
            d_download_progress.value =
              100 * ((1.0 * event.loaded) / event.total);
          }
        });
        FileSaver.saveAs(new File([await file_content], props.file.name));
        d_download_progress.value = null;
      });
    });

    return {
      is_not_empty,
      format_datetime,
      editing,
      new_file_name,
      new_name_is_valid,
      d_download_progress,
      d_downloading,
      label_uuid,
      rename_file,
      begin_renaming_file,
      cancel_renaming_file,
      download_file,
      api_errors,
      file_name,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/modal.scss" as *;

* {
  box-sizing: border-box;
}

.single-instructor-file-component {
  cursor: pointer;

  padding: 0.5rem 0.1rem;
  word-wrap: break-word;
  word-break: break-word;
}

.icon-holder {
  padding-top: 0.125rem;
}

.not-editing {
  display: flex;

  .select-checkbox {
    width: 1.35rem;
    transform: scale(1.35);
  }

  .file-info-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 90%;

    .file-name {
      font-size: 16px;
      padding-bottom: 0.125rem;
      margin-right: auto;
    }

    .edit-file-name,
    .download-file,
    .delete-file {
      background: none;
      border: none;
      padding: 0;
      cursor: pointer;
      font-size: inherit;
      margin: 0 0.375rem;
    }

    .edit-file-name {
      color: hsl(220, 30%, 60%);
      margin-left: auto;
    }

    .edit-file-name:hover {
      color: hsl(220, 30%, 35%);
    }

    .download-file {
      color: hsl(220, 30%, 60%);
    }

    .download-file:hover {
      color: hsl(220, 30%, 35%);
    }

    .delete-file {
      color: hsl(220, 20%, 75%);
    }

    .delete-file:hover {
      color: hsl(220, 20%, 55%);
    }
  }
}

.edit-name-buttons {
  display: flex;
  padding: 0.5rem 0;
}

.update-file-name-button {
  @extend .green-button;
}

.update-file-name-cancel-button {
  @extend .flat-white-button;
  margin-left: 0.625rem;
}

.update-file-name-button,
.update-file-name-cancel-button {
  padding: 0.25rem 0.375rem;
}

.display-timestamp {
  display: block;
  color: hsl(220, 20%, 45%);
  font-size: 0.875rem;
  margin-left: 1.75rem;
}
</style>
