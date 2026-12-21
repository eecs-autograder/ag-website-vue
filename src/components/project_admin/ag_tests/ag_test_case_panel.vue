<template>
  <div>
    <div
      class="ag-test-case panel level-1"
      :class="{
        active:
          command_in_case_is_active && (!is_open || !has_multiple_commands),
      }"
    >
      <button
        type="button"
        class="panel-toggle unstyled-button"
        :aria-controls="
          has_multiple_commands ? `commands-container-${label_uid}` : ''
        "
        :aria-expanded="is_open"
        @click="update_ag_test_case_panel_when_clicked"
      >
        <div class="text">
          <i
            v-if="ag_test_case.ag_test_commands.length > 1"
            class="fas caret"
            :class="is_open ? 'fa-caret-down' : 'fa-caret-right'"
            aria-hidden="true"
          ></i>
          <span>{{ ag_test_case.name }}</span>
        </div>
      </button>

      <div class="icons">
        <i class="icon handle fas fa-arrows-alt" aria-hidden="true"></i>
        <MoveButtons
          :index="index"
          :count="case_count"
          @move_up="$emit('move_up')"
          @move_down="$emit('move_down')"
        />
        <div class="dropdown">
          <button
            type="button"
            class="menu-icon-button icon"
            aria-label="Test case options"
            @click.stop="$emit('update_active_item', ag_test_case)"
          >
            <i class="fas fa-ellipsis-h" aria-hidden="true"></i>
          </button>
          <div class="menu">
            <button
              ref="add_ag_test_command_menu_item"
              type="button"
              @click="open_new_ag_test_command_modal"
              class="menu-item"
            >
              <i class="fas fa-plus" aria-hidden="true"></i>
              <span class="menu-item-text">Add command</span>
            </button>
            <template>
              <div class="menu-divider"> </div>
              <button
                ref="edit_ag_test_case_menu_item"
                type="button"
                @click="d_show_ag_test_case_settings_modal = true"
                class="menu-item"
              >
                <i class="fas fa-pencil-alt" aria-hidden="true"></i>
                <span class="menu-item-text">Advanced test settings</span>
              </button>
            </template>
            <div class="menu-divider"> </div>
            <button
              ref="clone_ag_test_case_menu_item"
              type="button"
              @click="open_clone_ag_test_case_modal"
              class="menu-item"
            >
              <i class="far fa-copy" aria-hidden="true"></i>
              <span class="menu-item-text"> Clone test case </span>
            </button>
            <div class="menu-divider"> </div>
            <button
              ref="delete_ag_test_case_menu_item"
              type="button"
              @click="d_show_delete_ag_test_case_modal = true"
              class="menu-item"
            >
              <i class="fas fa-trash-alt" aria-hidden="true"></i>
              <span class="delete-ag-test-case-label menu-item-text">
                Delete test case
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <div
      :id="`commands-container-${label_uid}`"
      class="commands-container"
      v-show="is_open && has_multiple_commands"
    >
      <draggable
        ref="ag_test_command_order"
        v-model="ag_test_case.ag_test_commands"
        @start="
          d_pre_drag_command_order = ag_test_case.ag_test_commands.slice()
        "
        @change="
          command_order_syncer.schedule(
            ag_test_case.ag_test_commands,
            d_pre_drag_command_order,
          )
        "
        @end="$event.item.style.transform = 'none'"
        handle=".handle"
      >
        <AGTestCommandPanel
          v-for="(ag_test_command, cmd_index) of ag_test_case.ag_test_commands"
          :key="ag_test_command.pk"
          :ag_test_command="ag_test_command"
          :active_ag_test_command="active_ag_test_command"
          :index="cmd_index"
          :command_count="ag_test_case.ag_test_commands.length"
          @update_active_item="$emit('update_active_item', $event)"
          @move_up="move_command(cmd_index, -1)"
          @move_down="move_command(cmd_index, 1)"
        >
        </AGTestCommandPanel>
      </draggable>
    </div>

    <modal
      v-if="d_show_new_ag_test_command_modal"
      @close="d_show_new_ag_test_command_modal = false"
      ref="new_ag_test_command_modal"
      click_outside_to_close
      aria_label="Add command"
      size="medium"
    >
      <div class="modal-header"> Add Command </div>
      <validated-form
        ref="add_ag_test_command_form"
        autocomplete="off"
        spellcheck="false"
        @submit="add_ag_test_command"
        @form_validity_changed="d_add_command_form_is_valid = $event"
      >
        <div class="form-field-wrapper">
          <label class="label" :for="`new-command-name-${label_uid}`">
            Command name
          </label>
          <validated-input
            ref="new_ag_test_command_name"
            v-model="d_new_command_name"
            :aria_required="true"
            :validators="[is_not_empty]"
            :input_id="`new-command-name-${label_uid}`"
          >
          </validated-input>
        </div>
        <div class="form-field-wrapper">
          <label class="label" :for="`new-command-${label_uid}`">Command</label>
          <validated-input
            ref="new_ag_test_command"
            v-model="d_new_command"
            :aria_required="true"
            :validators="[is_not_empty]"
            :input_id="`new-command-${label_uid}`"
          >
          </validated-input>
        </div>

        <APIErrors ref="new_command_api_errors"></APIErrors>

        <div class="modal-button-footer">
          <button
            class="modal-create-button"
            type="submit"
            :disabled="!d_add_command_form_is_valid || d_adding_command"
          >
            Add Command
          </button>
        </div>
      </validated-form>
    </modal>

    <modal
      v-if="d_show_clone_ag_test_case_modal"
      @close="d_show_clone_ag_test_case_modal = false"
      ref="clone_ag_test_case_modal"
      size="large"
      click_outside_to_close
      :aria_label="`Clone ${ag_test_case.name}`"
      include_closing_x
    >
      <div class="modal-header">Clone "{{ ag_test_case.name }}"</div>
      <validated-form
        ref="clone_ag_test_case_form"
        autocomplete="off"
        spellcheck="false"
        @submit="clone_ag_test_case"
        @form_validity_changed="d_clone_case_form_is_valid = $event"
      >
        <div class="form-field-wrapper">
          <label class="label" :for="`clone-case-name-${label_uid}`"
            >Case Name</label
          >
          <validated-input
            ref="ag_test_case_clone_name"
            v-model="d_cloned_case_name"
            :aria_required="true"
            :validators="[is_not_empty]"
            :input_id="`clone-case-name-${label_uid}`"
          >
          </validated-input>
        </div>
        <APIErrors ref="clone_case_api_errors"></APIErrors>
        <div class="modal-button-footer">
          <button
            class="save-button"
            ref="modal_clone_ag_test_case_button"
            type="submit"
            :disabled="d_cloning || !d_clone_case_form_is_valid"
          >
            Clone Test Case
          </button>
        </div>
      </validated-form>
    </modal>

    <modal
      v-if="d_show_delete_ag_test_case_modal"
      @close="d_show_delete_ag_test_case_modal = false"
      ref="delete_ag_test_case_modal"
      size="large"
      click_outside_to_close
      :aria_labelledby="`delete-ag-test-case-modal-title-${label_uid}`"
      :aria_describedby="`delete-ag-test-case-modal-description-${label_uid}`"
      :initial_focus="`#delete-ag-test-case-modal-title-${label_uid}`"
    >
      <h2
        :id="`delete-ag-test-case-modal-title-${label_uid}`"
        class="modal-header"
        tabindex="-1"
        >Confirm Delete</h2
      >

      <div :id="`delete-ag-test-case-modal-description-${label_uid}`">
        Are you sure you want to delete the test case:
        <span class="item-to-delete">{{ ag_test_case.name }}</span>?
        <br /><br />
        This will delete all associated run results. <br />
        <b>THIS ACTION CANNOT BE UNDONE.</b>
      </div>

      <APIErrors ref="delete_errors"></APIErrors>
      <div class="modal-button-footer">
        <button
          class="modal-delete-button"
          :disabled="d_deleting"
          @click="delete_ag_test_case()"
        >
          Delete
        </button>

        <button
          class="modal-cancel-button"
          @click="d_show_delete_ag_test_case_modal = false"
        >
          Cancel
        </button>
      </div>
    </modal>

    <modal
      v-if="d_show_ag_test_case_settings_modal"
      @close="d_show_ag_test_case_settings_modal = false"
      ref="ag_test_case_settings_modal"
      size="large"
      aria_label="Advanced test case settings"
      click_outside_to_close
    >
      <div class="modal-header"> Advanced Test Case Settings </div>
      <AGTestCaseSettings :ag_test_case="ag_test_case"></AGTestCaseSettings>
    </modal>
  </div>
</template>

<script lang="ts">
import Draggable from "vuedraggable";
import { AGTestCase, AGTestCommand, AGTestSuite } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import ContextMenu from "@/components/context_menu/context_menu.vue";
import ContextMenuItem from "@/components/context_menu/context_menu_item.vue";
import Modal from "@/components/modal.vue";
import MoveButtons from "@/components/MoveButtons.vue";
import AGTestCaseSettings from "@/components/project_admin/ag_tests/ag_test_case_settings.vue";
import AGTestCommandPanel from "@/components/project_admin/ag_tests/ag_test_command_panel.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
  ValidatorResponse,
} from "@/components/validated_input.vue";
import {
  GlobalErrorsSubject,
  new_handle_api_errors_async,
  new_handle_global_errors_async,
  new_make_error_handler_func,
} from "@/error_handling";
import { OrderSyncer } from "@/order_syncer";
import { generate_uid, toggle } from "@/utils";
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

export default defineComponent({
  name: "AGTestCasePanel",
  components: {
    APIErrors,
    AGTestCaseSettings,
    AGTestCommandPanel,
    ContextMenu,
    ContextMenuItem,
    Draggable,
    Modal,
    MoveButtons,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    ag_test_case: {
      type: Object as PropType<AGTestCase>,
      required: true,
    },
    ag_test_suite: {
      type: Object as PropType<AGTestSuite>,
      required: true,
    },
    active_ag_test_command: {
      type: Object as PropType<AGTestCommand | null>,
      required: false,
    },
    index: {
      type: Number,
      required: true,
    },
    case_count: {
      type: Number,
      required: true,
    },
  },
  emits: ["update_active_item", "move_up", "move_down"],
  setup(props, { emit }) {
    const new_ag_test_command_name = ref(
      null,
    ) as Ref<ValidatedInputExposed | null>;

    const ag_test_case_clone_name = ref(
      null,
    ) as Ref<ValidatedInputExposed | null>;

    const delete_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const clone_case_api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const new_command_api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_pre_drag_command_order = ref([]) as Ref<AGTestCommand[]>;

    const command_order_syncer = new OrderSyncer<AGTestCommand>(
      (cmds) =>
        AGTestCommand.update_order(
          props.ag_test_case.pk,
          cmds.map((cmd) => cmd.pk),
        ),
      (saved) => {
        props.ag_test_case.ag_test_commands = saved.slice();
      },
      (e) => {
        GlobalErrorsSubject.get_instance().report_error(e);
      },
    );

    const d_add_command_form_is_valid = ref(false);

    const d_clone_case_form_is_valid = ref(true);

    const d_adding_command = ref(false);

    const d_cloning = ref(false);

    const d_deleting = ref(false);

    const d_show_ag_test_case_settings_modal = ref(false);

    const d_show_new_ag_test_command_modal = ref(false);

    const d_show_clone_ag_test_case_modal = ref(false);

    const d_show_delete_ag_test_case_modal = ref(false);

    const d_new_command_name = ref("");

    const d_new_command = ref("");

    const d_cloned_case_name = ref<string>("");

    const d_commands_are_visible = ref(false);

    const label_uid = computed(() => {
      return generate_uid();
    });

    const commands_are_visible = computed(() => {
      return d_commands_are_visible.value;
    });

    const has_multiple_commands = computed(() => {
      return props.ag_test_case.ag_test_commands.length > 1;
    });

    const command_in_case_is_active = computed(() => {
      return (
        props.active_ag_test_command !== null &&
        props.active_ag_test_command.ag_test_case === props.ag_test_case.pk
      );
    });

    const is_open = computed(() => {
      return d_commands_are_visible.value;
    });

    onBeforeUnmount(() => {
      command_order_syncer.flush();
    });

    const on_active_ag_test_command_changed = (
      new_active_ag_test_command: AGTestCommand,
      old_active_ag_test_command: AGTestCommand,
    ) => {
      if (
        props.active_ag_test_command !== null &&
        new_active_ag_test_command.ag_test_case === props.ag_test_case.pk
      ) {
        d_commands_are_visible.value = true;
      }
    };

    const created = () => {
      if (command_in_case_is_active.value) {
        d_commands_are_visible.value = true;
      }
    };

    const open_new_ag_test_command_modal = () => {
      d_new_command.value = "";
      d_new_command_name.value = "";
      d_show_new_ag_test_command_modal.value = true;
      nextTick(() => {
        (<ValidatedInputExposed>new_ag_test_command_name.value).focus();
      });
    };

    const open_clone_ag_test_case_modal = () => {
      d_cloned_case_name.value = props.ag_test_case.name;
      d_show_clone_ag_test_case_modal.value = true;
      nextTick(() => {
        (<ValidatedInputExposed>ag_test_case_clone_name.value).focus({
          select: true,
        });
      });
    };

    const update_ag_test_case_panel_when_clicked = () => {
      if (!d_commands_are_visible.value) {
        if (command_in_case_is_active.value) {
          d_commands_are_visible.value = true;
        } else {
          d_commands_are_visible.value = true;
          emit("update_active_item", props.ag_test_case);
        }
      } else {
        if (!command_in_case_is_active.value) {
          emit("update_active_item", props.ag_test_case);
        } else {
          d_commands_are_visible.value = false;
        }
      }
    };

    const delete_ag_test_case = new_handle_api_errors_async(
      new_make_error_handler_func(delete_errors),
    )(() => {
      return toggle(d_deleting, "value", async () => {
        await props.ag_test_case.delete();
        d_show_delete_ag_test_case_modal.value = false;
      });
    });

    const clone_ag_test_case = new_handle_api_errors_async(
      new_make_error_handler_func(clone_case_api_errors),
    )(async () => {
      try {
        d_cloning.value = true;
        await props.ag_test_case.copy(d_cloned_case_name.value);
        d_show_clone_ag_test_case_modal.value = false;
      } finally {
        d_cloning.value = false;
      }
    });

    const move_command = (index: number, delta: number) => {
      const cmds = props.ag_test_case.ag_test_commands;
      const prev_order = cmds.slice();
      cmds.splice(index + delta, 0, cmds.splice(index, 1)[0]);
      command_order_syncer.schedule(cmds, prev_order);
    };

    const add_ag_test_command = new_handle_api_errors_async(
      new_make_error_handler_func(new_command_api_errors),
    )(async () => {
      try {
        d_adding_command.value = true;
        await AGTestCommand.create(props.ag_test_case!.pk, {
          name: d_new_command_name.value,
          cmd: d_new_command.value,
        });
        d_show_new_ag_test_command_modal.value = false;
      } finally {
        d_adding_command.value = false;
      }
    });

    created();

    watch(
      () => props.active_ag_test_command,
      on_active_ag_test_command_changed,
    );

    return {
      d_pre_drag_command_order,
      is_not_empty,
      command_order_syncer,
      d_add_command_form_is_valid,
      d_clone_case_form_is_valid,
      d_adding_command,
      d_cloning,
      d_deleting,
      d_show_ag_test_case_settings_modal,
      d_show_new_ag_test_command_modal,
      d_show_clone_ag_test_case_modal,
      d_show_delete_ag_test_case_modal,
      d_new_command_name,
      d_new_command,
      d_cloned_case_name,
      d_commands_are_visible,
      label_uid,
      commands_are_visible,
      has_multiple_commands,
      command_in_case_is_active,
      is_open,
      on_active_ag_test_command_changed,
      open_new_ag_test_command_modal,
      open_clone_ag_test_case_modal,
      update_ag_test_case_panel_when_clicked,
      delete_ag_test_case,
      clone_ag_test_case,
      move_command,
      add_ag_test_command,
      new_ag_test_command_name,
      ag_test_case_clone_name,
      delete_errors,
      clone_case_api_errors,
      new_command_api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/button_styles.scss";
@import "@/styles/colors.scss";
@import "@/styles/list_panels.scss";
@import "@/styles/forms.scss";
@import "@/styles/modal.scss";
@import "@/styles/static_dropdown.scss";

@import "./ag_tests.scss";

* {
  box-sizing: border-box;
}

.delete-ag-test-case-label {
  color: $warning-red;
}

@include list-panels($indentation: $panel-indentation);

.panel-toggle {
  text-align: left;
}

.handle {
  cursor: grabbing;
}

.dropdown {
  color: black; // For when the case panel is active
  @include static-dropdown($open-on-hover: true, $orient-right: true);

  .menu-icon-button {
    background: none;
    border: none;
    padding: 0 0.25rem;
    cursor: pointer;
    color: inherit;
  }

  .menu-item {
    background: none;
    border: none;
    width: 100%;
    text-align: left;
    padding: 0.375rem;
    cursor: pointer;
    color: inherit;
  }
}

.menu-item-text {
  margin-left: 0.625rem;
}
</style>
