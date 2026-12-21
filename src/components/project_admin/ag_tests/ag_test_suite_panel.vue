<template>
  <div>
    <div class="panel level-0" :class="{ active: suite_is_active }">
      <button
        type="button"
        class="panel-toggle unstyled-button"
        :aria-expanded="is_open"
        :aria-controls="`cases-container-${label_uid}`"
        @click="update_ag_test_suite_panel_when_clicked()"
      >
        <div class="text">
          <i
            class="fas caret"
            :class="is_open ? 'fa-caret-down' : 'fa-caret-right'"
            aria-hidden="true"
          ></i>
          <span>{{ ag_test_suite.name }}</span>
        </div>
      </button>

      <div class="icons">
        <i class="icon handle fas fa-arrows-alt" aria-hidden="true"></i>
        <MoveButtons
          :index="index"
          :count="suite_count"
          @move_up="$emit('move_up')"
          @move_down="$emit('move_down')"
        />
        <button
          type="button"
          class="icon add-ag-test-case-button"
          aria-label="Add Test Case"
          @click.stop="open_new_ag_test_case_modal"
        >
          <i class="fas fa-plus" aria-hidden="true"></i>
        </button>
      </div>
    </div>

    <div v-show="is_open" :id="`cases-container-${label_uid}`">
      <!-- eslint-disable vue/no-mutating-props -->
      <draggable
        ref="ag_test_case_order"
        v-model="ag_test_suite.ag_test_cases"
        @start="d_pre_drag_case_order = ag_test_suite.ag_test_cases.slice()"
        @change="
          case_order_syncer.schedule(
            ag_test_suite.ag_test_cases,
            d_pre_drag_case_order,
          )
        "
        @end="$event.item.style.transform = 'none'"
        handle=".handle"
        item-key="pk"
      >
        <template #item="{ element: test_case, index: case_index }">
          <AGTestCasePanel
            :ag_test_case="test_case"
            :ag_test_suite="ag_test_suite"
            :index="case_index"
            :case_count="ag_test_suite.ag_test_cases.length"
            :active_ag_test_command="active_ag_test_command"
            @update_active_item="$emit('update_active_item', $event)"
            @move_up="move_ag_test_case(case_index, -1)"
            @move_down="move_ag_test_case(case_index, 1)"
          >
          </AGTestCasePanel>
        </template>
      </draggable>
    </div>

    <modal
      v-if="d_show_new_ag_test_case_modal"
      @close="d_show_new_ag_test_case_modal = false"
      ref="new_ag_test_case_modal"
      click_outside_to_close
      aria_label="New test case"
      size="large"
    >
      <div class="modal-header"> New Test Case </div>
      <validated-form
        ref="create_ag_test_case_form"
        autocomplete="off"
        spellcheck="false"
        @submit="create_ag_test_case"
        @form_validity_changed="d_add_case_form_is_valid = $event"
      >
        <div class="form-field-wrapper">
          <label class="label" :for="`new-case-name-${label_uid}`">
            Test name
          </label>
          <validated-input
            ref="new_case_name"
            v-model="d_new_case_name"
            :validators="[is_not_empty]"
            :aria_required="true"
            :input_id="`new-case-name-${label_uid}`"
          >
          </validated-input>
        </div>

        <fieldset
          class="fieldset"
          v-for="(new_command, index) of d_new_commands"
          :key="index"
        >
          <legend v-if="d_new_commands.length > 1" class="legend">{{
            format_ordinal_num(index)
          }}</legend>

          <div class="form-field-wrapper" v-if="d_new_commands.length > 1">
            <label class="label" :for="`command-name-${label_uid}-${index}`">
              Command name
            </label>
            <validated-input
              ref="command_name"
              v-model="new_command.name"
              :validators="[is_not_empty]"
              :aria_required="true"
              :input_id="`command-name-${label_uid}-${index}`"
              input_style="width: 100%;
                                          min-width: 200px;
                                          max-width: 700px;"
            >
              <template #suffix>
                <div class="remove-ag-test-command-suffix">
                  <button
                    class="remove-ag-test-command-button"
                    type="button"
                    aria-label="Remove command"
                    @click="remove_command(index)"
                  >
                    <i
                      class="fas fa-times remove-ag-test-command-icon"
                      aria-hidden="true"
                    ></i>
                  </button>
                </div>
              </template>
            </validated-input>
          </div>

          <div class="form-field-wrapper">
            <label class="label" :for="`command-cmd-${label_uid}-${index}`">
              Command
              <tooltip width="medium" placement="top">
                Can be any valid bash command.
              </tooltip>
            </label>
            <validated-input
              ref="command"
              v-model="new_command.cmd"
              :validators="[is_not_empty]"
              :aria_required="true"
              :input_id="`command-cmd-${label_uid}-${index}`"
              input_style="width: 100%;
                                           min-width: 200px;
                                           max-width: 700px;"
            >
            </validated-input>

            <div>
              <div
                v-if="
                  d_duplicate_command_name_in_case &&
                  new_command.name === duplicate_command_name
                "
                class="duplicate-ag-test-command-msg"
              >
                Duplicate command name
              </div>
            </div>
          </div>
        </fieldset>

        <APIErrors ref="new_ag_test_case_api_errors"></APIErrors>

        <div class="modal-button-footer">
          <button
            class="modal-create-button"
            type="submit"
            :disabled="!d_add_case_form_is_valid || d_creating_case"
          >
            Create Case
          </button>

          <button
            class="add-ag-test-command-button"
            type="button"
            :disabled="d_new_commands.length === 3"
            @click="add_command"
          >
            <i class="fas fa-plus" aria-hidden="true"></i>
            <span> Add Another Command </span>
          </button>
        </div>
      </validated-form>
    </modal>
  </div>
</template>

<script lang="ts">
import Draggable from "vuedraggable";
import { AGTestCase, AGTestCommand, AGTestSuite } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import Modal from "@/components/modal.vue";
import MoveButtons from "@/components/MoveButtons.vue";
import AGTestCasePanel from "@/components/project_admin/ag_tests/ag_test_case_panel.vue";
import Tooltip from "@/components/tooltip.vue";
import ValidatedForm, {
  ValidatedFormExposed,
} from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
} from "@/components/validated_input.vue";
import {
  GlobalErrorsSubject,
  handle_api_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { OrderSyncer } from "@/order_syncer";
import { generate_uid } from "@/utils";
import { is_not_empty } from "@/validators";
import {
  PropType,
  Ref,
  ref,
  computed,
  onBeforeUnmount,
  nextTick,
  watch,
  defineComponent,
} from "vue";

export class NewCommandFields {
  name: string;
  cmd: string;
  constructor({ name = "", cmd = "" }: { name?: string; cmd?: string }) {
    this.name = name;
    this.cmd = cmd;
  }
}

export default defineComponent({
  name: "AGTestSuitePanel",
  components: {
    AGTestCasePanel,
    APIErrors,
    Draggable,
    Modal,
    MoveButtons,
    Tooltip,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    active_ag_test_suite: {
      type: Object as PropType<AGTestSuite | null>,
      default: null,
    },
    active_ag_test_command: {
      type: null as unknown as PropType<AGTestCommand | null>,
      required: true,
    },
    ag_test_suite: {
      type: Object as PropType<AGTestSuite>,
      required: true,
    },
    index: {
      type: Number,
      required: true,
    },
    suite_count: {
      type: Number,
      required: true,
    },
  },
  emits: ["update_active_item", "move_up", "move_down"],
  setup(props, { emit }) {
    const new_case_name = ref(null) as Ref<ValidatedInputExposed | null>;

    const new_ag_test_case_api_errors = ref(
      null,
    ) as Ref<APIErrorsExposed | null>;

    const create_ag_test_case_form = ref(
      null,
    ) as Ref<ValidatedFormExposed | null>;

    const d_pre_drag_case_order = ref([]) as Ref<AGTestCase[]>;

    const d_show_new_ag_test_case_modal = ref(false);

    const d_add_case_form_is_valid = ref(false);

    const d_cases_are_visible = ref(false);

    const d_creating_case = ref(false);

    const d_duplicate_command_name_in_case = ref(false);

    const d_new_case_name = ref("");

    const d_new_commands = ref([new NewCommandFields({})]) as Ref<
      NewCommandFields[]
    >;

    const case_order_syncer = new OrderSyncer<AGTestCase>(
      (cases) =>
        AGTestCase.update_order(
          props.ag_test_suite.pk,
          cases.map((c) => c.pk),
        ),
      (saved) => {
        // eslint-disable-next-line vue/no-mutating-props
        props.ag_test_suite.ag_test_cases = saved.slice();
      },
      (e) => {
        GlobalErrorsSubject.get_instance().report_error(e);
      },
    );

    const label_uid = computed(() => {
      return generate_uid();
    });

    const command_in_suite_is_active = computed(() => {
      return (
        props.active_ag_test_command !== null &&
        props.ag_test_suite.ag_test_cases.findIndex(
          (test_case: AGTestCase) =>
            test_case.pk === props.active_ag_test_command!.ag_test_case,
        ) !== -1
      );
    });

    const is_open = computed(() => {
      return d_cases_are_visible.value;
    });

    const suite_is_active = computed(() => {
      return (
        props.active_ag_test_suite !== null &&
        props.active_ag_test_suite.pk === props.ag_test_suite.pk
      );
    });

    const duplicate_command_name = computed((): string => {
      const names = new Set();
      for (const new_command of d_new_commands.value) {
        if (names.has(new_command.name)) {
          return new_command.name;
        }
        names.add(new_command.name);
      }
      return "";
    });

    onBeforeUnmount(() => {
      void case_order_syncer.flush();
    });

    const on_active_ag_test_command_changed = (
      new_active_ag_test_command: AGTestCommand | null,
      old_active_ag_test_command: AGTestCommand | null,
    ) => {
      if (command_in_suite_is_active.value) {
        d_cases_are_visible.value = true;
      }
    };

    const format_ordinal_num = (index: number) => {
      if (index === 0) {
        return "First";
      }
      return index === 1 ? "Second" : "Third";
    };

    const update_ag_test_suite_panel_when_clicked = () => {
      if (!d_cases_are_visible.value) {
        d_cases_are_visible.value = true;
        emit("update_active_item", props.ag_test_suite);
      } else {
        if (suite_is_active.value) {
          d_cases_are_visible.value = false;
        } else if (command_in_suite_is_active.value) {
          emit("update_active_item", props.ag_test_suite);
        } else {
          emit("update_active_item", props.ag_test_suite);
        }
      }
    };

    const add_command = () => {
      if (d_new_commands.value.length === 1) {
        d_new_commands.value[0].name = d_new_case_name.value;
      }
      d_new_commands.value.push(new NewCommandFields({}));
    };

    const remove_command = (index: number) => {
      d_new_commands.value.splice(index, 1);
      if (d_new_commands.value.length === 1) {
        d_duplicate_command_name_in_case.value = false;
      }
    };

    const open_new_ag_test_case_modal = () => {
      emit("update_active_item", props.ag_test_suite);
      d_duplicate_command_name_in_case.value = false;
      d_new_case_name.value = "";
      d_show_new_ag_test_case_modal.value = true;
      void nextTick(() => {
        (<ValidatedInputExposed>new_case_name.value).focus();
      });
    };

    const move_ag_test_case = (index: number, delta: number) => {
      const cases = props.ag_test_suite.ag_test_cases;
      const prev_order = cases.slice();
      cases.splice(index + delta, 0, cases.splice(index, 1)[0]);
      case_order_syncer.schedule(cases, prev_order);
    };

    const create_ag_test_case = handle_api_errors_async(
      make_error_handler_func(new_ag_test_case_api_errors),
    )(async () => {
      try {
        d_creating_case.value = true;
        d_duplicate_command_name_in_case.value = false;
        if (d_new_commands.value.length === 1) {
          d_new_commands.value[0].name = d_new_case_name.value;
        } else {
          if (duplicate_command_name.value !== "") {
            d_duplicate_command_name_in_case.value = true;
            return;
          }
        }
        const api_errors = new_ag_test_case_api_errors.value as
          APIErrorsExposed | undefined;
        api_errors?.clear();
        const created_case = await AGTestCase.create(props.ag_test_suite!.pk, {
          name: d_new_case_name.value,
        });
        for (let i = 0; i < d_new_commands.value.length; ++i) {
          await AGTestCommand.create(created_case.pk, {
            name: d_new_commands.value[i].name,
            cmd: d_new_commands.value[i].cmd,
          });
        }
        (<ValidatedFormExposed>(
          create_ag_test_case_form.value
        )).reset_warning_state();
        d_show_new_ag_test_case_modal.value = false;
      } finally {
        d_creating_case.value = false;
      }
    });

    watch(
      () => props.active_ag_test_command,
      on_active_ag_test_command_changed,
    );

    return {
      d_pre_drag_case_order,
      d_show_new_ag_test_case_modal,
      d_add_case_form_is_valid,
      d_cases_are_visible,
      d_creating_case,
      d_duplicate_command_name_in_case,
      d_new_case_name,
      d_new_commands,
      is_not_empty,
      case_order_syncer,
      label_uid,
      command_in_suite_is_active,
      is_open,
      suite_is_active,
      duplicate_command_name,
      on_active_ag_test_command_changed,
      format_ordinal_num,
      update_ag_test_suite_panel_when_clicked,
      add_command,
      remove_command,
      open_new_ag_test_case_modal,
      move_ag_test_case,
      create_ag_test_case,
      new_case_name,
      new_ag_test_case_api_errors,
      create_ag_test_case_form,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;
@use "@/styles/button_styles.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/list_panels.scss" as *;
@use "@/styles/modal.scss" as *;
@use "./ag_tests.scss" as *;

@include list-panels($indentation: $panel-indentation);

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.remove-ag-test-command-suffix {
  margin-left: 0.375rem;
}

.remove-ag-test-command-button {
  @extend .flat-white-button;
  padding: 0.375rem 0.5rem;
}

.remove-ag-test-command-icon {
  padding: 0 0.25rem;
}

.add-ag-test-command-button {
  @extend .white-button;
  margin-left: auto;
}

.add-ag-test-command-button .fa-plus {
  padding-right: 0.25rem;
}

.panel-toggle {
  text-align: left;
}

.handle {
  cursor: grabbing;
}

.add-ag-test-case-button {
  background: none;
  border: none;
  padding: 0 0.25rem;
  cursor: pointer;
  color: inherit;

  &:disabled {
    opacity: 0.3;
    cursor: default;
  }
}

.duplicate-ag-test-command-msg {
  box-sizing: border-box;
  color: #721c24;
  display: inline-block;
  background-color: #f8d7da;
  border: 1px solid #f5c6cb;
  padding: 2px 10px;
  border-radius: 0.25rem;
  margin-top: 11px;
}
</style>
