<template>
  <feedback-config-panel
    :modelValue="d_feedback_config as unknown as FeedbackConfigType"
    @update:modelValue="d_feedback_config = $event as AGTestCaseFeedbackConfig"
  >
    <template v-slot:header>
      <slot name="header"></slot>
    </template>

    <template v-slot:settings>
      <div class="checkbox-input-container">
        <label class="label">
          <input
            data-testid="is_visible"
            type="checkbox"
            @change="$emit('update:modelValue', d_feedback_config)"
            class="checkbox"
            v-model="d_feedback_config!.visible"
          />
          Test is Visible
        </label>
      </div>

      <div class="checkbox-input-container">
        <label class="label">
          <input
            data-testid="show_student_description"
            type="checkbox"
            @change="$emit('update:modelValue', d_feedback_config)"
            class="checkbox"
            v-model="d_feedback_config!.show_student_description"
          />
          Show Student-Facing Description
        </label>
      </div>

      <div class="checkbox-input-container">
        <label class="label">
          <input
            data-testid="show_individual_commands"
            type="checkbox"
            @change="$emit('update:modelValue', d_feedback_config)"
            class="checkbox"
            v-model="d_feedback_config!.show_individual_commands"
          />
          Show Individual Commands
        </label>
      </div>
    </template>
  </feedback-config-panel>
</template>

<script lang="ts">
import { AGTestCaseFeedbackConfig } from "ag-client-typescript";
import FeedbackConfigPanel, {
  FeedbackConfigType,
} from "../feedback_config_panel/feedback_config_panel.vue";
import { PropType, Ref, ref, watch, defineComponent } from "vue";

export default defineComponent({
  name: "AGTestCaseFdbkConfigPanel",
  components: {
    FeedbackConfigPanel,
  },
  props: {
    modelValue: {
      type: Object as PropType<AGTestCaseFeedbackConfig>,
      required: true,
    },
  },
  emits: ["update:modelValue"],
  setup(props) {
    const d_feedback_config = ref(null) as Ref<AGTestCaseFeedbackConfig | null>;

    const on_value_changed = (
      new_value: AGTestCaseFeedbackConfig,
      old_value: AGTestCaseFeedbackConfig,
    ) => {
      d_feedback_config.value = JSON.parse(JSON.stringify(new_value));
    };

    const created = () => {
      d_feedback_config.value = JSON.parse(JSON.stringify(props.modelValue));
    };

    created();

    watch(() => props.modelValue, on_value_changed);

    return {
      d_feedback_config,
      on_value_changed,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;

* {
  box-sizing: border-box;
}

.checkbox-input-container {
  margin: 0;
  padding: 0.25rem 0;
}

.checkbox-input-container:first-child {
  padding-top: 0;
}

.checkbox-input-container:last-child {
  padding-bottom: 0;
}
</style>
