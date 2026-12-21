<template>
  <div class="file-panel" ref="file_panel">
    <button
      class="panel unstyled-button"
      tabindex="0"
      @click="toggle_open"
      :aria-controls="`file-panel-${component_uid}`"
      :aria-expanded="d_is_open"
    >
      <i
        class="fas"
        :class="d_is_open ? 'fa-chevron-down' : 'fa-chevron-right'"
        aria-hidden="true"
      ></i>
      <span class="filename">{{ filename }}</span>
    </button>
    <div :id="`file-panel-${component_uid}`" class="body" v-show="d_is_open">
      <view-file
        v-if="d_content !== null"
        :filename="filename"
        :file_contents="d_content"
        :progress="d_progress"
        :handgrading_result="handgrading_result"
        :enable_custom_comments="enable_custom_comments"
        :readonly_handgrading_results="readonly_handgrading_results"
        :is_code_file="true"
      ></view-file>
    </div>
  </div>
</template>

<script lang="ts">
import { HandgradingResult } from "ag-client-typescript";
import ViewFile from "@/components/view_file/view_file.vue";
import { generate_uid } from "@/utils";
import { PropType, Ref, ref, computed, nextTick, defineComponent } from "vue";

export default defineComponent({
  name: "FilePanel",
  components: {
    ViewFile,
  },
  props: {
    handgrading_result: {
      type: Object as PropType<HandgradingResult>,
      required: true,
    },
    filename: {
      type: String,
      required: true,
    },
    enable_custom_comments: {
      type: Boolean,
      required: true,
    },
    readonly_handgrading_results: {
      type: Boolean,
      required: true,
    },
  },
  setup(props) {
    const file_panel = ref(null) as Ref<HTMLElement | null>;

    const d_is_open = ref(false);

    const d_content = ref(null) as Ref<Promise<string> | null>;

    const d_progress = ref<number | null>(null);

    const component_uid = computed(() => {
      return generate_uid();
    });

    const toggle_open = () => {
      const top = (<HTMLElement>file_panel.value).getBoundingClientRect().top;
      d_progress.value = null;
      d_is_open.value = !d_is_open.value;
      if (d_content.value === null) {
        d_content.value = HandgradingResult.get_file_from_handgrading_result(
          props.handgrading_result.group,
          props.filename,
          (event: ProgressEvent) => {
            if (event.lengthComputable) {
              d_progress.value = 100 * ((1.0 * event.loaded) / event.total);
            }
          },
        );
      }

      // This prevents any open files below this one from being pushed
      // into the top of the viewport due to the size change of the parent.
      // istanbul ignore next
      if (!d_is_open.value && top < 0) {
        void nextTick(() => {
          (<HTMLElement>file_panel.value).scrollIntoView();
        });
      }
    };

    return {
      d_is_open,
      d_content,
      d_progress,
      component_uid,
      toggle_open,
      file_panel,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;
@use "@/styles/button_styles.scss" as *;

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.file-panel {
  $margin: 0.375rem;

  margin: $margin;
  $border-color: $pebble-dark;

  .panel {
    width: 100%;

    position: sticky;
    top: 0;
    z-index: 1;

    display: flex;
    padding: 0.5rem;
    cursor: pointer;

    background-color: $white-gray;
    border: 1px solid $border-color;

    margin-top: $margin;

    .filename {
      font-weight: bold;
      padding-left: 0.375rem;
    }
  }

  .body {
    border: 1px solid $border-color;
    border-top: none;
  }
}
</style>
