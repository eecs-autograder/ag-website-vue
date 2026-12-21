<template>
  <div class="edit-feedback">
    <div id="edit-feedback-toggle-zone" v-if="d_feedback_config !== null">
      <div class="non-advanced">
        <div class="checkbox-input-container">
          <label class="label">
            <input
              data-testid="suite_is_visible"
              type="checkbox"
              @change="$emit('update:modelValue', d_feedback_config)"
              class="checkbox"
              v-model="d_feedback_config.visible"
            />
            Suite is Visible
          </label>
        </div>

        <div class="checkbox-input-container">
          <label class="label">
            <input
              data-testid="show_student_description"
              type="checkbox"
              @change="$emit('update:modelValue', d_feedback_config)"
              class="checkbox"
              v-model="d_feedback_config.show_student_description"
            />
            Show Student-Facing Description
          </label>
        </div>
      </div>

      <collapsible-section section_id="advanced-test-suite-feedback-settings">
        <template #header> Advanced Settings </template>

        <template #body>
          <div class="checkbox-input-container">
            <label class="label">
              <input
                data-testid="show_individual_tests"
                type="checkbox"
                @change="$emit('update:modelValue', d_feedback_config)"
                class="checkbox"
                v-model="d_feedback_config.show_individual_tests"
              />
              Show Individual Tests
            </label>
          </div>

          <div class="checkbox-input-container">
            <label class="label">
              <input
                data-testid="show_setup_return_code"
                type="checkbox"
                @change="$emit('update:modelValue', d_feedback_config)"
                class="checkbox"
                v-model="d_feedback_config.show_setup_return_code"
              />
              Show Setup Return Code
            </label>
          </div>

          <div class="checkbox-input-container">
            <label class="label">
              <input
                data-testid="show_setup_timed_out"
                type="checkbox"
                @change="$emit('update:modelValue', d_feedback_config)"
                class="checkbox"
                v-model="d_feedback_config.show_setup_timed_out"
              />
              Show Setup Timed Out
            </label>
          </div>

          <div class="checkbox-input-container">
            <label class="label">
              <input
                data-testid="show_setup_stdout"
                type="checkbox"
                @change="$emit('update:modelValue', d_feedback_config)"
                class="checkbox"
                v-model="d_feedback_config.show_setup_stdout"
              />
              Show Setup Stdout
            </label>
          </div>

          <div class="checkbox-input-container">
            <label class="label">
              <input
                data-testid="show_setup_stderr"
                type="checkbox"
                @change="$emit('update:modelValue', d_feedback_config)"
                class="checkbox"
                v-model="d_feedback_config.show_setup_stderr"
              />
              Show Setup Stderr
            </label>
          </div>
        </template>
      </collapsible-section>
    </div>
  </div>
</template>

<script lang="ts">
import { AGTestSuiteFeedbackConfig } from "ag-client-typescript";
import CollapsibleSection from "@/components/CollapsibleSection.vue";
import Toggle from "@/components/toggle.vue";
import { PropType, Ref, ref, watch, defineComponent } from "vue";

export default defineComponent({
  name: "AGTestSuiteAdvancedFdbkSettings",
  components: {
    CollapsibleSection,
    Toggle,
  },
  props: {
    modelValue: {
      type: Object as PropType<AGTestSuiteFeedbackConfig | null>,
      required: true,
    },
  },
  emits: ["update:modelValue"],
  setup(props) {
    const d_feedback_config = ref(
      null,
    ) as Ref<AGTestSuiteFeedbackConfig | null>;

    const on_value_changed = (
      new_value: AGTestSuiteFeedbackConfig | null,
      old_value: AGTestSuiteFeedbackConfig | null,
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
@use "@/styles/forms.scss" as *;
@use "../feedback_config_panel/feedback_config_panel.scss" as *;

.non-advanced .checkbox-input-container {
  margin: 0;
  padding: 0.25rem 0 0.625rem;
}
</style>
