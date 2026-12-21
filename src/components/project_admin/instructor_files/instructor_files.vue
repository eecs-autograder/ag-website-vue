<template>
  <div id="instructor-files-component">
    <file-upload
      ref="instructor_files_upload"
      @upload_files="add_instructor_files($event)"
      :disable_upload_button="d_uploading"
    >
    </file-upload>

    <div v-if="d_upload_progress !== null" class="progress-wrapper">
      <progress-bar :progress="d_upload_progress"></progress-bar>
    </div>

    <APIErrors ref="api_errors"></APIErrors>

    <div id="uploaded-instructor-file-sidebar" class="sidebar-container">
      <div class="sidebar-menu">
        <div
          :class="['sidebar-header', { 'sidebar-header-closed': d_collapsed }]"
        >
          <span
            class="sidebar-collapse-button"
            :aria-label="`${d_collapsed ? 'Open' : 'Close'} uploaded files sidebar`"
            role="button"
            @click="d_collapsed = !d_collapsed"
            @keydown.enter="d_collapsed = !d_collapsed"
            @keydown.space.prevent="d_collapsed = !d_collapsed"
            aria-controls="uploaded-instructor-file-sidebar"
            :aria-expanded="!d_collapsed"
            tabindex="0"
          >
            <i class="fas fa-bars" aria-hidden="true"></i>
          </span>
          <span
            class="sidebar-header-text"
            v-if="!d_collapsed || current_filename === null"
            >Uploaded Files</span
          >
          <button
            v-if="!d_collapsed"
            class="batch-delete-files-button"
            :class="{
              'red-button': in_batch_mode,
              'gray-button': !in_batch_mode,
            }"
            :disabled="!in_batch_mode"
            @click.stop="request_batch_delete()"
          >
            Batch Delete
          </button>
        </div>

        <div class="sidebar-content" v-if="!d_collapsed">
          <single-instructor-file
            v-for="instructor_file of instructor_files"
            :key="instructor_file.pk"
            :file="instructor_file"
            tabindex="0"
            role="button"
            :aria-label="instructor_file.name"
            @click="view_file(instructor_file)"
            @keydown.enter.self.prevent="view_file(instructor_file)"
            @keydown.space.self.prevent="view_file(instructor_file)"
            :selected_for_deletion="
              d_batch_to_be_deleted.some((f) => f.pk === instructor_file.pk)
            "
            @selected_for_deletion="
              toggle_file_for_batch_operation(instructor_file, $event)
            "
            @delete_requested="request_single_delete(instructor_file)"
            class="sidebar-item"
            :class="{ active: current_filename === instructor_file.name }"
          >
          </single-instructor-file>
        </div>
      </div>
      <div
        role="region"
        aria-label="File contents"
        :class="['body', { 'body-closed': d_collapsed }]"
        v-if="current_filename !== null"
      >
        <view-file
          :filename="current_filename"
          :file_contents="current_file_contents"
          :progress="load_contents_progress"
        ></view-file>
      </div>
    </div>
    <div @click.stop>
      <modal
        v-if="d_show_delete_modal"
        @close="d_show_delete_modal = false"
        size="large"
        click_outside_to_close
        aria_labelledby="delete-instructor-files-modal-title"
        aria_describedby="delete-instructor-files-modal-description"
        initial_focus="#delete-instructor-files-modal-title"
      >
        <h2
          id="delete-instructor-files-modal-title"
          class="modal-header"
          tabindex="-1"
          >Confirm Delete</h2
        >
        <div id="delete-instructor-files-modal-description">
          Are you sure you want to delete the following file(s):
          <ul class="files-to-delete">
            <li v-for="file of d_to_be_deleted" :key="file.pk" class="filename">
              {{ file.name }}
            </li>
          </ul>
          <br />

          If you want to <b>update the file's contents</b>, cancel this dialogue
          and <b>re-upload the file instead.</b> <br /><br />

          <b>This action cannot be undone</b>. <br />
          Any test cases that rely on this file may have to be updated before
          they'll run correctly again.
        </div>

        <APIErrors ref="delete_errors"></APIErrors>
        <div class="button-footer-right modal-button-footer">
          <button
            class="modal-delete-button"
            :disabled="d_delete_pending"
            @click="delete_files_permanently"
          >
            Delete
          </button>
          <button
            class="modal-cancel-button"
            ref="modal_cancel_button"
            @click="d_show_delete_modal = false"
          >
            Cancel
          </button>
        </div>
      </modal>
    </div>
  </div>
</template>

<script lang="ts">
import {
  InstructorFile,
  InstructorFileObserver,
  Project,
} from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import FileUpload from "@/components/file_upload.vue";
import { FileUploadExposed } from "@/exposed_component_types/file_upload_exposed";
import Modal from "@/components/modal.vue";
import ProgressBar from "@/components/progress_bar.vue";
import ViewFile from "@/components/view_file/view_file.vue";
import {
  new_handle_api_errors_async,
  new_handle_global_errors_async,
  new_make_error_handler_func,
} from "@/error_handling";
import { BeforeDestroy, Created } from "@/lifecycle";
import { SafeMap } from "@/safe_map";
import { toggle } from "@/utils";
import SingleInstructorFile from "./single_instructor_file.vue";
import {
  PropType,
  ref,
  computed,
  onBeforeUnmount,
  Ref,
  nextTick,
  defineComponent,
} from "vue";
import { use_open_files } from "@/composables/use_open_files";

export default defineComponent({
  name: "InstructorFiles",
  components: {
    APIErrors,
    Modal,
    FileUpload,
    ProgressBar,
    SingleInstructorFile,
    ViewFile,
  },
  props: {
    project: {
      type: Object as PropType<Project>,
      required: true,
    },
  },
  setup(props) {
    const {
      current_filename,
      load_contents_progress,
      current_file_contents,
      open_file,
      update_file,
      delete_file,
      close_all_files,
      rename_file,
    } = use_open_files();

    const modal_cancel_button = ref(null) as Ref<HTMLElement | null>;

    const delete_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const instructor_files_upload = ref(null) as Ref<FileUploadExposed | null>;

    const d_collapsed = ref(false);

    const d_uploading = ref(false);

    const d_upload_progress = ref<number | null>(null);

    const d_to_be_deleted = ref(new Array<InstructorFile>());

    const d_delete_pending = ref(false);

    const d_show_delete_modal = ref(false);

    const d_batch_to_be_deleted = ref(new Array<InstructorFile>());

    const in_batch_mode = computed(() => {
      return d_batch_to_be_deleted.value.length > 0;
    });

    const instructor_files = computed(
      (): ReadonlyArray<Readonly<InstructorFile>> => {
        // Since this component is only used in project admin, we know that
        // this.project.instructor files will never be undefined.
        return props.project.instructor_files!;
      },
    );

    const toggle_file_for_batch_operation = (
      file: InstructorFile,
      value: boolean,
    ) => {
      if (value) {
        d_batch_to_be_deleted.value.push(file);
      } else {
        d_batch_to_be_deleted.value = d_batch_to_be_deleted.value.filter(
          (f) => f.pk !== file.pk,
        );
      }
    };

    const request_single_delete = (file: InstructorFile) => {
      d_to_be_deleted.value = [];
      d_to_be_deleted.value.push(file);
      d_show_delete_modal.value = true;
      nextTick(() => (modal_cancel_button.value as HTMLElement).focus());
    };

    const request_batch_delete = () => {
      d_to_be_deleted.value = d_batch_to_be_deleted.value;
      d_show_delete_modal.value = true;
      nextTick(() => (modal_cancel_button.value as HTMLElement).focus());
    };

    const delete_files_permanently = new_handle_api_errors_async(
      new_make_error_handler_func(delete_errors),
    )(async () => {
      try {
        d_delete_pending.value = true;

        // Delete all files in parallel
        await Promise.all(
          d_to_be_deleted.value.map(async (file) => {
            await file.delete();
            d_batch_to_be_deleted.value = d_batch_to_be_deleted.value.filter(
              (f) => f.pk !== file.pk,
            );
          }),
        );
        d_show_delete_modal.value = false;
      } finally {
        d_delete_pending.value = false;
        d_to_be_deleted.value = [];
      }
    });

    const created = () => {
      InstructorFile.subscribe(observer);
    };

    onBeforeUnmount(() => {
      InstructorFile.unsubscribe(observer);
    });

    const view_file = (file: InstructorFile) => {
      open_file(file.name, (progress_callback) =>
        file.get_content(progress_callback),
      );
    };

    const add_instructor_files = new_handle_api_errors_async(
      new_make_error_handler_func(api_errors),
    )((files: File[]) => {
      d_upload_progress.value = null;
      api_errors.value?.clear();
      return toggle(d_uploading, "value", async () => {
        for (let file of files) {
          let file_to_update = instructor_files.value.find(
            (item) => item.name === file.name,
          );
          if (file_to_update !== undefined) {
            await file_to_update.set_content(file, (event: ProgressEvent) => {
              if (event.lengthComputable) {
                d_upload_progress.value =
                  100 * ((1.0 * event.loaded) / event.total);
              }
            });
          } else {
            await InstructorFile.create(
              props.project.pk,
              file.name,
              file,
              (event: ProgressEvent) => {
                if (event.lengthComputable) {
                  d_upload_progress.value =
                    100 * ((1.0 * event.loaded) / event.total);
                }
              },
            );
          }
        }
        d_upload_progress.value = null;
        (instructor_files_upload.value as FileUploadExposed).clear_files();
      });
    });

    const observer = {
      update_instructor_file_content_changed: (
        instructor_file: InstructorFile,
        file_content: Blob,
      ) => {
        if (instructor_file.project === props.project.pk) {
          update_file(instructor_file.name, Promise.resolve(file_content));
        }
      },
      update_instructor_file_deleted: (instructor_file: InstructorFile) => {
        if (instructor_file.project === props.project.pk) {
          delete_file(instructor_file.name);
        }
      },
      update_instructor_file_renamed: (
        instructor_file: InstructorFile,
        old_name: string,
      ) => {
        if (instructor_file.project === props.project.pk) {
          rename_file(old_name, instructor_file.name);
        }
      },
      update_instructor_file_created: (instructor_file: InstructorFile) => {},
    };

    created();

    return {
      current_filename,
      load_contents_progress,
      current_file_contents,
      open_file,
      update_file,
      delete_file,
      close_all_files,
      rename_file,
      d_collapsed,
      d_uploading,
      d_upload_progress,
      d_to_be_deleted,
      d_delete_pending,
      d_show_delete_modal,
      d_batch_to_be_deleted,
      in_batch_mode,
      instructor_files,
      toggle_file_for_batch_operation,
      request_single_delete,
      request_batch_delete,
      delete_files_permanently,
      view_file,
      add_instructor_files,
      modal_cancel_button,
      delete_errors,
      api_errors,
      instructor_files_upload,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/colors.scss";
@import "@/styles/button_styles.scss";
@import "@/styles/collapsible_sidebar.scss";
@import "@/styles/forms.scss";
@import "@/styles/modal.scss";

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

#instructor-files-component {
  margin-top: 0.625rem;
}

.progress-wrapper {
  padding-top: 0.625rem;
}

$border-color: hsl(220, 40%, 94%);

@include collapsible-sidebar(
  $sidebar-width: 300px,
  $sidebar-header-height: 2.25rem,
  $border-color: $border-color,
  $include-top-border: true,
  $background-color: white,
  $active-color: $pebble-light
);

.batch-delete-files-button {
  font-size: 0.875rem;
  margin-left: auto;
  white-space: nowrap;
}

.sidebar-container {
  margin-top: 0.875rem;

  .body {
    border-top: 1px solid hsl(220, 40%, 94%);
  }

  .sidebar-menu {
    .sidebar-header {
      font-weight: bold;
      font-size: 1.125rem;

      .sidebar-header-text {
        white-space: nowrap;
      }
    }
  }

  .sidebar-content {
    .sidebar-item {
      border-top: 1px solid $border-color;
    }

    .sidebar-collapse-button {
      color: $ocean-blue;
      outline: none;

      &:hover {
        color: darken($ocean-blue, 10);
      }
    }
  }
}

/* ---------------- MODAL ---------------- */

.files-to-delete {
  margin-left: 0;
  padding-left: 40px;

  .filename {
    color: darken($ocean-blue, 5%);
    font-weight: bold;
  }
}

.modal-cancel-button {
  @extend .white-button;
}

.modal-delete-button {
  @extend .red-button;
}
</style>
