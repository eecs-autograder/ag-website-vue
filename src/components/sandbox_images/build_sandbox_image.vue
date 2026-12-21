<template>
  <div class="build-sandbox-image">
    <p>
      Instructions and requirements for building custom sandbox images can be
      found in our
      <a
        href="https://eecs-autograder.github.io/autograder.io/topics/custom_sandbox_images.html"
        style="text-decoration: underline"
      >
        UI documentation </a
      >.
    </p>

    <file-upload
      @upload_files="start_build_task"
      ref="file_upload"
      :disable_upload_button="d_starting_build"
    >
      <template v-slot:upload_button_text>Build</template>
    </file-upload>

    <progress-bar
      class="progress-bar"
      v-if="d_starting_build && d_file_upload_progress !== null"
      :progress="d_file_upload_progress"
    />
    <APIErrors ref="api_errors"></APIErrors>
  </div>
</template>

<script lang="ts">
import {
  BuildSandboxDockerImageTask,
  Course,
  SandboxDockerImage,
} from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import FileUpload from "@/components/file_upload.vue";
import { FileUploadExposed } from "@/exposed_component_types/file_upload_exposed";
import ProgressBar from "@/components/progress_bar.vue";
import {
  handle_api_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { toggle } from "@/utils";
import { PropType, ref, Ref, defineComponent } from "vue";

export default defineComponent({
  name: "BuildSandboxImage",
  components: {
    APIErrors,
    FileUpload,
    ProgressBar,
  },
  props: {
    course: {
      type: null as unknown as PropType<Course>,
      required: true,
      validator: (prop: unknown) => prop instanceof Course || prop === null,
    },
    sandbox_image: {
      type: null as unknown as PropType<SandboxDockerImage>,
      required: true,
      validator: (prop: unknown) =>
        prop instanceof SandboxDockerImage || prop === null,
    },
  },
  emits: ["new_build_task"],
  setup(props, { emit }) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const file_upload = ref(null) as Ref<FileUploadExposed | null>;

    const d_starting_build = ref(false);

    const d_file_upload_progress = ref<number | null>(null);

    const start_build_task = handle_api_errors_async(
      make_error_handler_func(api_errors),
    )((files: File[]) => {
      d_file_upload_progress.value = null;
      api_errors.value?.clear();
      return toggle(d_starting_build, "value", async () => {
        const progress_listener = (event: ProgressEvent) => {
          if (event.lengthComputable) {
            d_file_upload_progress.value =
              100 * ((1.0 * event.loaded) / event.total);
          }
        };
        let build_task: BuildSandboxDockerImageTask;
        if (props.sandbox_image !== null) {
          build_task = await props.sandbox_image.rebuild(
            files,
            progress_listener,
          );
        } else {
          build_task = await SandboxDockerImage.create_image(
            files,
            props.course?.pk ?? null,
            progress_listener,
          );
        }
        (file_upload.value as FileUploadExposed).clear_files();
        emit("new_build_task", build_task);
      });
    });

    return {
      d_starting_build,
      d_file_upload_progress,
      start_build_task,
      api_errors,
      file_upload,
    };
  },
});
</script>

<style lang="scss" scoped>
.progress-bar {
  margin-top: 0.25rem;
}
</style>
