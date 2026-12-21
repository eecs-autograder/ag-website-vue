<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
  </div>
  <div v-else class="sandbox-images sidebar-container">
    <div class="sidebar-menu" role="region" aria-label="Sidebar">
      <div
        class="sidebar-header"
        :class="{ 'sidebar-header-closed': d_sidebar_collapsed }"
      >
        <span
          class="sidebar-collapse-button"
          role="button"
          aria-label="Toggle sidebar"
          aria-controls="sandbox-images-sidebar-content"
          :aria-expanded="!d_sidebar_collapsed"
          @click="d_sidebar_collapsed = !d_sidebar_collapsed"
          @keydown.enter="d_sidebar_collapsed = !d_sidebar_collapsed"
          @keydown.space="d_sidebar_collapsed = !d_sidebar_collapsed"
          tabindex="0"
        >
          <i class="fas fa-bars" aria-hidden="true"></i>
        </span>
        <template v-if="!d_sidebar_collapsed">
          <span class="sidebar-header-text">Sandbox Images</span>
          <button
            type="button"
            class="sidebar-new-button"
            data-testid="new_image_button"
            @click="show_new_image_build"
            :disabled="selected_image === null && selected_build_task === null"
          >
            <i class="fas fa-plus sidebar-plus" aria-hidden="true"></i> New
            Image
          </button>
        </template>
      </div>
      <div
        id="sandbox-images-sidebar-content"
        class="sidebar-content"
        v-show="!d_sidebar_collapsed"
      >
        <div class="sidebar-section-header">In Progress</div>
        <collapsible
          ref="in_progress_build_panel"
          v-for="build_task of in_progress_tasks"
          :key="`build${build_task.pk}`"
          :include_caret="false"
          :is_active="d_selected_build_task_pk === build_task.pk"
          @click="select_build_task(build_task)"
          @keydown.space.prevent="select_build_task(build_task)"
          @keydown.enter="select_build_task(build_task)"
        >
          <template v-slot:header_text>
            {{
              build_task.image === null
                ? "New Image"
                : build_task.image.display_name
            }}
            -
            {{ format_datetime_short(build_task.created_at) }}
          </template>
          <template v-slot:header_icons>
            <build-image-status-icon :status="build_task.status" class="icon" />
          </template>
        </collapsible>

        <div class="sidebar-section-spacing">
          <div class="sidebar-section-header">Images</div>

          <collapsible
            ref="image_panel"
            v-for="item of completed_tasks_by_image"
            :key="`image${item.image.pk}`"
            :stay_open="d_selected_image_pk !== item.image.pk"
            @click="select_image(item.image)"
            @keydown.space.prevent="select_image(item.image)"
            @keydown.enter="select_image(item.image)"
            :is_active="d_selected_image_pk === item.image.pk"
            :indentation_level="1"
          >
            <template v-slot:header_text>
              {{ item.image.display_name }}
            </template>
            <collapsible
              ref="image_build_history_panel"
              v-for="build_task of item.build_tasks"
              :key="`build${build_task.pk}`"
              :include_caret="false"
              :indentation_level="2"
              @click.stop="select_build_task(build_task)"
              @keydown.space.prevent.stop="select_build_task(build_task)"
              @keydown.enter.stop="select_build_task(build_task)"
              :is_active="d_selected_build_task_pk === build_task.pk"
              :always_show_icons="true"
            >
              <template v-slot:header_text>
                {{ format_datetime_short(build_task.created_at) }}
              </template>
              <template v-slot:header_icons>
                <build-image-status-icon
                  :status="build_task.status"
                  class="icon"
                />
              </template>
            </collapsible>
          </collapsible>
        </div>

        <div class="sidebar-section-spacing">
          <div class="sidebar-section-header">Full Build History</div>

          <collapsible
            ref="full_build_history_panel"
            v-for="build_task of full_build_history"
            :key="`build${build_task.pk}`"
            :include_caret="false"
            :is_active="d_selected_build_task_pk === build_task.pk"
            :always_show_icons="true"
            @click="select_build_task(build_task)"
            @keydown.space.prevent="select_build_task(build_task)"
            @keydown.enter="select_build_task(build_task)"
          >
            <template v-slot:header_text>
              {{
                build_task.image === null
                  ? "New Image"
                  : build_task.image.display_name
              }}
              -
              {{ format_datetime_short(build_task.created_at) }}
            </template>
            <template v-slot:header_icons>
              <build-image-status-icon
                :status="build_task.status"
                class="icon"
              />
            </template>
          </collapsible>
        </div>
      </div>
    </div>
    <div
      class="body"
      :class="{ 'body-closed': d_sidebar_collapsed }"
      role="region"
      aria-label="Sandbox image body"
    >
      <template v-if="selected_image !== null">
        <div class="edit-image-header"
          >Edit "{{ selected_image.display_name }}"</div
        >
        <validated-form
          @submit="save_selected_image_name"
          @form_validity_changed="d_image_name_is_valid = $event"
          ref="edit_image_form"
        >
          <label class="label">
            Image Name
            <validated-input
              ref="edit_image_name"
              v-model="d_edited_image_name"
              :aria_required="true"
              :validators="[is_not_empty]"
            />
          </label>

          <APIErrors ref="api_errors" />

          <div class="button-footer">
            <button
              type="submit"
              class="save-button"
              :disabled="!d_image_name_is_valid || d_saving_image_name"
            >
              Save
            </button>

            <div class="last-saved-timestamp" role="status">
              <template v-if="!d_saving_image_name">
                Last saved:
                {{ format_datetime_short(selected_image.last_modified) }}
              </template>
              <i
                v-else
                class="loading fa fa-spinner fa-pulse"
                role="img"
                aria-label="Saving"
              ></i>
            </div>
          </div>
        </validated-form>
      </template>

      <!-- If an image is selected or nothing is selected, we want to show
           the "build image" component. If an image is selected, it
           will rebuild the selected image. Otherwise, it will build
           a new image. -->
      <template v-if="selected_image !== null || selected_build_task === null">
        <div
          class="edit-image-header extra-space"
          v-if="selected_image !== null"
        >
          Rebuild "{{ selected_image.display_name }}"
        </div>
        <div v-else class="edit-image-header"> Build New Image </div>

        <build-sandbox-image
          ref="build_sandbox_image"
          :course="course"
          :sandbox_image="selected_image!"
          @new_build_task="
            d_build_tasks.push($event);
            select_build_task($event);
          "
        ></build-sandbox-image>
      </template>

      <build-image-task-detail
        ref="build_image_task_detail"
        v-if="selected_build_task !== null"
        :build_task="selected_build_task"
        :refresh_in_progress="d_loading_images_and_tasks"
        @refresh_images_and_build_tasks="load_images_and_build_tasks"
      />

      <div
        class="danger-zone-container"
        v-if="selected_image !== null"
        role="region"
        aria-label="Delete image"
      >
        <div class="danger-text">
          Delete "{{ selected_image.display_name }}"
        </div>
        <button
          class="delete-button"
          data-testid="show_delete_modal_button"
          type="button"
          @click="d_show_delete_image_modal = true"
        >
          Delete
        </button>

        <modal
          v-if="d_show_delete_image_modal"
          @close="d_show_delete_image_modal = false"
          ref="delete_image_modal"
          size="large"
          :click_outside_to_close="!d_deleting"
          :show_closing_x="!d_deleting"
          aria_labelledby="delete-image-modal-title"
          aria_describedby="delete-image-modal-description"
          initial_focus="#delete-image-modal-title"
        >
          <h2 id="delete-image-modal-title" class="modal-header" tabindex="-1"
            >Confirm Delete</h2
          >

          <div class="modal-body">
            <div id="delete-image-modal-description">
              Are you sure you want to delete the image
              <span class="item-to-delete">
                "{{ selected_image.display_name }}"
              </span>
              and its build history? <br /><br />
              Any test cases that rely on this image may have to be updated
              before they'll run correctly again.<br />
              THIS ACTION CANNOT BE UNDONE.
            </div>

            <APIErrors ref="delete_errors"></APIErrors>
            <div class="modal-button-footer">
              <button
                class="delete-button"
                data-testid="delete_image_button"
                :disabled="d_deleting"
                @click="delete_selected_image"
              >
                Delete
              </button>

              <button
                class="modal-cancel-button white-button"
                @click="d_show_delete_image_modal = false"
                :disabled="d_deleting"
              >
                Cancel
              </button>
            </div>
          </div>
        </modal>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {
  PropType,
  Ref,
  ref,
  computed,
  onBeforeUnmount,
  defineComponent,
} from "vue";
import {
  BuildImageStatus,
  BuildSandboxDockerImageTask,
  Course,
  ID,
  SandboxDockerImage,
} from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import CollapsibleContent from "@/components/CollapsibleContent.vue";
import FileUpload from "@/components/file_upload.vue";
import Modal from "@/components/modal.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput from "@/components/validated_input.vue";
import {
  handle_api_errors_async,
  handle_global_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { Poller } from "@/poller";
import { SafeMap } from "@/safe_map";
import {
  assert_not_null,
  deep_copy,
  format_datetime_short,
  toggle,
} from "@/utils";
import { is_not_empty } from "@/validators";
import BuildImageStatusIcon from "./build_image_status_icon.vue";
import BuildImageTaskDetail from "./build_image_task_detail.vue";
import BuildSandboxImage from "./build_sandbox_image.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";

interface BuildTasksForImage {
  image: SandboxDockerImage;
  build_tasks: BuildSandboxDockerImageTask[];
}

export default defineComponent({
  name: "SandboxImages",
  components: {
    APIErrors,
    BuildSandboxImage,
    BuildImageStatusIcon,
    BuildImageTaskDetail,
    Collapsible: CollapsibleContent,
    FileUpload,
    Modal,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    course: {
      type: Object as PropType<Course>,
      default: null,
    },
  },
  setup(props) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const delete_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_loading = ref(true);

    const d_sandbox_images = ref([]) as Ref<SandboxDockerImage[]>;

    const d_build_tasks = ref([]) as Ref<BuildSandboxDockerImageTask[]>;

    const d_selected_image_pk = ref<number | null>(null);

    const d_selected_build_task_pk = ref<number | null>(null);

    const image_poller = ref(null) as Ref<Poller | null>;

    const d_sidebar_collapsed = ref(false);

    const d_starting_build = ref(false);

    const d_edited_image_name = ref("");

    const d_saving_image_name = ref(false);

    const d_image_name_is_valid = ref(false);

    const d_show_delete_image_modal = ref(false);

    const d_deleting = ref(false);

    const d_loading_images_and_tasks = ref(false);

    const completed_tasks_by_image = computed((): BuildTasksForImage[] => {
      assert_not_null(d_sandbox_images.value);
      assert_not_null(d_build_tasks.value);
      const tasks_by_image_pk = new SafeMap<
        ID,
        BuildSandboxDockerImageTask[]
      >();
      for (const task of d_build_tasks.value) {
        if (task.image === null) {
          continue;
        }
        tasks_by_image_pk.get(task.image.pk, [], true).push(task);
      }
      const result: BuildTasksForImage[] = [];
      for (const image of d_sandbox_images.value) {
        result.push({
          image: image,
          build_tasks: tasks_by_image_pk.get(image.pk, []),
        });
      }
      return result;
    });

    const in_progress_tasks = computed(() => {
      return d_build_tasks.value.filter((task) => {
        return (
          task.status === BuildImageStatus.queued ||
          task.status === BuildImageStatus.in_progress
        );
      });
    });

    const full_build_history = computed(() => {
      return d_build_tasks.value.sort((first, second) => second.pk - first.pk);
    });

    const selected_image = computed(() => {
      if (d_selected_image_pk.value === null) {
        return null;
      }
      const image = d_sandbox_images.value.find(
        (item) => item.pk === d_selected_image_pk.value,
      );
      assert_not_null(image);
      return image;
    });

    const selected_build_task = computed(() => {
      if (d_selected_build_task_pk.value === null) {
        return null;
      }
      const task = d_build_tasks.value.find(
        (item) => item.pk === d_selected_build_task_pk.value,
      );
      assert_not_null(task);
      return task;
    });

    const created = async () => {
      await load_images_and_build_tasks();
      d_loading.value = false;
      image_poller.value = new Poller(() => load_images_and_build_tasks(), 30);
      // tslint:disable-next-line no-floating-promises
      void image_poller.value.start_after_delay();
    };

    onBeforeUnmount(() => {
      if (image_poller.value !== null) {
        image_poller.value.stop();
      }
    });

    const load_images_and_build_tasks = handle_global_errors_async(async () => {
      return toggle(d_loading_images_and_tasks, "value", async () => {
        [d_sandbox_images.value, d_build_tasks.value] = await Promise.all([
          await SandboxDockerImage.get_images(props.course?.pk ?? null),
          await BuildSandboxDockerImageTask.get_build_tasks(
            props.course?.pk ?? null,
          ),
        ]);
      });
    });

    const show_new_image_build = () => {
      d_selected_image_pk.value = null;
      d_selected_build_task_pk.value = null;
    };

    const select_image = (image: SandboxDockerImage) => {
      d_selected_image_pk.value = image.pk;
      d_selected_build_task_pk.value = null;
      d_edited_image_name.value = image.display_name;
    };

    const select_build_task = (build_task: BuildSandboxDockerImageTask) => {
      d_selected_build_task_pk.value = build_task.pk;
      d_selected_image_pk.value = null;
    };

    const save_selected_image_name = handle_api_errors_async(
      make_error_handler_func(api_errors),
    )(() => {
      assert_not_null(selected_image.value);
      const to_update = deep_copy(selected_image.value, SandboxDockerImage);
      to_update.display_name = d_edited_image_name.value;
      return toggle(d_saving_image_name, "value", async () => {
        await to_update.save();
        const index = d_sandbox_images.value.findIndex(
          (image) => image.pk === d_selected_image_pk.value,
        );
        d_sandbox_images.value[index] = to_update;
        d_sandbox_images.value.sort((first, second) =>
          first.display_name.localeCompare(second.display_name),
        );
      });
    });

    const delete_selected_image = handle_api_errors_async(
      make_error_handler_func(delete_errors),
    )(() => {
      return toggle(d_deleting, "value", async () => {
        assert_not_null(selected_image.value);
        await selected_image.value.delete();
        d_sandbox_images.value.splice(
          d_sandbox_images.value.findIndex(
            (image) => image.pk === d_selected_image_pk.value,
          ),
          1,
        );
        d_build_tasks.value = d_build_tasks.value.filter(
          (build_task) => build_task.image?.pk !== d_selected_image_pk.value,
        );
        d_selected_image_pk.value = null;
        d_show_delete_image_modal.value = false;
      });
    });

    void created();

    return {
      d_loading,
      d_sandbox_images,
      d_build_tasks,
      d_selected_image_pk,
      d_selected_build_task_pk,
      image_poller,
      d_sidebar_collapsed,
      d_starting_build,
      format_datetime_short,
      d_edited_image_name,
      d_saving_image_name,
      d_image_name_is_valid,
      is_not_empty,
      d_show_delete_image_modal,
      d_deleting,
      d_loading_images_and_tasks,
      completed_tasks_by_image,
      in_progress_tasks,
      full_build_history,
      selected_image,
      selected_build_task,
      load_images_and_build_tasks,
      show_new_image_build,
      select_image,
      select_build_task,
      save_selected_image_name,
      delete_selected_image,
      api_errors,
      delete_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/colors.scss" as *;
@use "@/styles/button_styles.scss" as *;
@use "@/styles/collapsible_sidebar.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/loading.scss" as *;
@use "@/styles/modal.scss" as *;
@use "@/styles/section_header.scss" as *;

$border-color: $gray-blue-1;

@include collapsible-sidebar(
  $sidebar-width: 300px,
  $sidebar-header-height: 2.5rem,
  $sidebar-header-font-size: 1rem,
  $background-color: white,
  $border-color: $border-color,
  $stretch: true
);

.sidebar-section-header {
  @include section-header(
    $line-color: $normal-text-color-2,
    $text-color: $normal-text-color-2
  );
  padding-left: 0.125rem;
  padding-right: 0.125rem;

  font-size: 1rem;
}

.sidebar-section-spacing {
  margin-top: 0.5rem;
}

.icon {
  padding: 0.375rem;
}

.body {
  padding: 0.5rem;
}

.edit-image-header {
  @include section_header(
    $line-color: color.adjust($ocean-blue, $lightness: 5%),
    $text-color: color.adjust($ocean-blue, $lightness: -5%)
  );
  font-size: 1.5rem;
  margin-bottom: 0.5rem;
}

.extra-space {
  margin-top: 1.5rem;
}

.button-footer {
  margin: 0.5rem 0;

  .save-button {
    padding: 0.25rem 0.625rem;
  }
}
</style>
