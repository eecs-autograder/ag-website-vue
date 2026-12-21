<template>
  <div class="build-image-task-detail">
    <div class="status-info" role="status">
      <build-image-status-icon :status="build_task.status" />
      <template v-if="build_task.status === BuildImageStatus.queued">
        In Queue
      </template>
      <template v-else-if="build_task.status === BuildImageStatus.in_progress">
        In Progress
      </template>
      <template v-else-if="build_task.status === BuildImageStatus.done">
        Success!
      </template>
      <template v-else-if="build_task.status === BuildImageStatus.failed">
        Build Failed
        <div v-if="build_task.timed_out" class="explanation">
          The build exceeded the time limit of 10 minutes. Please optimize your
          build or use the strategy detailed
          <a :href="tips_and_tricks_url">here.</a>
        </div>
      </template>
      <template
        v-else-if="build_task.status === BuildImageStatus.image_invalid"
      >
        Invalid Image
        <div class="explanation">
          <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
          {{ build_task.validation_error_msg }}
        </div>
      </template>
      <template v-else-if="build_task.status === BuildImageStatus.cancelled">
        Cancelled
      </template>
      <template
        v-else-if="build_task.status === BuildImageStatus.internal_error"
      >
        Internal Error
        <div class="explanation">
          An unexpected error occurred while building your image. If the problem
          persists, please contact <b>{{ SYSADMIN_CONTACT }}</b> and include the
          information <b>"Image Build ID: {{ build_task.pk }}"</b> in your
          email.
        </div>
        <pre
          class="internal-error-msg"
          v-if="d_globals.current_user!.is_superuser"
          >{{ build_task.internal_error_msg }}</pre>
      </template>
      <span class="refresh-icon">
        <i
          data-testid="refresh_button"
          class="fas fa-sync-alt"
          role="button"
          aria-label="Refresh build status"
          tabindex="0"
          v-if="
            build_task.status === BuildImageStatus.queued ||
            build_task.status === BuildImageStatus.in_progress
          "
          @click="refresh_images_and_build_tasks"
        ></i>
      </span>
    </div>

    <div class="started-at">
      <template v-if="build_task.image === null">New</template>
      <template v-else>"{{ build_task.image.display_name }}"</template>
      image build started at <b>{{ format_datetime(build_task.created_at) }}</b>
    </div>

    <div class="files">
      Files
      <i
        class="fas fa-file-download"
        @click="download_files"
        @keydown.enter="download_files"
        @keydown.space.prevent="download_files"
        role="button"
        aria-label="Download files from build"
        tabindex="0"
        data-testid="download_files_icon"
      ></i>
      <ul class="file-list">
        <li
          class="filename"
          v-for="(filename, index) of build_task.filenames"
          :key="index"
          >{{ filename }}</li
        >
      </ul>
    </div>

    <div
      v-if="
        build_task.status === BuildImageStatus.queued ||
        build_task.status === BuildImageStatus.in_progress
      "
      class="cancel-button-wrapper"
    >
      <button
        type="button"
        class="red-button"
        @click="cancel_build"
        :disabled="d_cancelling_build"
        data-testid="cancel_button"
      >
        Cancel Build
      </button>
    </div>

    <progress-overlay
      v-if="d_downloading_files"
      :progress="d_files_download_progress"
    />

    <template v-if="build_task.status !== BuildImageStatus.queued">
      <div class="output-header">Build Output</div>
      <view-file
        ref="output"
        v-if="d_output !== null"
        :file_contents="d_output"
        class="output"
      />
    </template>
  </div>
</template>

<script lang="ts">
import {
  BuildImageStatus,
  BuildSandboxDockerImageTask,
} from "ag-client-typescript";
import FileSaver from "file-saver";
import { GlobalData } from "@/app.vue";
import ProgressOverlay from "@/components/progress_overlay.vue";
import ViewFile from "@/components/view_file/view_file.vue";
import { SYSADMIN_CONTACT } from "@/constants";
import { handle_global_errors_async } from "@/error_handling";
import { blob_to_string, format_datetime, toggle } from "@/utils";
import BuildImageStatusIcon from "./build_image_status_icon.vue";
import { PropType, inject, Ref, ref, watch, defineComponent } from "vue";

export default defineComponent({
  name: "BuildImageTaskDetail",
  components: {
    BuildImageStatusIcon,
    ProgressOverlay,
    ViewFile,
  },
  props: {
    build_task: {
      type: Object as PropType<BuildSandboxDockerImageTask>,
      required: true,
    },
    refresh_in_progress: {
      type: Boolean,
      required: true,
    },
  },
  emits: ["refresh_images_and_build_tasks"],
  setup(props, { emit }) {
    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_output_download_progress = ref<number | null>(null);

    const d_output = ref(null) as Ref<Promise<string> | null>;

    const d_files_download_progress = ref<number | null>(null);

    const d_downloading_files = ref(false);

    const d_cancelling_build = ref(false);

    const tips_and_tricks_url = ref(
      "https://eecs-autograder.github.io/autograder.io" +
        "/topics/custom_sandbox_images.html#tips-and-tricks",
    );

    const created = () => {
      return load_output();
    };

    const on_build_task_change = (
      new_task: BuildSandboxDockerImageTask,
      old_task: BuildSandboxDockerImageTask,
    ) => {
      if (
        new_task.status !== old_task.status ||
        new_task.status === BuildImageStatus.in_progress
      ) {
        return load_output();
      }
    };

    const refresh_images_and_build_tasks = () => {
      if (!props.refresh_in_progress) {
        emit("refresh_images_and_build_tasks");
      }
    };

    const download_files = handle_global_errors_async(() => {
      d_files_download_progress.value = null;
      return toggle(d_downloading_files, "value", async () => {
        const content = props.build_task.get_files((event: ProgressEvent) => {
          if (event.lengthComputable) {
            d_files_download_progress.value =
              100 * ((1.0 * event.loaded) / event.total);
          }
        });
        FileSaver.saveAs(
          new File([await content], `build${props.build_task.pk}_files.zip`),
        );
      });
    });

    const load_output = (): void => {
      if (props.build_task.status === BuildImageStatus.queued) {
        // Output file might not exist yet.
        return;
      }
      d_output_download_progress.value = null;
      const output = props.build_task.get_output((event: ProgressEvent) => {
        if (event.lengthComputable) {
          d_output_download_progress.value =
            100 * ((1.0 * event.loaded) / event.total);
        }
      });
      d_output.value = blob_to_string(output);
    };

    const cancel_build = handle_global_errors_async(() => {
      return toggle(d_cancelling_build, "value", () => {
        return props.build_task.cancel();
      });
    });

    created();

    watch(() => props.build_task, on_build_task_change);

    return {
      d_globals,
      format_datetime,
      SYSADMIN_CONTACT,
      BuildImageStatus,
      d_output_download_progress,
      d_output,
      d_files_download_progress,
      d_downloading_files,
      d_cancelling_build,
      tips_and_tricks_url,
      on_build_task_change,
      refresh_images_and_build_tasks,
      download_files,
      load_output,
      cancel_build,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;

* {
  box-sizing: border-box;
}

.status-info {
  font-size: 1.25rem;
  font-weight: bold;

  .explanation {
    font-weight: normal;
    font-size: 1rem;
    margin: 0.5rem 0 0.625rem;

    .fa-exclamation-triangle {
      color: color.adjust($light-yellow, $lightness: -25%);
    }
  }
}

.started-at {
  margin: 0.5rem 0;
  color: color.adjust($stormy-gray-dark, $lightness: -7%);
}

.output-header {
  margin-top: 1rem;
  font-size: 1.125rem;
  padding-left: 0.125rem;
  color: $navy-blue;
}

.output {
  border-top: 1px solid $pebble-dark;
}

.refresh-icon {
  cursor: pointer;
  font-size: 0.875rem;
  color: $navy-blue;
}

.files {
  margin: 0.75rem 0 0;
  font-size: 1.125rem;
  color: color.adjust($stormy-gray-dark, $lightness: -20%);

  .fa-file-download {
    margin-left: 0.125rem;
    color: $ocean-blue;

    &:hover {
      color: color.adjust($ocean-blue, $lightness: -10%);
      cursor: pointer;
    }
  }

  .file-list {
    margin: 0.25rem 0 0;
    font-size: 1rem;
  }
}

.internal-error-msg {
  white-space: pre-wrap;
  word-break: break-all;
  font-weight: normal;
  font-size: 0.875rem;

  max-height: 400px;
  overflow: auto;

  border: 1px solid $pebble-dark;
  padding: 0.25rem;
}

.cancel-button-wrapper {
  margin: 0.75rem 0;
}
</style>
