<template>
  <div id="mutation-commands-component">
    <div class="checkbox-input-container">
      <label class="label" id="use-setup-command-label">
        <input
          id="use-setup-command"
          type="checkbox"
          class="checkbox"
          @change="$emit('update:modelValue', d_mutation_test_suite)"
          v-model="d_mutation_test_suite.use_setup_command"
        />
        Use Setup Command
      </label>
    </div>

    <div
      class="mutation-command-container"
      v-if="d_mutation_test_suite.use_setup_command"
    >
      <mutation-command
        ref="setup_command"
        id="setup-command"
        v-model="d_mutation_test_suite.setup_command"
        include_command_name_input
        @form_validity_changed="d_setup_command_is_valid = $event"
        @update:modelValue="$emit('update:modelValue', d_mutation_test_suite)"
      >
        <template v-slot:command-label> 1. Setup </template>
      </mutation-command>
    </div>

    <div class="mutation-command-container">
      <mutation-command
        ref="get_student_test_names_command"
        id="get-student-test-names-command"
        v-model="d_mutation_test_suite.get_student_test_names_command"
        @update:modelValue="$emit('update:modelValue', d_mutation_test_suite)"
        @form_validity_changed="
          d_get_student_test_names_command_is_valid = $event
        "
      >
        <template v-slot:command-label>
          2. Discover student test names
          <tooltip width="large" placement="top">
            This command should print a whitespace-separated list of student
            test names to standard out. <br />
            This is often as simple as "ls test*.cpp"
          </tooltip>
        </template>
      </mutation-command>
    </div>

    <div class="mutation-command-container">
      <mutation-command
        ref="student_test_validity_check_command"
        id="student-test-validity-check-command"
        v-model="d_mutation_test_suite.student_test_validity_check_command"
        @update:modelValue="$emit('update:modelValue', d_mutation_test_suite)"
        @form_validity_changed="d_student_test_validity_check_is_valid = $event"
      >
        <template v-slot:command-label>
          3. Check for false positives
          <tooltip width="large" placement="top">
            This command will be run once for every discovered student test,
            with the name of that test substituted for ${student_test_name}.
            <br />
            If the command exits nonzero, that student test will be flagged as a
            false positive.
          </tooltip>
        </template>
      </mutation-command>
    </div>

    <div class="mutation-command-container">
      <mutation-command
        ref="grade_buggy_impl_command"
        id="grade-buggy-impl-command"
        v-model="d_mutation_test_suite.grade_buggy_impl_command"
        @update:modelValue="$emit('update:modelValue', d_mutation_test_suite)"
        @form_validity_changed="d_grade_buggy_impl_command_is_valid = $event"
      >
        <template v-slot:command-label>
          4. Run student tests with buggy implementations
          <tooltip width="large" placement="top">
            This command is run once for every buggy impl, student test pair,
            with the test name substituted for ${student_test_name} and the bug
            name substituted for ${buggy_impl_name}.<br />
            Student tests with false positives are excluded. <br />
            If the command exits nonzero, the buggy impl is marked as exposed,
            and the process skips ahead to the next bug.
          </tooltip>
        </template>
      </mutation-command>
    </div>
  </div>
</template>

<script lang="ts">
import { MutationTestSuite } from "ag-client-typescript";
import MutationCommand from "@/components/project_admin/mutation_suites/mutation_command.vue";
import Tooltip from "@/components/tooltip.vue";
import { deep_copy, format_datetime } from "@/utils";
import { is_not_empty } from "@/validators";
import { PropType, Ref, ref, watch, defineComponent } from "vue";

export default defineComponent({
  name: "MutationCommands",
  components: {
    MutationCommand,
    Tooltip,
  },
  props: {
    modelValue: {
      type: Object as PropType<MutationTestSuite>,
      required: true,
    },
  },
  emits: ["update:modelValue"],
  setup(props) {
    const d_mutation_test_suite = ref(null) as Ref<MutationTestSuite | null>;

    const on_value_changed = (
      new_val: MutationTestSuite,
      old_val: MutationTestSuite,
    ) => {
      d_mutation_test_suite.value = deep_copy(new_val, MutationTestSuite);
    };

    const created = () => {
      d_mutation_test_suite.value = deep_copy(
        props.modelValue,
        MutationTestSuite,
      );
    };

    created();

    watch(() => props.modelValue, on_value_changed, {
      deep: true,
    });

    return {
      is_not_empty,
      format_datetime,
      d_mutation_test_suite,
      on_value_changed,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/forms.scss";

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

.mutation-command-container {
  margin-bottom: 1.25rem;
}

.mutation-command-container:last-child {
  margin-bottom: 0;
}

#use-setup-command-label {
  font-size: 1rem;
  margin-bottom: 0.75rem;
}
</style>
