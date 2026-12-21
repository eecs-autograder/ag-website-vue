<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
  </div>
  <div v-else id="ag-test-suites-component">
    <div class="sidebar-container">
      <div class="sidebar-menu" aria-label="Test suites">
        <div
          class="sidebar-header"
          :class="{ 'sidebar-header-closed': d_collapsed }"
        >
          <button
            type="button"
            class="sidebar-collapse-button"
            :aria-label="`${d_collapsed ? 'Open' : 'Close'} test suites sidebar`"
            :aria-expanded="!d_collapsed"
            aria-controls="test-suite-sidebar"
            @click="d_collapsed = !d_collapsed"
          >
            <i class="fas fa-bars" aria-hidden="true"></i>
          </button>
          <template v-if="!d_collapsed">
            <span class="sidebar-header-text"> Suites </span>
            <button
              type="button"
              id="add-ag-test-suite-button"
              class="sidebar-new-button"
              @click="open_new_ag_test_suite_modal()"
            >
              <i class="fas fa-plus sidebar-plus" aria-hidden="true"></i> Add
              Suite
            </button>
          </template>
        </div>

        <div
          class="sidebar-content"
          id="test-suite-sidebar"
          v-if="!d_collapsed"
        >
          <draggable
            ref="ag_test_suite_order"
            v-model="d_ag_test_suites"
            @start="d_pre_drag_suite_order = d_ag_test_suites.slice()"
            @change="
              suite_order_syncer.schedule(
                d_ag_test_suites,
                d_pre_drag_suite_order,
              )
            "
            @end="$event.item.style.transform = 'none'"
            handle=".handle"
            item-key="pk"
          >
            <template #item="{ element: ag_test_suite, index: index }">
              <AGTestSuitePanel
                :ag_test_suite="ag_test_suite"
                :index="index"
                :suite_count="d_ag_test_suites.length"
                :active_ag_test_suite="d_active_ag_test_suite"
                :active_ag_test_command="d_active_ag_test_command"
                @update_active_item="update_active_item($event)"
                @move_up="move_ag_test_suite(index, -1)"
                @move_down="move_ag_test_suite(index, 1)"
              >
              </AGTestSuitePanel>
            </template>
          </draggable>
        </div>
      </div>

      <div
        id="viewing-window"
        class="body"
        :class="{ 'body-closed': d_collapsed }"
        :role="
          active_level_is_suite || active_level_is_command
            ? 'region'
            : undefined
        "
        :aria-label="
          active_level_is_suite || active_level_is_command
            ? settings_region_label
            : undefined
        "
      >
        <template v-if="d_active_ag_test_suite !== null">
          <AGTestSuiteSettings
            :ag_test_suite="d_active_ag_test_suite"
            :project="project"
            :is_first_suite="
              d_active_ag_test_suite.pk === d_ag_test_suites[0].pk
            "
          />
        </template>
        <template v-else-if="active_level_is_command">
          <AGTestCommandSettings
            :ag_test_command="d_active_ag_test_command!"
            :ag_test_case="parent_ag_test_case!"
            :project="project"
          >
          </AGTestCommandSettings>
        </template>
      </div>
    </div>

    <div id="fixed-button-footer">
      <span v-if="active_level_is_command">
        <button
          type="button"
          @click="go_to_prev_ag_test_case"
          id="prev-ag-test-case-button"
          :disabled="!prev_ag_test_case_is_available"
        >
          <i class="fas fa-angle-double-left" id="prev" aria-hidden="true"> </i>
          Prev Test
        </button>

        <button
          type="button"
          @click="go_to_next_ag_test_case"
          id="next-ag-test-case-button"
          :disabled="!next_ag_test_case_is_available"
        >
          Next Test
          <i class="fas fa-angle-double-right" id="next" aria-hidden="true"></i>
        </button>
      </span>
    </div>

    <modal
      v-if="d_show_new_ag_test_suite_modal"
      @close="d_show_new_ag_test_suite_modal = false"
      ref="new_ag_test_suite_modal"
      click_outside_to_close
      aria_label="New suite"
      size="medium"
    >
      <div class="modal-header"> New Suite </div>
      <validated-form
        id="add-ag-test-suite-form"
        autocomplete="off"
        spellcheck="false"
        @submit="add_ag_test_suite"
        @form_validity_changed="d_add_ag_test_suite_form_is_valid = $event"
      >
        <div class="ag-test-suite-name-container">
          <label class="label" for="new-ag-test-suite-name"> Suite name </label>
          <validated-input
            ref="new_ag_test_suite_name"
            v-model="d_new_ag_test_suite_name"
            :aria_required="true"
            :validators="[is_not_empty]"
            input_id="new-ag-test-suite-name"
          >
          </validated-input>
        </div>

        <APIErrors ref="api_errors"></APIErrors>

        <div class="modal-button-footer">
          <button
            class="modal-create-button"
            type="submit"
            :disabled="!d_add_ag_test_suite_form_is_valid || d_adding_suite"
          >
            Add Suite
          </button>
        </div>
      </validated-form>
    </modal>
  </div>
</template>

<script lang="ts">
import Draggable from "vuedraggable";
import {
  AGTestCase,
  AGTestCommand,
  AGTestSuite,
  ExpectedStudentFile,
  InstructorFile,
  Project,
} from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import Modal from "@/components/modal.vue";
import AGTestCaseSettings from "@/components/project_admin/ag_tests/ag_test_case_settings.vue";
import AGTestCommandSettings from "@/components/project_admin/ag_tests/ag_test_command_settings.vue";
import AGTestSuitePanel from "@/components/project_admin/ag_tests/ag_test_suite_panel.vue";
import AGTestSuiteSettings from "@/components/project_admin/ag_tests/ag_test_suite_settings.vue";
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
import { deep_copy } from "@/utils";
import { is_not_empty } from "@/validators";
import {
  find_parent_suite,
  find_parent_suite_and_test_case,
  update_changed_ag_test_case,
} from "../suite_observer_utils";
import {
  PropType,
  Ref,
  ref,
  computed,
  onBeforeUnmount,
  nextTick,
  defineComponent,
} from "vue";

export default defineComponent({
  name: "AGTestSuites",
  components: {
    AGTestCaseSettings,
    AGTestCommandSettings,
    AGTestSuitePanel,
    AGTestSuiteSettings,
    APIErrors,
    Draggable,
    Modal,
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
    const new_ag_test_suite_name = ref(
      null,
    ) as Ref<ValidatedInputExposed | null>;

    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_add_ag_test_suite_form_is_valid = ref(false);

    const d_new_ag_test_suite_name = ref("");

    const d_adding_suite = ref(false);

    const d_show_new_ag_test_suite_modal = ref(false);

    const d_active_ag_test_suite = ref(null) as Ref<AGTestSuite | null>;

    const d_active_ag_test_command = ref(null) as Ref<AGTestCommand | null>;

    const d_loading = ref(true);

    const d_ag_test_suites = ref([]) as Ref<AGTestSuite[]>;

    const d_pre_drag_suite_order = ref([]) as Ref<AGTestSuite[]>;

    let suite_order_syncer!: OrderSyncer<AGTestSuite>;

    const d_collapsed = ref(false);

    const parent_ag_test_case = computed((): AGTestCase | null => {
      const [parent_suite, parent_test_case] = parent_suite_and_test.value;
      return parent_test_case;
    });

    const parent_ag_test_suite = computed((): AGTestSuite | null => {
      const [parent_suite, parent_test_case] = parent_suite_and_test.value;
      return parent_suite;
    });

    const parent_suite_and_test = computed(() => {
      if (d_active_ag_test_command.value !== null) {
        const parent_tuple = find_parent_suite_and_test_case(
          d_active_ag_test_command.value,
          d_ag_test_suites.value,
        );
        return parent_tuple === null ? [null, null] : parent_tuple;
      }
      return [null, null];
    });

    const prev_ag_test_case_is_available = computed(() => {
      if (d_active_ag_test_command.value !== null) {
        const [parent_ag_test_suite, parent_ag_test_case] =
          parent_suite_and_test.value;
        if (parent_ag_test_suite === null || parent_ag_test_case === null) {
          // istanbul ignore next
          return;
        }
        const suite_index = d_ag_test_suites.value.findIndex(
          (ag_suite: AGTestSuite) => ag_suite.pk === parent_ag_test_suite!.pk,
        );
        const case_index = parent_ag_test_suite.ag_test_cases.findIndex(
          (ag_case: AGTestCase) => ag_case.pk === parent_ag_test_case!.pk,
        );
        const command_index = parent_ag_test_case.ag_test_commands.findIndex(
          (ag_command: AGTestCommand) =>
            ag_command.pk === d_active_ag_test_command.value!.pk,
        );

        // if there is a command at the same index in the previous case
        if (case_index !== 0) {
          const prev_case = parent_ag_test_suite.ag_test_cases[case_index - 1];
          return prev_case.ag_test_commands.length > command_index;
        }
        // you can go to the previous suite
        else if (suite_index !== 0) {
          const prev_suite = d_ag_test_suites.value[suite_index - 1];
          const num_cases = prev_suite.ag_test_cases.length;
          if (num_cases > 0) {
            const prev_case = prev_suite.ag_test_cases[num_cases - 1];
            return prev_case.ag_test_commands.length > command_index;
          }
        }
      }
      return false;
    });

    const next_ag_test_case_is_available = computed(() => {
      if (d_active_ag_test_command.value !== null) {
        const [parent_ag_test_suite, parent_ag_test_case] =
          parent_suite_and_test.value;
        if (parent_ag_test_suite === null || parent_ag_test_case === null) {
          // istanbul ignore next
          return;
        }
        const suite_index = d_ag_test_suites.value.findIndex(
          (ag_suite: AGTestSuite) => ag_suite.pk === parent_ag_test_suite!.pk,
        );
        const case_index = parent_ag_test_suite.ag_test_cases.findIndex(
          (ag_case: AGTestCase) => ag_case.pk === parent_ag_test_case!.pk,
        );
        const command_index = parent_ag_test_case.ag_test_commands.findIndex(
          (ag_command: AGTestCommand) =>
            ag_command.pk === d_active_ag_test_command.value!.pk,
        );
        const num_cases = parent_ag_test_suite.ag_test_cases.length;
        // if there is a command at the same index in the next case
        if (num_cases - 1 > case_index) {
          const next_case = parent_ag_test_suite.ag_test_cases[case_index + 1];
          return next_case.ag_test_commands.length > command_index;
        }
        // if you can go to the next suite
        else if (suite_index < d_ag_test_suites.value.length - 1) {
          const next_suite = d_ag_test_suites.value[suite_index + 1];
          if (next_suite.ag_test_cases.length > 0) {
            const next_case = next_suite.ag_test_cases[0];
            return next_case.ag_test_commands.length > command_index;
          }
        }
      }
      return false;
    });

    const settings_region_label = computed(() => {
      return d_active_ag_test_suite.value !== null
        ? "Suite settings"
        : "Command settings";
    });

    const active_level_is_suite = computed(() => {
      return d_active_ag_test_suite.value !== null;
    });

    const active_level_is_command = computed(() => {
      return d_active_ag_test_command.value !== null;
    });

    const created = handle_global_errors_async(async () => {
      suite_order_syncer = new OrderSyncer<AGTestSuite>(
        (suites) =>
          AGTestSuite.update_order(
            props.project.pk,
            suites.map((s) => s.pk),
          ),
        (saved) => {
          d_ag_test_suites.value = saved.slice();
        },
        (e) => {
          GlobalErrorsSubject.get_instance().report_error(e);
        },
      );
      AGTestSuite.subscribe(observer);
      AGTestCase.subscribe(observer);
      AGTestCommand.subscribe(observer);
      InstructorFile.subscribe(observer);
      ExpectedStudentFile.subscribe(observer);
      d_ag_test_suites.value = await AGTestSuite.get_all_from_project(
        props.project.pk,
      );
      d_loading.value = false;
    });

    onBeforeUnmount(() => {
      AGTestSuite.unsubscribe(observer);
      AGTestCase.unsubscribe(observer);
      AGTestCommand.unsubscribe(observer);
      InstructorFile.unsubscribe(observer);
      ExpectedStudentFile.unsubscribe(observer);
      void suite_order_syncer.flush();
    });

    const update_active_item = (
      item: AGTestSuite | AGTestCase | AGTestCommand | null,
    ) => {
      if (item instanceof AGTestSuite) {
        d_active_ag_test_suite.value = item;
        d_active_ag_test_command.value = null;
      } else if (item instanceof AGTestCase) {
        if (item.ag_test_commands.length > 0) {
          d_active_ag_test_suite.value = null;
          d_active_ag_test_command.value = item.ag_test_commands[0];
        }
      } else if (item instanceof AGTestCommand) {
        d_active_ag_test_suite.value = null;
        d_active_ag_test_command.value = item;
      } else {
        d_active_ag_test_suite.value = null;
        d_active_ag_test_command.value = null;
      }
    };

    const open_new_ag_test_suite_modal = () => {
      d_show_new_ag_test_suite_modal.value = true;
      void nextTick(() => {
        (<ValidatedInputExposed>new_ag_test_suite_name.value).focus();
      });
    };

    const move_ag_test_suite = (index: number, delta: number) => {
      const suites = d_ag_test_suites.value;
      const prev_order = suites.slice();
      suites.splice(index + delta, 0, suites.splice(index, 1)[0]);
      suite_order_syncer.schedule(suites, prev_order);
    };

    const go_to_next_ag_test_case = () => {
      let [parent_ag_test_suite, parent_ag_test_case] =
        find_parent_suite_and_test_case(
          d_active_ag_test_command.value!,
          d_ag_test_suites.value,
        )!;
      const suite_index = d_ag_test_suites.value.findIndex(
        (ag_suite: AGTestSuite) => ag_suite.pk === parent_ag_test_suite.pk,
      );
      const case_index = parent_ag_test_suite.ag_test_cases.findIndex(
        (ag_case: AGTestCase) => ag_case.pk === parent_ag_test_case.pk,
      );
      const command_index = parent_ag_test_case.ag_test_commands.findIndex(
        (ag_command: AGTestCommand) =>
          ag_command.pk === d_active_ag_test_command.value!.pk,
      );
      if (parent_ag_test_suite.ag_test_cases.length - 1 > case_index) {
        parent_ag_test_case =
          parent_ag_test_suite!.ag_test_cases[case_index + 1];
      } else {
        parent_ag_test_suite = d_ag_test_suites.value[suite_index + 1];
        parent_ag_test_case = parent_ag_test_suite!.ag_test_cases[0];
      }
      update_active_item(parent_ag_test_case!.ag_test_commands[command_index]);
    };

    const go_to_prev_ag_test_case = () => {
      let [parent_ag_test_suite, parent_ag_test_case] =
        find_parent_suite_and_test_case(
          d_active_ag_test_command.value!,
          d_ag_test_suites.value,
        )!;
      const suite_index = d_ag_test_suites.value.findIndex(
        (ag_suite: AGTestSuite) => ag_suite.pk === parent_ag_test_suite.pk,
      );
      const case_index = parent_ag_test_suite.ag_test_cases.findIndex(
        (ag_case: AGTestCase) => ag_case.pk === parent_ag_test_case.pk,
      );
      const command_index = parent_ag_test_case.ag_test_commands.findIndex(
        (ag_command: AGTestCommand) =>
          ag_command.pk === d_active_ag_test_command.value!.pk,
      );
      if (case_index !== 0) {
        parent_ag_test_case =
          parent_ag_test_suite.ag_test_cases[case_index - 1];
      } else {
        parent_ag_test_suite = d_ag_test_suites.value[suite_index - 1];
        const num_cases = parent_ag_test_suite.ag_test_cases.length;
        parent_ag_test_case = parent_ag_test_suite.ag_test_cases[num_cases - 1];
      }
      update_active_item(parent_ag_test_case!.ag_test_commands[command_index]);
    };

    const add_ag_test_suite = handle_api_errors_async(
      make_error_handler_func(api_errors),
    )(async () => {
      try {
        d_adding_suite.value = true;
        const new_suite = await AGTestSuite.create(props.project.pk, {
          name: d_new_ag_test_suite_name.value,
        });
        d_show_new_ag_test_suite_modal.value = false;
        d_new_ag_test_suite_name.value = "";
      } finally {
        d_adding_suite.value = false;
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
        for (const suite of d_ag_test_suites.value) {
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
        for (const suite of d_ag_test_suites.value) {
          suite.student_files_needed.splice(
            suite.student_files_needed.findIndex(
              (file) => file.pk === expected_student_file.pk,
            ),
            1,
          );
        }
      },
      update_ag_test_suite_created: (ag_test_suite: AGTestSuite): void => {
        if (ag_test_suite.project === props.project.pk) {
          d_ag_test_suites.value.push(ag_test_suite);
          update_active_item(ag_test_suite);
        }
      },
      update_ag_test_suite_changed: (ag_test_suite: AGTestSuite): void => {
        if (ag_test_suite.project === props.project.pk) {
          const index = d_ag_test_suites.value.findIndex(
            (suite: AGTestSuite) => suite.pk === ag_test_suite.pk,
          );
          d_ag_test_suites.value[index] = deep_copy(ag_test_suite, AGTestSuite);
        }
      },
      update_ag_test_suite_deleted: (ag_test_suite: AGTestSuite): void => {
        if (ag_test_suite.project !== props.project.pk) {
          return;
        }
        const index = d_ag_test_suites.value.findIndex(
          (suite: AGTestSuite) => ag_test_suite.pk === suite.pk,
        );
        d_ag_test_suites.value.splice(index, 1);
        const suite_was_active =
          d_active_ag_test_suite.value !== null &&
          ag_test_suite.pk === d_active_ag_test_suite.value.pk;
        if (suite_was_active) {
          if (d_ag_test_suites.value.length === 0) {
            update_active_item(null);
          } else if (index === d_ag_test_suites.value.length) {
            update_active_item(d_ag_test_suites.value[index - 1]);
          } else {
            update_active_item(d_ag_test_suites.value[index]);
          }
        }
      },
      update_ag_test_suites_order_changed: (
        project_pk: number,
        ag_test_suite_order: number[],
      ): void => {},
      update_ag_test_case_created: (ag_test_case: AGTestCase): void => {
        const parent_suite = find_parent_suite(
          ag_test_case,
          d_ag_test_suites.value,
        );
        if (parent_suite !== null) {
          parent_suite.ag_test_cases.push(ag_test_case);
          // Cloning a test triggers an _ag_test_case_created notification.
          update_active_item(ag_test_case);
        }
      },
      update_ag_test_case_changed: (ag_test_case: AGTestCase): void => {
        update_changed_ag_test_case(
          deep_copy(ag_test_case, AGTestCase),
          d_ag_test_suites.value,
        );
      },
      update_ag_test_case_deleted: (ag_test_case: AGTestCase): void => {
        const parent_suite_index = d_ag_test_suites.value.findIndex(
          (ag_suite) => ag_suite.pk === ag_test_case.ag_test_suite,
        );
        if (parent_suite_index === -1) {
          // Test case could belong to another project
          return;
        }
        const parent_suite = d_ag_test_suites.value[parent_suite_index];
        const case_index = parent_suite!.ag_test_cases.findIndex(
          (test_case: AGTestCase) => test_case.pk === ag_test_case.pk,
        );
        const case_was_active: boolean =
          d_active_ag_test_command.value !== null &&
          d_active_ag_test_command.value.ag_test_case === ag_test_case.pk;
        update_active_item(null);
        parent_suite!.ag_test_cases.splice(case_index, 1);
        if (case_was_active) {
          if (parent_suite.ag_test_cases.length === 0) {
            update_active_item(parent_suite!);
          } else if (case_index === parent_suite!.ag_test_cases.length) {
            update_active_item(parent_suite!.ag_test_cases[case_index - 1]);
          } else {
            update_active_item(parent_suite!.ag_test_cases[case_index]);
          }
        }
      },
      update_ag_test_cases_order_changed: (
        ag_test_suite_pk: number,
        ag_test_case_order: number[],
      ) => {},
      update_ag_test_command_created: (
        ag_test_command: AGTestCommand,
      ): void => {
        const parents = find_parent_suite_and_test_case(
          ag_test_command,
          d_ag_test_suites.value,
        );
        if (parents === null) {
          // Command could belong to another project
          return;
        }
        const [parent_ag_test_suite, parent_ag_test_case] = parents;
        parent_ag_test_case.ag_test_commands.push(ag_test_command);
        update_active_item(ag_test_command);
      },
      update_ag_test_command_changed: (
        ag_test_command: AGTestCommand,
      ): void => {
        const parents = find_parent_suite_and_test_case(
          ag_test_command,
          d_ag_test_suites.value,
        );
        if (parents === null) {
          // Command could belong to another project
          return;
        }
        const [parent_ag_test_suite, parent_ag_test_case] = parents;
        const command_index = parent_ag_test_case.ag_test_commands.findIndex(
          (ag_command: AGTestCommand) => ag_command.pk === ag_test_command.pk,
        );
        parent_ag_test_case.ag_test_commands[command_index] = deep_copy(
          ag_test_command,
          AGTestCommand,
        );
      },
      update_ag_test_command_deleted: (
        ag_test_command: AGTestCommand,
      ): void => {
        const parents = find_parent_suite_and_test_case(
          ag_test_command,
          d_ag_test_suites.value,
        );
        if (parents === null) {
          return;
        }
        const [parent_ag_test_suite, parent_ag_test_case] = parents;
        const command_index = parent_ag_test_case.ag_test_commands.findIndex(
          (ag_command: AGTestCommand) => ag_command.pk === ag_test_command.pk,
        );
        const command_was_active =
          d_active_ag_test_command.value !== null &&
          ag_test_command.pk === d_active_ag_test_command.value!.pk;
        parent_ag_test_case!.ag_test_commands.splice(command_index, 1);
        if (command_was_active) {
          if (command_index === parent_ag_test_case!.ag_test_commands.length) {
            update_active_item(
              parent_ag_test_case!.ag_test_commands[command_index - 1],
            );
          } else {
            update_active_item(
              parent_ag_test_case!.ag_test_commands[command_index],
            );
          }
        }
      },
      update_ag_test_commands_order_changed: (
        ag_test_case_pk: number,
        ag_test_command_order: number[],
      ) => {},
    };

    void created();

    return {
      is_not_empty,
      d_add_ag_test_suite_form_is_valid,
      d_new_ag_test_suite_name,
      d_adding_suite,
      d_show_new_ag_test_suite_modal,
      d_active_ag_test_suite,
      d_active_ag_test_command,
      d_loading,
      d_ag_test_suites,
      d_pre_drag_suite_order,
      suite_order_syncer,
      d_collapsed,
      parent_ag_test_case,
      parent_ag_test_suite,
      parent_suite_and_test,
      prev_ag_test_case_is_available,
      next_ag_test_case_is_available,
      settings_region_label,
      active_level_is_suite,
      active_level_is_command,
      update_active_item,
      open_new_ag_test_suite_modal,
      move_ag_test_suite,
      go_to_next_ag_test_case,
      go_to_prev_ag_test_case,
      add_ag_test_suite,
      new_ag_test_suite_name,
      api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;
@use "@/styles/button_styles.scss" as *;
@use "@/styles/collapsible_sidebar.scss" as *;
@use "@/styles/fixed_footer.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/loading.scss" as *;
@use "@/styles/modal.scss" as *;
@use "./ag_tests.scss" as *;

* {
  padding: 0;
  margin: 0;
  box-sizing: border-box;
}

$border-color: $gray-blue-1;

@include collapsible-sidebar(
  $sidebar-width: 300px,
  $sidebar-header-height: 2.625rem,
  $background-color: white,
  $border-color: $border-color,
  $page-footer-height: $footer-height,
  $stretch: true
);

.sidebar-container {
  .sidebar-content {
    padding-top: 0.125rem;
  }
}

.sidebar-collapse-button {
  background: none;
  border: none;
  padding: 0;
}

.body {
  padding: 0.625rem 0.875rem;
  overflow-x: hidden;
}

#fixed-button-footer {
  @include fixed-footer($footer-height);
}

#next-ag-test-case-button,
#prev-ag-test-case-button {
  @extend .white-button;
  margin-left: 0.875rem;
  font-size: 0.875rem;
}

#next {
  padding-left: 0.25rem;
}

#prev {
  padding-right: 0.25rem;
}
</style>
