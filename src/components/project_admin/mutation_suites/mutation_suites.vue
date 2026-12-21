<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
  </div>
  <div v-else id="mutation-test-suites-component" class="scroll-container">
    <div class="sidebar-container">
      <div
        id="mutation-test-suite-sidebar"
        class="sidebar-menu"
        aria-label="Mutation test suites"
      >
        <div
          id="sidebar-header"
          class="sidebar-header"
          :class="{ 'sidebar-header-closed': d_collapsed }"
        >
          <button
            type="button"
            class="unstyled-button sidebar-collapse-button"
            :aria-label="`${d_collapsed ? 'Open' : 'Close'} mutation test suites sidebar`"
            :aria-expanded="!d_collapsed"
            aria-controls="mutation-suite-sidebar-content"
            @click="d_collapsed = !d_collapsed"
          >
            <i class="fas fa-bars" aria-hidden="true"></i>
          </button>
          <template v-if="!d_collapsed">
            <div class="sidebar-header-text"> Suites </div>
            <button
              type="button"
              id="add-mutation-test-suite-button"
              class="sidebar-new-button"
              @click="open_new_mutation_test_suite_modal"
            >
              <i class="fas fa-plus sidebar-plus" aria-hidden="true"></i> Add
              Suite
            </button>
          </template>
        </div>

        <div
          class="sidebar-content"
          id="mutation-suite-sidebar-content"
          v-show="!d_collapsed"
        >
          <draggable
            ref="mutation_test_suite_order"
            v-model="d_mutation_test_suites"
            @start="d_pre_drag_suite_order = d_mutation_test_suites.slice()"
            @change="
              suite_order_syncer.schedule(
                d_mutation_test_suites,
                d_pre_drag_suite_order,
              )
            "
            @end="$event.item.style.transform = 'none'"
            handle=".handle"
            item-key="pk"
          >
            <template
              #item="{ element: mutation_test_suite, index: suite_index }"
            >
              <div
                class="mutation-test-suite-panel panel level-1"
                :class="{
                  active:
                    d_active_mutation_test_suite !== null &&
                    d_active_mutation_test_suite.pk === mutation_test_suite.pk,
                }"
              >
                <button
                  type="button"
                  class="unstyled-button panel-toggle"
                  @click="set_active_mutation_test_suite(mutation_test_suite)"
                >
                  <div class="text">{{ mutation_test_suite.name }}</div>
                </button>
                <div class="icons">
                  <i
                    class="icon handle fas fa-arrows-alt"
                    aria-hidden="true"
                  ></i>
                  <MoveButtons
                    :index="suite_index"
                    :count="d_mutation_test_suites.length"
                    @move_up="move_mutation_test_suite(suite_index, -1)"
                    @move_down="move_mutation_test_suite(suite_index, 1)"
                  />
                </div>
              </div>
            </template>
          </draggable>
        </div>
      </div>

      <div
        class="body"
        :class="{ 'body-closed': d_collapsed }"
        :role="d_active_mutation_test_suite !== null ? 'region' : undefined"
        :aria-label="
          d_active_mutation_test_suite !== null ? 'Suite settings' : undefined
        "
      >
        <div v-if="d_active_mutation_test_suite !== null">
          <validated-form
            id="mutation-test-suite-form"
            autocomplete="off"
            spellcheck="false"
            @submit="save_mutation_test_suite"
            @form_validity_changed="d_settings_form_is_valid = $event"
          >
            <suite-settings
              :suite="d_active_mutation_test_suite"
              :project="project"
              :docker_images="d_docker_images"
              @field_change="
                Object.assign(d_active_mutation_test_suite, $event)
              "
            >
            </suite-settings>

            <fieldset class="fieldset">
              <legend class="legend"> Buggy Implementations </legend>
              <buggy-implementations
                ref="buggy_implementations"
                v-model="d_active_mutation_test_suite"
              >
              </buggy-implementations>
            </fieldset>

            <fieldset class="fieldset">
              <legend class="legend"> Commands </legend>
              <mutation-commands
                ref="mutation_commands"
                v-model="d_active_mutation_test_suite"
              >
              </mutation-commands>
            </fieldset>

            <fieldset class="fieldset">
              <legend class="legend"> Feedback Settings </legend>
              <div id="config-panels-container">
                <feedback-config-panel
                  ref="normal_config_panel"
                  v-model="d_active_mutation_test_suite.normal_fdbk_config"
                  :preset_options="fdbk_presets"
                >
                  <template #header>
                    <div class="config-name">
                      {{ FeedbackConfigLabel.normal }}
                      <tooltip width="large" placement="top">
                        {{ FeedbackDescriptions.normal }}
                      </tooltip>
                    </div>
                  </template>
                  <template #settings>
                    <MutationTestSuiteAdvancedFdbkSettings
                      ref="normal_edit_feedback_settings"
                      v-model="d_active_mutation_test_suite.normal_fdbk_config"
                      :config_name="FeedbackConfigLabel.normal"
                    >
                    </MutationTestSuiteAdvancedFdbkSettings>
                  </template>
                </feedback-config-panel>

                <feedback-config-panel
                  ref="final_graded_config_panel"
                  v-model="
                    d_active_mutation_test_suite.ultimate_submission_fdbk_config
                  "
                  :preset_options="fdbk_presets"
                >
                  <template #header>
                    {{ FeedbackConfigLabel.ultimate_submission }}
                    <tooltip width="large" placement="top">
                      {{ FeedbackDescriptions.ultimate_submission }}
                    </tooltip>
                  </template>
                  <template #settings>
                    <MutationTestSuiteAdvancedFdbkSettings
                      ref="final_graded_edit_feedback_settings"
                      v-model="
                        d_active_mutation_test_suite.ultimate_submission_fdbk_config
                      "
                      :config_name="FeedbackConfigLabel.ultimate_submission"
                    >
                    </MutationTestSuiteAdvancedFdbkSettings>
                  </template>
                </feedback-config-panel>

                <feedback-config-panel
                  ref="past_limit_config_panel"
                  v-model="
                    d_active_mutation_test_suite.past_limit_submission_fdbk_config
                  "
                  :preset_options="fdbk_presets"
                >
                  <template #header>
                    {{ FeedbackConfigLabel.past_limit }}
                    <tooltip width="large" placement="top">
                      {{ FeedbackDescriptions.past_limit }}
                    </tooltip>
                  </template>
                  <template #settings>
                    <MutationTestSuiteAdvancedFdbkSettings
                      ref="past_limit_edit_feedback_settings"
                      v-model="
                        d_active_mutation_test_suite.past_limit_submission_fdbk_config
                      "
                      :config_name="FeedbackConfigLabel.past_limit"
                    >
                    </MutationTestSuiteAdvancedFdbkSettings>
                  </template>
                </feedback-config-panel>

                <feedback-config-panel
                  ref="student_lookup_config_panel"
                  v-model="
                    d_active_mutation_test_suite.staff_viewer_fdbk_config
                  "
                  :preset_options="fdbk_presets"
                >
                  <template #header>
                    {{ FeedbackConfigLabel.staff_viewer }}
                    <tooltip width="large" placement="top">
                      {{ FeedbackDescriptions.staff_viewer }}
                    </tooltip>
                  </template>
                  <template #settings>
                    <MutationTestSuiteAdvancedFdbkSettings
                      ref="student_lookup_edit_feedback_settings"
                      v-model="
                        d_active_mutation_test_suite.staff_viewer_fdbk_config
                      "
                      :config_name="FeedbackConfigLabel.staff_viewer"
                    >
                    </MutationTestSuiteAdvancedFdbkSettings>
                  </template>
                </feedback-config-panel>
              </div>

              <APIErrors
                ref="save_errors"
                @num_errors_changed="d_num_save_api_errors = $event"
              />
              <div class="button-footer">
                <button
                  type="submit"
                  class="save-button"
                  id="save-mutation-test-suite-button"
                  :disabled="!d_settings_form_is_valid || d_saving"
                  >Save</button
                >

                <button
                  type="submit"
                  class="sticky-save-button"
                  aria-label="Save"
                  :disabled="!d_settings_form_is_valid || d_saving"
                >
                  <i
                    v-if="d_num_save_api_errors === 0"
                    class="far fa-save"
                    aria-hidden="true"
                  ></i>
                  <i
                    v-else
                    class="fas fa-exclamation-triangle"
                    aria-hidden="true"
                  ></i>
                </button>

                <last-saved
                  :last_modified="d_active_mutation_test_suite.last_modified"
                  :saving="d_saving"
                >
                </last-saved>
              </div>
            </fieldset>
          </validated-form>

          <!-------------------- Danger Zone --------------------------->
          <div
            class="danger-zone-container"
            role="region"
            aria-label="Delete suite"
          >
            <div class="danger-text">
              Delete Test Suite:
              <span>{{ d_active_mutation_test_suite.name }}</span>
            </div>
            <button
              class="delete-mutation-test-suite-button delete-button"
              type="button"
              @click="d_show_delete_mutation_test_suite_modal = true"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>

    <modal
      v-if="d_show_delete_mutation_test_suite_modal"
      @close="d_show_delete_mutation_test_suite_modal = false"
      ref="delete_mutation_test_suite_modal"
      size="large"
      click_outside_to_close
      aria_labelledby="delete-mutation-suite-modal-title"
      aria_describedby="delete-mutation-suite-modal-description"
      initial_focus="#delete-mutation-suite-modal-title"
    >
      <h2
        id="delete-mutation-suite-modal-title"
        class="modal-header"
        tabindex="-1"
        >Confirm Delete</h2
      >
      <div class="modal-body" v-if="d_active_mutation_test_suite !== null">
        <div id="delete-mutation-suite-modal-description" class="modal-message">
          Are you sure you want to delete the suite:
          <span class="item-to-delete">{{
            d_active_mutation_test_suite.name
          }}</span>? <br /><br />
          This will delete all associated test cases and run results. <br />
          <b>THIS ACTION CANNOT BE UNDONE.</b>
        </div>

        <APIErrors ref="delete_errors"></APIErrors>
        <div class="modal-button-footer">
          <button
            class="modal-delete-button red-button"
            :disabled="d_deleting"
            @click="delete_mutation_test_suite()"
          >
            Delete
          </button>

          <button
            class="modal-cancel-button white-button"
            @click="d_show_delete_mutation_test_suite_modal = false"
          >
            Cancel
          </button>
        </div>
      </div>
    </modal>

    <modal
      v-if="d_show_new_mutation_test_suite_modal"
      @close="d_show_new_mutation_test_suite_modal = false"
      ref="new_mutation_test_suite_modal"
      click_outside_to_close
      aria_label="New suite"
      size="medium"
    >
      <div class="modal-header"> New Suite </div>
      <div class="modal-body">
        <validated-form
          id="create-mutation-test-suite-form"
          autocomplete="off"
          spellcheck="false"
          @submit="add_mutation_test_suite"
          @form_validity_changed="
            d_add_mutation_test_suite_form_is_valid = $event
          "
        >
          <div class="mutation-test-suite-name-container">
            <label class="label" for="new-mutation-test-suite-name">
              Suite name
            </label>
            <validated-input
              ref="new_mutation_test_suite_name"
              input_id="new-mutation-test-suite-name"
              v-model="d_new_mutation_test_suite_name"
              :aria_required="true"
              :validators="[is_not_empty]"
            >
            </validated-input>
          </div>

          <APIErrors ref="create_errors"></APIErrors>
          <div class="modal-button-footer">
            <button
              class="modal-create-suite-button green-button"
              :disabled="
                !d_add_mutation_test_suite_form_is_valid || d_adding_suite
              "
            >
              Add Suite
            </button>
          </div>
        </validated-form>
      </div>
    </modal>
  </div>
</template>

<script lang="ts">
import Draggable from "vuedraggable";
import {
  BugsExposedFeedbackLevel,
  ExpectedStudentFile,
  InstructorFile,
  MutationTestSuite,
  Project,
  SandboxDockerImage,
} from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import LastSaved from "@/components/last_saved.vue";
import Modal from "@/components/modal.vue";
import MoveButtons from "@/components/MoveButtons.vue";
import {
  FeedbackConfigLabel,
  FeedbackDescriptions,
  MutationTestSuiteFeedbackPreset,
} from "@/components/project_admin/feedback_config_panel/feedback_config_utils";
import BuggyImplementations from "@/components/project_admin/mutation_suites/buggy_implementations.vue";
import MutationCommand from "@/components/project_admin/mutation_suites/mutation_command.vue";
import MutationCommands from "@/components/project_admin/mutation_suites/mutation_commands.vue";
import MutationTestSuiteAdvancedFdbkSettings from "@/components/project_admin/mutation_suites/mutation_test_suite_advanced_fdbk_settings.vue";
import SuiteSettings from "@/components/project_admin/suite_settings.vue";
import Tooltip from "@/components/tooltip.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
} from "@/components/validated_input.vue";
import {
  GlobalErrorsSubject,
  handle_api_errors_async,
  handle_global_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { OrderSyncer } from "@/order_syncer";
import { SafeMap } from "@/safe_map";
import { deep_copy, format_datetime, toggle } from "@/utils";
import { is_not_empty } from "@/validators";
import FeedbackConfigPanel from "../feedback_config_panel/feedback_config_panel.vue";
import {
  PropType,
  Ref,
  ref,
  onBeforeUnmount,
  nextTick,
  defineComponent,
} from "vue";

export default defineComponent({
  name: "MutationSuites",
  components: {
    APIErrors,
    BuggyImplementations,
    Draggable,
    FeedbackConfigPanel,
    LastSaved,
    Modal,
    MoveButtons,
    MutationCommand,
    MutationCommands,
    MutationTestSuiteAdvancedFdbkSettings,
    SuiteSettings,
    Tooltip,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    project: {
      type: Object as PropType<Project>,
      required: true,
    },
  },
  setup(props) {
    const create_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const delete_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const new_mutation_test_suite_name = ref(
      null,
    ) as Ref<ValidatedInputExposed | null>;

    const save_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_docker_images = ref([]) as Ref<SandboxDockerImage[]>;

    const d_active_mutation_test_suite = ref(
      null,
    ) as Ref<MutationTestSuite | null>;

    const d_add_mutation_test_suite_form_is_valid = ref(true);

    const d_adding_suite = ref(false);

    const d_loading = ref(true);

    const d_mutation_test_suites = ref([]) as Ref<MutationTestSuite[]>;

    const d_new_mutation_test_suite_name = ref("");

    const d_deleting = ref(false);

    const d_saving = ref(false);

    const d_num_save_api_errors = ref(0);

    const d_settings_form_is_valid = ref(true);

    const d_show_new_mutation_test_suite_modal = ref(false);

    const d_show_delete_mutation_test_suite_modal = ref(false);

    const d_pre_drag_suite_order = ref([]) as Ref<MutationTestSuite[]>;

    let suite_order_syncer!: OrderSyncer<MutationTestSuite>;

    const d_collapsed = ref(false);

    const fdbk_presets = new SafeMap<string, MutationTestSuiteFeedbackPreset>([
      [
        "Everything",
        {
          show_setup_return_code: true,
          show_setup_stdout: true,
          show_setup_stderr: true,
          show_get_test_names_return_code: true,
          show_get_test_names_stdout: true,
          show_get_test_names_stderr: true,
          show_validity_check_stdout: true,
          show_validity_check_stderr: true,
          show_grade_buggy_impls_stdout: true,
          show_grade_buggy_impls_stderr: true,
          show_invalid_test_names: true,
          show_points: true,
          bugs_exposed_fdbk_level: BugsExposedFeedbackLevel.all_bug_names,
        },
      ],
      [
        "Bugs Exposed + All Output",
        {
          show_setup_return_code: true,
          show_setup_stdout: true,
          show_setup_stderr: true,
          show_get_test_names_return_code: true,
          show_get_test_names_stdout: true,
          show_get_test_names_stderr: true,
          show_validity_check_stdout: true,
          show_validity_check_stderr: true,
          show_grade_buggy_impls_stdout: true,
          show_grade_buggy_impls_stderr: true,
          show_invalid_test_names: true,
          show_points: true,
          bugs_exposed_fdbk_level: BugsExposedFeedbackLevel.exposed_bug_names,
        },
      ],
      [
        "Num Bugs + Prep Output",
        {
          show_setup_return_code: true,
          show_setup_stdout: true,
          show_setup_stderr: true,
          show_get_test_names_return_code: true,
          show_get_test_names_stdout: true,
          show_get_test_names_stderr: true,
          show_validity_check_stdout: true,
          show_validity_check_stderr: true,
          show_grade_buggy_impls_stdout: false,
          show_grade_buggy_impls_stderr: false,
          show_invalid_test_names: true,
          show_points: true,
          bugs_exposed_fdbk_level: BugsExposedFeedbackLevel.num_bugs_exposed,
        },
      ],
      [
        "Num Bugs Exposed",
        {
          show_setup_return_code: true,
          show_setup_stdout: false,
          show_setup_stderr: false,
          show_get_test_names_return_code: false,
          show_get_test_names_stdout: false,
          show_get_test_names_stderr: false,
          show_validity_check_stdout: false,
          show_validity_check_stderr: false,
          show_grade_buggy_impls_stdout: false,
          show_grade_buggy_impls_stderr: false,
          show_invalid_test_names: true,
          show_points: true,
          bugs_exposed_fdbk_level: BugsExposedFeedbackLevel.num_bugs_exposed,
        },
      ],
      [
        "False Positives",
        {
          show_setup_return_code: true,
          show_setup_stdout: false,
          show_setup_stderr: false,
          show_get_test_names_return_code: false,
          show_get_test_names_stdout: false,
          show_get_test_names_stderr: false,
          show_validity_check_stdout: false,
          show_validity_check_stderr: false,
          show_grade_buggy_impls_stdout: false,
          show_grade_buggy_impls_stderr: false,
          show_invalid_test_names: true,
          show_points: false,
          bugs_exposed_fdbk_level: BugsExposedFeedbackLevel.no_feedback,
        },
      ],
      [
        "Private",
        {
          show_setup_return_code: false,
          show_setup_stdout: false,
          show_setup_stderr: false,
          show_get_test_names_return_code: false,
          show_get_test_names_stdout: false,
          show_get_test_names_stderr: false,
          show_validity_check_stdout: false,
          show_validity_check_stderr: false,
          show_grade_buggy_impls_stdout: false,
          show_grade_buggy_impls_stderr: false,
          show_invalid_test_names: false,
          show_points: false,
          bugs_exposed_fdbk_level: BugsExposedFeedbackLevel.no_feedback,
        },
      ],
      [
        "Num Bugs Exposed (Old)",
        {
          show_setup_return_code: true,
          show_setup_stdout: false,
          show_setup_stderr: false,
          show_get_test_names_return_code: true,
          show_get_test_names_stdout: false,
          show_get_test_names_stderr: false,
          show_validity_check_stdout: false,
          show_validity_check_stderr: false,
          show_grade_buggy_impls_stdout: false,
          show_grade_buggy_impls_stderr: false,
          show_invalid_test_names: true,
          show_points: true,
          bugs_exposed_fdbk_level: BugsExposedFeedbackLevel.num_bugs_exposed,
        },
      ],
      [
        "False Positives (old)",
        {
          show_setup_return_code: true,
          show_setup_stdout: false,
          show_setup_stderr: false,
          show_get_test_names_return_code: true,
          show_get_test_names_stdout: false,
          show_get_test_names_stderr: false,
          show_validity_check_stdout: false,
          show_validity_check_stderr: false,
          show_grade_buggy_impls_stdout: false,
          show_grade_buggy_impls_stderr: false,
          show_invalid_test_names: true,
          show_points: true,
          bugs_exposed_fdbk_level: BugsExposedFeedbackLevel.no_feedback,
        },
      ],
    ]);

    const created = handle_global_errors_async(async () => {
      suite_order_syncer = new OrderSyncer<MutationTestSuite>(
        (suites) =>
          MutationTestSuite.update_order(
            props.project.pk,
            suites.map((s) => s.pk),
          ),
        (saved) => {
          d_mutation_test_suites.value = saved.slice();
        },
        (e) => {
          GlobalErrorsSubject.get_instance().report_error(e);
        },
      );
      MutationTestSuite.subscribe(observer);
      InstructorFile.subscribe(observer);
      ExpectedStudentFile.subscribe(observer);
      d_mutation_test_suites.value =
        await MutationTestSuite.get_all_from_project(props.project.pk);
      const global_images = await SandboxDockerImage.get_images(null);
      const course_images = await SandboxDockerImage.get_images(
        props.project.course,
      );
      d_docker_images.value = global_images.concat(course_images);
      d_loading.value = false;
    });

    const set_active_mutation_test_suite = (
      active_mutation_test_suite: MutationTestSuite,
    ) => {
      d_active_mutation_test_suite.value = active_mutation_test_suite;
    };

    onBeforeUnmount(() => {
      MutationTestSuite.unsubscribe(observer);
      InstructorFile.unsubscribe(observer);
      ExpectedStudentFile.unsubscribe(observer);
      void suite_order_syncer.flush();
    });

    const add_mutation_test_suite = handle_api_errors_async(
      make_error_handler_func(create_errors),
    )(async () => {
      try {
        d_adding_suite.value = true;
        await MutationTestSuite.create(props.project.pk, {
          name: d_new_mutation_test_suite_name.value,
        });
        d_show_new_mutation_test_suite_modal.value = false;
        d_new_mutation_test_suite_name.value = "";
      } finally {
        d_adding_suite.value = false;
      }
    });

    const delete_mutation_test_suite = handle_api_errors_async(
      make_error_handler_func(delete_errors),
    )(async () => {
      return toggle(d_deleting, "value", async () => {
        await d_active_mutation_test_suite.value!.delete();
        d_show_delete_mutation_test_suite_modal.value = false;
        d_active_mutation_test_suite.value = null;
      });
    });

    const move_mutation_test_suite = (index: number, delta: number) => {
      const suites = d_mutation_test_suites.value;
      const prev_order = suites.slice();
      suites.splice(index + delta, 0, suites.splice(index, 1)[0]);
      suite_order_syncer.schedule(suites, prev_order);
    };

    const open_new_mutation_test_suite_modal = () => {
      d_new_mutation_test_suite_name.value = "";
      d_show_new_mutation_test_suite_modal.value = true;
      void nextTick(() => {
        (<ValidatedInputExposed>new_mutation_test_suite_name.value).focus();
      });
    };

    const save_mutation_test_suite = handle_api_errors_async(
      make_error_handler_func(save_errors, true),
    )(async () => {
      try {
        d_saving.value = true;
        const api_errors = save_errors.value as APIErrorsExposed | undefined;
        api_errors?.clear();
        await d_active_mutation_test_suite.value!.save();
      } finally {
        d_saving.value = false;
      }
    });

    const observer = {
      update_instructor_file_created: (
        instructor_file: InstructorFile,
      ): void => {},
      update_instructor_file_renamed: (
        instructor_file: InstructorFile,
        old_name: string,
      ): void => {},
      update_instructor_file_content_changed: (
        instructor_file: InstructorFile,
        new_content: Blob,
      ): void => {},
      update_instructor_file_deleted: (
        instructor_file: InstructorFile,
      ): void => {
        for (const suite of d_mutation_test_suites.value) {
          suite.instructor_files_needed.splice(
            suite.instructor_files_needed.findIndex(
              (file) => file.pk === instructor_file.pk,
            ),
            1,
          );
        }
      },
      update_expected_student_file_created: (
        expected_student_file: ExpectedStudentFile,
      ): void => {},
      update_expected_student_file_changed: (
        expected_student_file: ExpectedStudentFile,
      ): void => {},
      update_expected_student_file_deleted: (
        expected_student_file: ExpectedStudentFile,
      ): void => {
        for (const suite of d_mutation_test_suites.value) {
          suite.student_files_needed.splice(
            suite.student_files_needed.findIndex(
              (file) => file.pk === expected_student_file.pk,
            ),
            1,
          );
        }
      },
      update_mutation_test_suite_created: (
        mutation_test_suite: MutationTestSuite,
      ): void => {
        if (mutation_test_suite.project === props.project.pk) {
          d_mutation_test_suites.value.push(mutation_test_suite);
          set_active_mutation_test_suite(mutation_test_suite);
        }
      },
      update_mutation_test_suite_changed: (
        mutation_test_suite: MutationTestSuite,
      ): void => {
        if (mutation_test_suite.project !== props.project.pk) {
          return;
        }
        const index = d_mutation_test_suites.value.findIndex(
          (mutation_suite: MutationTestSuite) =>
            mutation_suite.pk === mutation_test_suite.pk,
        );
        const changed_suite_is_active =
          d_mutation_test_suites.value[index] ===
          d_active_mutation_test_suite.value;
        d_mutation_test_suites.value[index] = deep_copy(
          mutation_test_suite,
          MutationTestSuite,
        );
        if (changed_suite_is_active) {
          set_active_mutation_test_suite(d_mutation_test_suites.value[index]);
        }
      },
      update_mutation_test_suite_deleted: (
        mutation_test_suite: MutationTestSuite,
      ): void => {
        if (mutation_test_suite.project !== props.project.pk) {
          return;
        }
        const index = d_mutation_test_suites.value.findIndex(
          (mutation_suite: MutationTestSuite) =>
            mutation_suite.pk === mutation_test_suite.pk,
        );
        d_mutation_test_suites.value.splice(index, 1);
      },
      update_mutation_test_suites_order_changed: (
        project_pk: number,
        mutation_test_suite_order: number[],
      ): void => {},
    };

    void created();

    return {
      FeedbackConfigLabel,
      FeedbackDescriptions,
      is_not_empty,
      format_datetime,
      d_docker_images,
      d_active_mutation_test_suite,
      d_add_mutation_test_suite_form_is_valid,
      d_adding_suite,
      d_loading,
      d_mutation_test_suites,
      d_new_mutation_test_suite_name,
      d_deleting,
      d_saving,
      d_num_save_api_errors,
      d_settings_form_is_valid,
      d_show_new_mutation_test_suite_modal,
      d_show_delete_mutation_test_suite_modal,
      d_pre_drag_suite_order,
      suite_order_syncer,
      d_collapsed,
      fdbk_presets,
      set_active_mutation_test_suite,
      add_mutation_test_suite,
      delete_mutation_test_suite,
      move_mutation_test_suite,
      open_new_mutation_test_suite_modal,
      save_mutation_test_suite,
      create_errors,
      delete_errors,
      new_mutation_test_suite_name,
      save_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/button_styles.scss" as *;
@use "@/styles/collapsible_sidebar.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/list_panels.scss" as *;
@use "@/styles/loading.scss" as *;
@use "@/styles/modal.scss" as *;

* {
  box-sizing: border-box;
}

$border-color: $gray-blue-1;

@include collapsible-sidebar(
  $sidebar-width: 300px,
  $sidebar-header-height: 2.625rem,
  $background-color: white,
  $border-color: $border-color,
  $stretch: true
);

.sidebar-container {
  .body {
    padding: 0.625rem 0.875rem;
    overflow-x: hidden;
  }
}

@include list-panels();

.panel .icons .icon {
  padding: 0.375rem;

  &:hover {
    color: color.adjust($stormy-gray-dark, $lightness: -20%);
  }
}

.handle {
  cursor: grabbing;
}

.panel-toggle {
  flex: 1;
  min-width: 0;
  text-align: left;
  display: flex;
  align-items: center;
}

.item-to-delete {
  color: color.adjust($ocean-blue, $lightness: -10%);
}

.sticky-save-button {
  @extend .green-button;
  position: fixed;
  bottom: 0;
  right: 0;

  font-size: 1.25rem;
  padding: 0.375rem 0.625rem;
  margin: 0 !important;

  color: white;

  border-radius: 1px;
}

.danger-zone-container {
  // We want to have ample space between the delete button and the
  // sticky save button
  max-width: 75%;
}
</style>
