<template>
  <div class="edit-feedback">
    <div id="edit-feedback-toggle-zone" v-if="d_feedback_config !== null">
      <div class="non-advanced">
        <div class="checkbox-input-container">
          <label class="label">
            <input
              data-testid="suite_is_visible"
              type="checkbox"
              @change="$emit('input', d_feedback_config)"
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
              @change="$emit('input', d_feedback_config)"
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
                @change="$emit('input', d_feedback_config)"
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
                @change="$emit('input', d_feedback_config)"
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
                @change="$emit('input', d_feedback_config)"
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
                @change="$emit('input', d_feedback_config)"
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
                @change="$emit('input', d_feedback_config)"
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
import { Component, Prop, Vue, Watch } from "vue-property-decorator";

import { AGTestSuiteFeedbackConfig } from "ag-client-typescript";

import CollapsibleSection from "@/components/CollapsibleSection.vue";
import Toggle from "@/components/toggle.vue";

@Component({
  components: {
    CollapsibleSection,
    Toggle,
  },
})
export default class AGTestSuiteAdvancedFdbkSettings extends Vue {
  @Prop({ required: true, type: Object })
  value!: AGTestSuiteFeedbackConfig | null;

  d_feedback_config: AGTestSuiteFeedbackConfig | null = null;

  @Watch("value")
  on_value_changed(
    new_value: AGTestSuiteFeedbackConfig,
    old_value: AGTestSuiteFeedbackConfig,
  ) {
    this.d_feedback_config = JSON.parse(JSON.stringify(new_value));
  }

  created() {
    this.d_feedback_config = JSON.parse(JSON.stringify(this.value));
  }
}
</script>

<style scoped lang="scss">
@import "@/styles/forms.scss";

@import "../feedback_config_panel/feedback_config_panel.scss";

.non-advanced .checkbox-input-container {
  margin: 0;
  padding: 0.25rem 0 0.625rem;
}
</style>
