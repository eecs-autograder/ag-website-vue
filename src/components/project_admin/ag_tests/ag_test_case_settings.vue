<template>
  <validated-form
    ref="ag_test_case_settings_form"
    autocomplete="off"
    spellcheck="false"
    @submit="save_ag_test_case_settings"
    @form_validity_changed="d_settings_form_is_valid = $event"
  >
    <div class="form-field-wrapper">
      <label class="label" for="case-settings-name"> Test name </label>
      <validated-input
        ref="name"
        input_id="case-settings-name"
        v-model="d_ag_test_case.name"
        :aria_required="true"
        :validators="[is_not_empty]"
      >
      </validated-input>
    </div>

    <div class="form-field-wrapper">
      <label class="label" for="case-settings-internal-admin-notes">
        Internal Admin Notes
      </label>
      <validated-input
        ref="internal_admin_notes"
        input_id="case-settings-internal-admin-notes"
        v-model="d_ag_test_case.internal_admin_notes"
        :num_rows="3"
        :validators="[]"
      >
      </validated-input>
    </div>

    <div class="form-field-wrapper">
      <label class="label" for="case-settings-staff-description">
        Staff-only description
      </label>
      <validated-input
        ref="staff_description"
        input_id="case-settings-staff-description"
        v-model="d_ag_test_case.staff_description"
        :num_rows="3"
        :validators="[]"
      >
      </validated-input>
    </div>

    <div class="form-field-wrapper">
      <label class="label" for="case-settings-student-description">
        Student-Facing Description
      </label>
      <validated-input
        ref="student_description"
        input_id="case-settings-student-description"
        v-model="d_ag_test_case.student_description"
        :num_rows="3"
        :validators="[]"
      >
      </validated-input>
    </div>

    <div ref="fdbk_panels">
      <AGTestCaseFdbkConfigPanel
        ref="normal"
        v-model="d_ag_test_case.normal_fdbk_config"
        :config_name="FeedbackConfigLabel.normal"
      >
        <template slot="header">
          <div class="config-name">
            {{ FeedbackConfigLabel.normal }}
            <tooltip width="large" placement="top">
              {{ FeedbackDescriptions.normal }}
            </tooltip>
          </div>
        </template>
      </AGTestCaseFdbkConfigPanel>

      <AGTestCaseFdbkConfigPanel
        ref="final_graded"
        v-model="d_ag_test_case.ultimate_submission_fdbk_config"
        :config_name="FeedbackConfigLabel.ultimate_submission"
      >
        <template slot="header">
          <div class="config-name">
            {{ FeedbackConfigLabel.ultimate_submission }}
            <tooltip width="large" placement="top">
              {{ FeedbackDescriptions.ultimate_submission }}
            </tooltip>
          </div>
        </template>
      </AGTestCaseFdbkConfigPanel>

      <AGTestCaseFdbkConfigPanel
        ref="past_limit"
        v-model="d_ag_test_case.past_limit_submission_fdbk_config"
        :config_name="FeedbackConfigLabel.past_limit"
      >
        <template slot="header">
          <div class="config-name">
            {{ FeedbackConfigLabel.past_limit }}
            <tooltip width="large" placement="top">
              {{ FeedbackDescriptions.past_limit }}
            </tooltip>
          </div>
        </template>
      </AGTestCaseFdbkConfigPanel>

      <AGTestCaseFdbkConfigPanel
        ref="student_lookup"
        v-model="d_ag_test_case.staff_viewer_fdbk_config"
        :config_name="FeedbackConfigLabel.staff_viewer"
      >
        <template slot="header">
          <div class="config-name">
            {{ FeedbackConfigLabel.staff_viewer }}
            <tooltip width="large" placement="top">
              {{ FeedbackDescriptions.staff_viewer }}
            </tooltip>
          </div>
        </template>
      </AGTestCaseFdbkConfigPanel>
    </div>

    <APIErrors ref="api_errors"></APIErrors>

    <div class="modal-button-footer">
      <button
        ref="save_button"
        class="save-button"
        type="submit"
        :disabled="!d_settings_form_is_valid || d_saving"
      >
        Save
      </button>
    </div>
  </validated-form>
</template>

<script lang="ts">
import { AGTestCase } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import AGTestCaseFdbkConfigPanel from "@/components/project_admin/ag_tests/ag_test_case_fdbk_config_panel.vue";
import {
  FeedbackConfigLabel,
  FeedbackDescriptions,
} from "@/components/project_admin/feedback_config_panel/feedback_config_utils";
import Tooltip from "@/components/tooltip.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput from "@/components/validated_input.vue";
import {
  new_handle_api_errors_async,
  new_make_error_handler_func,
} from "@/error_handling";
import { deep_copy } from "@/utils";
import { is_not_empty } from "@/validators";
import { PropType, Ref, ref, watch, defineComponent } from "vue";

export default defineComponent({
  name: "AGTestCaseSettings",
  components: {
    APIErrors,
    AGTestCaseFdbkConfigPanel,
    Tooltip,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    ag_test_case: {
      type: Object as PropType<AGTestCase>,
      required: true,
    },
  },
  setup(props) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_ag_test_case = ref(null) as Ref<AGTestCase | null>;

    const d_saving = ref(false);

    const d_settings_form_is_valid = ref(true);

    const on_test_case_change = (
      new_test_case: AGTestCase,
      old_test_case: AGTestCase,
    ) => {
      d_ag_test_case.value = deep_copy(new_test_case, AGTestCase);
    };

    const created = () => {
      d_ag_test_case.value = deep_copy(props.ag_test_case, AGTestCase);
    };

    const save_ag_test_case_settings = new_handle_api_errors_async(
      new_make_error_handler_func(api_errors),
    )(async () => {
      try {
        d_saving.value = true;
        api_errors.value?.clear();
        await d_ag_test_case.value!.save();
      } finally {
        d_saving.value = false;
      }
    });

    created();

    watch(() => props.ag_test_case, on_test_case_change);

    return {
      is_not_empty,
      FeedbackConfigLabel,
      FeedbackDescriptions,
      d_ag_test_case,
      d_saving,
      d_settings_form_is_valid,
      on_test_case_change,
      save_ag_test_case_settings,
      api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/button_styles.scss";
@import "@/styles/forms.scss";
</style>
