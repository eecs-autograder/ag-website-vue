<template>
  <div
    v-show="d_feedback_config !== null"
    class="ag-test-command-advanced-fdbk"
  >
    <template v-if="d_feedback_config !== null">
      <div
        class="checkbox-input-container"
        v-if="
          ag_test_case.ag_test_commands.length > 1 || !d_feedback_config.visible
        "
      >
        <label class="label">
          <input
            data-testid="cmd_is_visible"
            type="checkbox"
            @change="$emit('update:modelValue', d_feedback_config)"
            class="checkbox"
            v-model="d_feedback_config.visible"
          />
          Command is Visible
        </label>
      </div>

      <div class="checkbox-input-container">
        <label class="checkbox-label">
          <input
            data-testid="show_student_description"
            type="checkbox"
            class="checkbox"
            @change="$emit('update:modelValue', d_feedback_config)"
            v-model="d_feedback_config.show_student_description"
          />
          Show Student-Facing Descriptions
        </label>
      </div>

      <collapsible-section section_id="advanced-test-command-feedback-settings">
        <template #header> Advanced Settings </template>
        <template #body>
          <div class="form-field-wrapper">
            <label class="label">
              Return Code Correctness<br />
              <select
                data-testid="return_code_fdbk_level"
                @change="$emit('update:modelValue', d_feedback_config)"
                v-model="d_feedback_config.return_code_fdbk_level"
                class="select"
              >
                <option :value="ValueFeedbackLevel.no_feedback"> Hide </option>
                <option :value="ValueFeedbackLevel.correct_or_incorrect">
                  Correct/Incorrect
                </option>
                <option :value="ValueFeedbackLevel.expected_and_actual">
                  Expected and actual
                </option>
              </select>
            </label>
          </div>

          <div class="form-field-wrapper">
            <label class="label">
              Stdout Correctness<br />
              <select
                data-testid="stdout_fdbk_level"
                @change="$emit('update:modelValue', d_feedback_config)"
                v-model="d_feedback_config.stdout_fdbk_level"
                class="select"
              >
                <option :value="ValueFeedbackLevel.no_feedback"> Hide </option>
                <option :value="ValueFeedbackLevel.correct_or_incorrect">
                  Correct/Incorrect
                </option>
                <option :value="ValueFeedbackLevel.expected_and_actual">
                  Full diff
                </option>
              </select>
            </label>
          </div>

          <div class="form-field-wrapper">
            <label class="label">
              Stderr Correctness
              <br />
              <select
                data-testid="stderr_fdbk_level"
                @change="$emit('update:modelValue', d_feedback_config)"
                v-model="d_feedback_config.stderr_fdbk_level"
                class="select"
              >
                <option :value="ValueFeedbackLevel.no_feedback"> Hide </option>
                <option :value="ValueFeedbackLevel.correct_or_incorrect">
                  Correct/Incorrect
                </option>
                <option :value="ValueFeedbackLevel.expected_and_actual">
                  Full diff
                </option>
              </select>
            </label>
          </div>
          <div class="checkbox-input-container">
            <label class="checkbox-label">
              <input
                data-testid="show_points"
                type="checkbox"
                class="checkbox"
                @change="$emit('update:modelValue', d_feedback_config)"
                v-model="d_feedback_config.show_points"
              />
              Show Points
            </label>
          </div>

          <div class="checkbox-input-container">
            <label class="checkbox-label">
              <input
                data-testid="show_actual_return_code"
                type="checkbox"
                class="checkbox"
                @change="$emit('update:modelValue', d_feedback_config)"
                v-model="d_feedback_config.show_actual_return_code"
              />
              Show Actual Return Code
            </label>
          </div>

          <div class="checkbox-input-container">
            <label class="checkbox-label">
              <input
                data-testid="show_actual_stdout"
                type="checkbox"
                @change="$emit('update:modelValue', d_feedback_config)"
                class="checkbox"
                v-model="d_feedback_config.show_actual_stdout"
              />
              Show Actual Stdout
            </label>
          </div>

          <div class="checkbox-input-container">
            <label class="checkbox-label">
              <input
                data-testid="show_actual_stderr"
                type="checkbox"
                @change="$emit('update:modelValue', d_feedback_config)"
                class="checkbox"
                v-model="d_feedback_config.show_actual_stderr"
              />
              Show Actual Stderr
            </label>
          </div>

          <div class="checkbox-input-container">
            <label class="checkbox-label">
              <input
                data-testid="show_whether_timed_out"
                type="checkbox"
                class="checkbox"
                @change="$emit('update:modelValue', d_feedback_config)"
                v-model="d_feedback_config.show_whether_timed_out"
              />
              Show Whether Timed Out
            </label>
          </div>
        </template>
      </collapsible-section>
    </template>
  </div>
</template>

<script lang="ts">
import {
  AGTestCase,
  AGTestCommandFeedbackConfig,
  ValueFeedbackLevel,
} from "ag-client-typescript";
import CollapsibleSection from "@/components/CollapsibleSection.vue";
import Toggle from "@/components/toggle.vue";
import { PropType, Ref, ref, watch, defineComponent } from "vue";

export default defineComponent({
  name: "AGTestCommandAdvancedFdbkSettings",
  components: {
    CollapsibleSection,
    Toggle,
  },
  props: {
    modelValue: {
      type: Object as PropType<AGTestCommandFeedbackConfig | null>,
      default: null,
    },
    ag_test_case: {
      type: Object as PropType<AGTestCase>,
      required: true,
    },
  },
  emits: ["update:modelValue"],
  setup(props) {
    const d_feedback_config = ref(
      null,
    ) as Ref<AGTestCommandFeedbackConfig | null>;

    const on_value_changed = (
      new_value: AGTestCommandFeedbackConfig | null,
      old_value: AGTestCommandFeedbackConfig | null,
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
      ValueFeedbackLevel,
      on_value_changed,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/forms.scss" as *;
@use "../feedback_config_panel/feedback_config_panel.scss" as *;

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

.checkbox-input-container:first-child {
  margin-top: 0.25rem;
}

.checkbox-input-container:last-child {
  margin-bottom: 0.25rem;
}
</style>
