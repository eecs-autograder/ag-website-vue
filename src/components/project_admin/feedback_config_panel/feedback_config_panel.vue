<template>
  <div class="section-box">
    <div class="header">
      <div class="header-text">
        <slot name="header"></slot>
      </div>

      <div
        :style="{ visibility: is_enabled ? 'visible' : 'hidden' }"
        class="preset-selection-container"
        data-testid="preset_selection"
      >
        <span class="preset-label">Preset:</span>
        <select
          class="select"
          aria-label="Feedback preset"
          v-model="d_selected_preset_name"
          @change="change_preset"
        >
          <option hidden>Custom</option>
          <option
            v-for="(preset_name, index) of preset_names"
            :key="index"
            :value="preset_name"
          >
            {{ preset_name }}
          </option>
        </select>
      </div>
    </div>

    <div class="body">
      <slot name="settings"> </slot>
    </div>
  </div>
</template>

<script lang="ts">
import {
  AGTestCommandFeedbackConfig,
  AGTestSuiteFeedbackConfig,
} from "ag-client-typescript";
import {
  AGTestCommandFeedbackPreset,
  AGTestSuiteFeedbackPreset,
  MutationTestSuiteFeedbackPreset,
} from "@/components/project_admin/feedback_config_panel/feedback_config_utils";
import { SafeMap } from "@/safe_map";
import { safe_assign } from "@/utils";
import { PropType, Ref, ref, computed, watch, defineComponent } from "vue";

export type FeedbackPresetType =
  | MutationTestSuiteFeedbackPreset
  | AGTestCommandFeedbackPreset
  | AGTestSuiteFeedbackPreset;

export type FeedbackConfigType =
  | AGTestCommandFeedbackConfig
  | AGTestSuiteFeedbackConfig
  | MutationTestSuiteFeedbackPreset
  | null;

export default defineComponent({
  name: "FeedbackConfigPanel",
  props: {
    preset_options: {
      type: Object as PropType<SafeMap<string, FeedbackPresetType> | null>,
      default: null,
    },
    modelValue: {
      type: Object as PropType<FeedbackConfigType | null>,
      default: null,
    },
  },
  emits: ["update:modelValue"],
  setup(props, { emit }) {
    const d_configuration = ref(null) as Ref<FeedbackConfigType | null>;

    const preset_names = ref([]) as Ref<string[]>;

    const d_selected_preset_name = ref<string>("Custom");

    const selected_preset_name = computed(() => {
      return d_selected_preset_name.value;
    });

    const is_enabled = computed(() => {
      return d_configuration.value !== null && preset_names.value.length !== 0;
    });

    const on_value_changed = (
      new_value: FeedbackConfigType | null,
      old_value: FeedbackConfigType | null,
    ) => {
      set_d_configuration(new_value);
    };

    const created = () => {
      if (props.preset_options !== null) {
        for (const [preset_label, preset_settings] of props.preset_options) {
          preset_names.value.push(preset_label);
        }
      }
      set_d_configuration(props.modelValue);
    };

    const set_d_configuration = (feedback_config: FeedbackConfigType) => {
      d_configuration.value = JSON.parse(JSON.stringify(feedback_config));
      d_selected_preset_name.value = detect_current_preset();
    };

    const detect_current_preset = (): string => {
      if (props.preset_options === null) {
        return "";
      }
      for (const [label, preset] of props.preset_options) {
        if (config_matches_preset(d_configuration.value, preset)) {
          return label;
        }
      }
      return "Custom";
    };

    const config_matches_preset = (
      config: FeedbackConfigType,
      preset: FeedbackPresetType,
    ) => {
      if (config === null) {
        return false;
      }

      // We have to use the keys of preset because they do not have the "visible"
      // option that the config has.
      for (const key of Object.keys(preset)) {
        // @ts-expect-error: we index with string keys
        if (config[key] !== preset[key]) {
          return false;
        }
      }
      return true;
    };

    const change_preset = () => {
      console.assert(d_selected_preset_name.value !== "Custom");
      const updated_config = JSON.parse(JSON.stringify(d_configuration.value));
      safe_assign(
        updated_config,
        props.preset_options!.get(d_selected_preset_name.value),
      );
      emit("update:modelValue", updated_config);
    };

    created();

    watch(() => props.modelValue, on_value_changed, {
      deep: true,
    });

    return {
      d_configuration,
      preset_names,
      d_selected_preset_name,
      selected_preset_name,
      is_enabled,
      on_value_changed,
      set_d_configuration,
      detect_current_preset,
      config_matches_preset,
      change_preset,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/forms.scss" as *;
@use "@/styles/section_box.scss" as *;

.preset-selection-container {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.preset-label {
  margin-right: 0.375rem;

  display: none;
  @media only screen and (min-width: 500px) {
    display: block;
  }
}
</style>
