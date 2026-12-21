<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
  </div>
  <div v-else id="download-grades-component">
    <div id="download-options">
      <fieldset class="fieldset option-container">
        <legend class="download-option-label"
          >What do you want to download?</legend
        >
        <div class="radio-container">
          <input
            type="radio"
            name="grades_or_files_choice"
            id="grades-choice"
            class="radio"
            v-model="d_download_grades"
            :value="true"
          />
          <label class="label" for="grades-choice">Grades</label>
        </div>
        <div class="radio-container">
          <input
            type="radio"
            name="grades_or_files_choice"
            id="files-choice"
            class="radio"
            v-model="d_download_grades"
            :value="false"
          />
          <label class="label" for="files-choice">Submitted Files</label>
        </div>
      </fieldset>

      <fieldset class="fieldset option-container">
        <legend class="download-option-label">Which submissions?</legend>
        <div class="radio-container">
          <input
            type="radio"
            name="submissions_choice"
            id="final-graded-choice"
            class="radio"
            v-model="d_final_graded_submissions_only"
            :value="true"
          />
          <label class="label" for="final-graded-choice"
            >Final graded submissions</label
          >
        </div>
        <div class="radio-container">
          <input
            type="radio"
            name="submissions_choice"
            id="all-choice"
            class="radio"
            v-model="d_final_graded_submissions_only"
            :value="false"
          />
          <label class="label" for="all-choice">All submissions</label>
        </div>
      </fieldset>

      <div class="option-container">
        <div class="checkbox-input-container">
          <label class="checkbox-label">
            <input
              id="include-staff"
              type="checkbox"
              class="checkbox"
              v-model="d_include_staff"
            />
            Include staff
          </label>
        </div>
      </div>

      <div
        class="option-container"
        v-if="d_download_grades && d_final_graded_submissions_only"
      >
        <div class="checkbox-input-container">
          <label class="checkbox-label">
            <input
              id="include-pending-extensions"
              type="checkbox"
              class="checkbox"
              v-model="d_include_pending_extensions"
            />
            Include students with pending extensions
          </label>
        </div>
      </div>

      <APIErrors ref="api_errors"></APIErrors>
      <div class="button-footer">
        <button
          class="download-button"
          type="button"
          :disabled="d_creating_download_task"
          @click="create_download_task"
        >
          Start task
        </button>
      </div>
    </div>

    <div id="download-results">
      <div id="download-results-label"> Tasks </div>
      <div id="downloads-table">
        <div id="download-table-labels">
          <div id="started-at-header"> Started at </div>
          <div id="file-header"> File </div>
          <div id="progress-header"> Progress </div>
        </div>

        <div
          v-for="(download, index) of d_downloads"
          :key="index"
          :class="['download-row', { 'even-row': index % 2 == 0 }]"
        >
          <div class="started-at">{{
            format_datetime_short(download.created_at)
          }}</div>
          <div class="file">
            <a
              v-if="
                download.progress === 100 && download.error_msg.length === 0
              "
              :href="`/api/download_tasks/${download.pk}/result/`"
              @click.prevent="download_task_result(download)"
              class="file-name"
              download
            >
              {{ get_filename(download) }}
            </a>
            {{ " "
            }}<template v-if="download.error_msg.length !== 0">ERROR</template>
          </div>
          <div class="progress">{{ download.progress }}%</div>
        </div>
      </div>
    </div>

    <progress-overlay
      v-if="d_downloading_result"
      :progress="d_downloading_result_progress"
    ></progress-overlay>
  </div>
</template>

<script lang="ts">
import { HttpClient, Project } from "ag-client-typescript";
import * as FileSaver from "file-saver";
import { GlobalData } from "@/app.vue";
import APIErrors from "@/components/api_errors.vue";
import ProgressOverlay from "@/components/progress_overlay.vue";
import {
  handle_api_errors_async,
  handle_global_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { Poller } from "@/poller";
import { format_datetime_short, toggle } from "@/utils";
import {
  PropType,
  inject,
  Ref,
  ref,
  onBeforeUnmount,
  defineComponent,
} from "vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";

export enum DownloadType {
  all_scores = "all_scores",
  final_graded_submission_scores = "final_graded_submission_scores",
  all_submission_files = "all_submission_files",
  final_graded_submission_files = "final_graded_submission_files",
}

// The API for DownloadTask has significant design issues, and it will likely
// be rewritten or replaced in the future.

export interface DownloadTask {
  pk: number;
  project: number;
  download_type: DownloadType;
  result_filename: string;
  progress: number;
  error_msg: string;
  created_at: string;
}

export default defineComponent({
  name: "DownloadGrades",
  components: {
    APIErrors,
    ProgressOverlay,
  },
  props: {
    project: {
      type: Object as PropType<Project>,
      required: true,
    },
  },
  setup(props) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_loading = ref(true);

    const d_downloads = ref([]) as Ref<DownloadTask[]>;

    const d_download_grades = ref(true);

    const d_include_staff = ref(false);

    const d_include_pending_extensions = ref(false);

    const d_final_graded_submissions_only = ref(true);

    const d_creating_download_task = ref(false);

    const d_downloading_result = ref(false);

    const d_downloading_result_progress = ref<number | null>(null);

    const downloads_poller = ref(null) as Ref<Poller | null>;

    const created = handle_global_errors_async(async () => {
      await load_download_tasks();
      d_loading.value = false;
      downloads_poller.value = new Poller(() => load_download_tasks(), 15);
      // tslint:disable-next-line no-floating-promises
      void downloads_poller.value.start_after_delay();
    });

    const load_download_tasks = async () => {
      const response = await HttpClient.get_instance().get<DownloadTask[]>(
        `/projects/${props.project.pk}/download_tasks/`,
      );
      d_downloads.value = response.data.sort(
        (first, second) => second.pk - first.pk,
      );
    };

    onBeforeUnmount(() => {
      if (downloads_poller.value !== null) {
        downloads_poller.value.stop();
      }
    });

    const create_download_task = handle_api_errors_async(
      make_error_handler_func(api_errors),
    )(() => {
      return toggle(d_creating_download_task, "value", async () => {
        let download_type: DownloadType;
        if (d_download_grades.value) {
          download_type = d_final_graded_submissions_only.value
            ? DownloadType.final_graded_submission_scores
            : DownloadType.all_scores;
        } else {
          download_type = d_final_graded_submissions_only.value
            ? DownloadType.final_graded_submission_files
            : DownloadType.all_submission_files;
        }
        const response = await HttpClient.get_instance().post<DownloadTask>(
          get_create_task_url(download_type),
          {
            download_type: download_type,
          },
        );
        d_downloads.value.unshift(response.data);
      });
    });

    const get_create_task_url = (download_type: DownloadType) => {
      let base_url = `/projects/${props.project.pk}/`;
      if (download_type === DownloadType.all_scores) {
        base_url += "all_submission_scores/";
      } else if (
        download_type === DownloadType.final_graded_submission_scores
      ) {
        base_url += "ultimate_submission_scores/";
      } else if (download_type === DownloadType.all_submission_files) {
        base_url += "all_submission_files/";
      } else if (download_type === DownloadType.final_graded_submission_files) {
        base_url += "ultimate_submission_files/";
      }
      const query_options: {
        [param_name: string]: boolean;
      } = {};
      if (d_include_staff.value) {
        query_options["include_staff"] = true;
      }
      if (d_include_pending_extensions.value) {
        query_options["include_pending_extensions"] = true;
      }
      if (Object.keys(query_options).length !== 0) {
        base_url += "?";
        base_url += Object.entries(query_options)
          .filter((entry) => entry[1])
          .map((entry) => `${entry[0]}=true`)
          .join("&");
      }
      return base_url;
    };

    const get_filename = (download_task: DownloadTask) => {
      let file_suffix = null;
      if (download_task.download_type === DownloadType.all_scores) {
        file_suffix = "_all_scores.csv";
      } else if (
        download_task.download_type ===
        DownloadType.final_graded_submission_scores
      ) {
        file_suffix = "_final_graded_submission_scores.csv";
      } else if (
        download_task.download_type === DownloadType.all_submission_files
      ) {
        file_suffix = "_all_submission_files.zip";
      } else if (
        download_task.download_type ===
        DownloadType.final_graded_submission_files
      ) {
        file_suffix = "_final_graded_submission_files.zip";
      }
      return props.project.name + file_suffix;
    };

    const download_task_result = handle_global_errors_async(
      (download_task: DownloadTask) => {
        d_downloading_result_progress.value = null;
        return toggle(d_downloading_result, "value", async () => {
          const response = await HttpClient.get_instance().get_file(
            `/download_tasks/${download_task.pk}/result/`,
            {
              on_download_progress: (event: ProgressEvent) => {
                if (event.lengthComputable) {
                  d_downloading_result_progress.value =
                    100 * ((1.0 * event.loaded) / event.total);
                }
              },
            },
          );
          FileSaver.saveAs(
            new File([response.data], get_filename(download_task)),
          );
          d_downloading_result_progress.value = null;
        });
      },
    );

    void created();

    return {
      d_globals,
      d_loading,
      d_downloads,
      d_download_grades,
      d_include_staff,
      d_include_pending_extensions,
      d_final_graded_submissions_only,
      d_creating_download_task,
      d_downloading_result,
      d_downloading_result_progress,
      downloads_poller,
      format_datetime_short,
      load_download_tasks,
      create_download_task,
      get_create_task_url,
      get_filename,
      download_task_result,
      api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/loading.scss" as *;

* {
  box-sizing: border-box;
}

#download-grades-component {
  font-size: 0.875rem;
  padding: 0.875rem 0.5rem;
}

#download-options {
  padding: 0.625rem;
  padding-top: 0;
}

.download-option-label {
  font-weight: bold;
  font-size: 1rem;
  margin-bottom: 0.25rem;
  padding: 0;
}

.download-button {
  @extend .green-button;
}

.option-container {
  margin-bottom: 0.625rem;
}

#download-results-label {
  font-weight: bold;
  font-size: 1.25rem;
  padding: 0.625rem;
}

#download-table-labels,
.download-row {
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-content: center;
  width: 100%;
}

.download-row:hover {
  background-color: color.adjust($white-gray, $lightness: -5%);
}

$started-at-column-width: 30%;
$file-column-width: 50%;
$progress-column-width: 20%;

#started-at-header {
  padding: 0.625rem;
  width: $started-at-column-width;
  font-weight: bold;
}

#file-header {
  padding: 0.625rem;
  width: $file-column-width;
  font-weight: bold;
}

#progress-header {
  padding: 0.625rem;
  width: $progress-column-width;
  font-weight: bold;
}

.started-at {
  padding: 0.625rem;
  width: $started-at-column-width;
}

.file {
  padding: 0.625rem;
  width: $file-column-width;
}

.progress {
  padding: 0.625rem;
  width: $progress-column-width;
}

.file-name {
  color: color.adjust($ocean-blue, $lightness: -10%);
  word-break: break-word;
}

.file-name:hover {
  text-decoration: underline;
  cursor: pointer;
}

.even-row {
  background-color: $white-gray;
}
</style>
