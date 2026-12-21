<template>
  <!--
    This component provides a common abstraction for form segments
    that contain resource limit data.

    This component does NOT support v-model. See below for usage.

    USAGE:

    <resource-limit-settings
      :resource_limits="my_command"
      @field_change="Object.assign(my_command, $event)"></resource-limit-settings>
  -->

  <div class="resource-limit-settings">
    <div class="form-field-wrapper">
      <label class="label" for="input-time-limit"> Time limit </label>
      <validated-input
        ref="time_limit"
        input_id="input-time-limit"
        v-model="d_resource_limits!.time_limit"
        @update:modelValue="$emit('field_change', d_resource_limits)"
        input_style="width: 150px;"
        :aria_required="true"
        :validators="[
          is_not_empty,
          is_integer,
          is_greater_than_or_equal_to_one,
          max_command_timeout_validator,
        ]"
        :from_string_fn="string_to_num"
      >
        <template #suffix>
          <div class="unit-suffix"> seconds </div>
        </template>
      </validated-input>
    </div>

    <info-blurb>
      The options below can be used to apply stricter resource limits for
      pedagogical purposes.<br />
      We apply separate limits to preserve system integrity.
    </info-blurb>

    <div class="form-field-wrapper">
      <div class="checkbox-input-container">
        <label class="label">
          <input
            data-testid="limit_virtual_memory"
            type="checkbox"
            class="checkbox"
            v-model="d_resource_limits!.use_virtual_memory_limit"
            @change="$emit('field_change', d_resource_limits)"
          />
          Limit virtual memory
          <tooltip width="large">
            Limiting virtual memory can sometimes provide cleaner error messages
            when the test uses too much memory.<br />
            Note: Some programs (Java applications, for example) may crash
            prematurely if the virtual memory limit is too small.
          </tooltip>
        </label>
      </div>
      <div v-if="d_resource_limits!.use_virtual_memory_limit">
        <label class="label" for="input-virtual-memory-limit"
          >Virtual memory limit</label
        >
        <validated-input
          ref="virtual_memory_limit"
          input_id="input-virtual-memory-limit"
          :modelValue="
            Math.floor(
              d_resource_limits!.virtual_memory_limit / Math.pow(10, 6),
            )
          "
          @update:modelValue="
            d_resource_limits!.virtual_memory_limit = $event * Math.pow(10, 6);
            $emit('field_change', d_resource_limits);
          "
          input_style="width: 100px;"
          :aria_required="true"
          :validators="[
            is_not_empty,
            is_integer,
            is_greater_than_or_equal_to_one,
          ]"
          :from_string_fn="string_to_num"
        >
          <template #suffix>
            <div class="unit-suffix"> MB </div>
          </template>
        </validated-input>
      </div>
    </div>

    <div class="form-field-wrapper">
      <div class="checkbox-input-container">
        <label class="label">
          <input
            data-testid="block_process_spawn"
            type="checkbox"
            class="checkbox"
            v-model="d_resource_limits!.block_process_spawn"
            @change="$emit('field_change', d_resource_limits)"
          />
          Block subprocess spawning
          <tooltip width="large">
            Only use this option if you know that your test does not need to
            spawn subprocesses to work correctly.
          </tooltip>
        </label>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import InfoBlurb from "@/components/InfoBlurb.vue";
import Tooltip from "@/components/tooltip.vue";
import ValidatedInput from "@/components/validated_input.vue";
import { MAX_COMMAND_TIMEOUT } from "@/constants";
import {
  is_integer,
  is_not_empty,
  make_max_value_validator,
  make_min_value_validator,
  string_to_num,
} from "@/validators";
import { PropType, Ref, ref, watch, defineComponent } from "vue";

class ResourceLimits {
  time_limit: number;
  use_virtual_memory_limit: boolean;
  virtual_memory_limit: number;
  block_process_spawn: boolean;
  constructor(args: ResourceLimits) {
    this.time_limit = args.time_limit;
    this.use_virtual_memory_limit = args.use_virtual_memory_limit;
    this.virtual_memory_limit = args.virtual_memory_limit;
    this.block_process_spawn = args.block_process_spawn;
  }
}

export default defineComponent({
  name: "ResourceLimitSettings",
  components: {
    InfoBlurb,
    Tooltip,
    ValidatedInput,
  },
  props: {
    resource_limits: {
      type: null as unknown as PropType<ResourceLimits>,
      required: true,
    },
  },
  emits: ["field_change"],
  setup(props) {
    const d_resource_limits = ref(null) as Ref<ResourceLimits | null>;

    const is_greater_than_or_equal_to_zero = make_min_value_validator(0);

    const is_greater_than_or_equal_to_one = make_min_value_validator(1);

    const is_less_than_or_equal_to_zero = make_max_value_validator(0);

    const max_command_timeout_validator =
      make_max_value_validator(MAX_COMMAND_TIMEOUT);

    const created = () => {
      d_resource_limits.value = new ResourceLimits(props.resource_limits);
    };

    const on_suite_changed = (
      new_value: ResourceLimits,
      old_value: ResourceLimits,
    ) => {
      d_resource_limits.value = new ResourceLimits(new_value);
    };

    created();

    watch(() => props.resource_limits, on_suite_changed, {
      deep: true,
    });

    return {
      d_resource_limits,
      is_not_empty,
      is_integer,
      is_greater_than_or_equal_to_zero,
      is_greater_than_or_equal_to_one,
      is_less_than_or_equal_to_zero,
      string_to_num,
      max_command_timeout_validator,
      on_suite_changed,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.unit-suffix {
  padding-left: 0.5rem;
  font-size: 0.875rem;
}

.form-field-wrapper {
  margin-bottom: 1rem;
}

.advanced-limits-info {
  margin: 1rem 0;
  font-size: 0.875rem;
}

.fa-info-circle {
  color: $ocean-blue;
}
</style>
