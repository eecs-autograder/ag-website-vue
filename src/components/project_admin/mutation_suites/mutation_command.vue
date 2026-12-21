<template>
  <div class="mutation-command-component">
    <div class="command-label">
      <slot name="command-label"></slot>
    </div>
    <div class="command-content">
      <div class="form-field-wrapper" v-if="include_command_name_input">
        <label class="label" :for="`mutation-command-name-${label_uid}`">
          Name
        </label>
        <validated-input
          ref="name"
          :input_id="`mutation-command-name-${label_uid}`"
          v-model="d_ag_command!.name"
          :aria_required="true"
          :validators="[is_not_empty]"
          input_style="width: 100%"
          @update:modelValue="$emit('update:modelValue', d_ag_command)"
        >
        </validated-input>
      </div>

      <div class="form-field-wrapper">
        <label class="label" :for="`mutation-command-cmd-${label_uid}`">
          Command
        </label>
        <validated-input
          ref="cmd"
          :input_id="`mutation-command-cmd-${label_uid}`"
          v-model="d_ag_command!.cmd"
          :aria_required="true"
          :validators="[is_not_empty]"
          input_style="width: 100%"
          @update:modelValue="$emit('update:modelValue', d_ag_command)"
        >
        </validated-input>
      </div>

      <button
        type="button"
        class="unstyled-button resource-limits-label"
        :aria-expanded="d_is_open"
        :aria-controls="`resource-limits-${label_uid}`"
        @click="toggle_is_open"
      >
        <i
          v-if="d_is_open"
          class="fas fa-caret-down caret-down"
          aria-hidden="true"
        ></i>
        <i v-else class="fas fa-caret-right caret-right" aria-hidden="true"></i>
        <span class="header-text"> Resource Limits </span>
      </button>

      <resource-limit-settings
        v-show="d_is_open"
        :id="`resource-limits-${label_uid}`"
        :resource_limits="d_ag_command!"
        @field_change="
          Object.assign(d_ag_command!, $event);
          $emit('update:modelValue', d_ag_command);
        "
      >
      </resource-limit-settings>
    </div>
  </div>
</template>

<script lang="ts">
import { AGCommand } from "ag-client-typescript";
import ResourceLimitSettings from "@/components/project_admin/resource_limit_settings.vue";
import ValidatedInput from "@/components/validated_input.vue";
import { generate_uid } from "@/utils";
import {
  is_integer,
  is_non_negative,
  is_not_empty,
  make_min_value_validator,
  string_to_num,
} from "@/validators";
import { PropType, Ref, ref, computed, watch, defineComponent } from "vue";

export default defineComponent({
  name: "MutationCommand",
  components: {
    ResourceLimitSettings,
    ValidatedInput,
  },
  props: {
    modelValue: {
      type: Object as PropType<AGCommand>,
      required: true,
    },
    include_command_name_input: {
      type: Boolean,
      default: false,
    },
  },
  emits: ["update:modelValue"],
  setup(props) {
    const d_is_open = ref(false);

    const d_ag_command = ref(null) as Ref<AGCommand | null>;

    const is_greater_than_or_equal_to_one = make_min_value_validator(1);

    const label_uid = computed(() => {
      return generate_uid();
    });

    const toggle_is_open = () => {
      d_is_open.value = !d_is_open.value;
    };

    const on_value_changed = (new_value: AGCommand, old_value: AGCommand) => {
      d_ag_command.value = JSON.parse(JSON.stringify(new_value));
    };

    const created = () => {
      d_ag_command.value = JSON.parse(JSON.stringify(props.modelValue));
    };

    created();

    watch(() => props.modelValue, on_value_changed);

    return {
      d_is_open,
      d_ag_command,
      is_not_empty,
      is_integer,
      is_non_negative,
      is_greater_than_or_equal_to_one,
      string_to_num,
      label_uid,
      toggle_is_open,
      on_value_changed,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;
@use "@/styles/button_styles.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/section_header.scss" as *;

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

.caret-down,
.caret-right {
  font-size: 0.875rem;
}

.command-label {
  align-items: center;
  display: flex;
  font-size: 1.125rem;
  font-weight: bold;
  margin-bottom: 0.25rem;
}

.resource-limits-label {
  @include collapsible-section-header(
    $pad-text: true,
    $line-color: $stormy-gray-light
  );

  font-size: 0.875rem;
  margin-bottom: 0.5rem;
  width: 100%;
  text-align: left;
}

.unit-of-measurement {
  font-size: 0.875rem;
  padding-left: 0.625rem;
}
</style>
