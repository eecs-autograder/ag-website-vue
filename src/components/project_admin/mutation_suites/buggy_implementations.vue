<template>
  <div
    id="buggy-implementations-component"
    v-if="d_mutation_test_suite !== null"
  >
    <div class="form-field-wrapper">
      <label class="label" for="points-per-exposed-bug">
        Points per exposed bug
      </label>
      <validated-input
        ref="points_per_exposed_bug"
        input_id="points-per-exposed-bug"
        v-model="d_mutation_test_suite.points_per_exposed_bug"
        :aria_required="true"
        :validators="[
          is_not_empty,
          is_number,
          is_non_negative,
          has_less_than_or_equal_to_four_digits,
          has_less_than_or_equal_to_two_decimal_places,
        ]"
        input_style="max-width: 300px; width: 100%"
        @update:modelValue="$emit('update:modelValue', d_mutation_test_suite)"
      >
      </validated-input>
    </div>

    <div class="checkbox-input-container">
      <label class="label" id="override-max-points-label">
        <input
          id="override-max-points"
          type="checkbox"
          class="checkbox"
          @change="toggle_override_max_points"
          v-model="d_override_max_points"
        />
        Override max points
      </label>
    </div>

    <div v-if="d_override_max_points" class="form-field-wrapper">
      <label class="label" for="mutation-suite-max-points"> Max points </label>
      <validated-input
        ref="max_points"
        input_id="mutation-suite-max-points"
        v-model="d_mutation_test_suite.max_points"
        :aria_required="true"
        :validators="[is_not_empty, is_integer, is_non_negative]"
        :from_string_fn="string_to_num"
        input_style="max-width: 300px; width: 100%"
        @update:modelValue="$emit('update:modelValue', d_mutation_test_suite)"
      >
      </validated-input>
    </div>

    <div class="form-field-wrapper">
      <label class="label" for="max-num-student-tests">
        Max num student tests
      </label>
      <validated-input
        ref="max_num_student_tests"
        input_id="max-num-student-tests"
        v-model="d_mutation_test_suite.max_num_student_tests"
        :aria_required="true"
        :validators="[is_not_empty, is_integer, is_non_negative]"
        :from_string_fn="string_to_num"
        input_style="max-width: 300px; width: 100%"
        @update:modelValue="$emit('update:modelValue', d_mutation_test_suite)"
      >
      </validated-input>
    </div>

    <div class="form-field-wrapper">
      <label class="label" for="buggy-impl-names-input">
        Buggy Implementation Names
      </label>
      <div class="buggy-implementation-names-input-container">
        <textarea
          id="buggy-impl-names-input"
          ref="buggy_impl_names_input"
          class="input"
          @keydown.enter="add_buggy_implementation_names"
          v-model="d_buggy_impl_names_text"
        >
        </textarea>
        <div>
          <button
            id="add-buggy-impl-names-button"
            class="periwinkle-button"
            @click="add_buggy_implementation_names"
          >
            Add Names
          </button>
        </div>
      </div>
    </div>

    <div
      id="all-buggy-implementation-names"
      v-if="d_mutation_test_suite.buggy_impl_names.length !== 0"
    >
      <div
        v-for="(buggy_name, index) of d_mutation_test_suite.buggy_impl_names"
        :key="index"
        :class="[
          'buggy-implementation-row',
          { 'odd-buggy-implementation-row': index % 2 !== 0 },
        ]"
      >
        <span class="buggy-implementation-name">{{ buggy_name }}</span>
        <button
          type="button"
          class="unstyled-button remove-buggy-impl-name-container"
          :aria-label="`Remove ${buggy_name}`"
          @click="remove_buggy_implementation_name(index)"
        >
          <i
            class="fas fa-times remove-buggy-impl-name-icon"
            aria-hidden="true"
          ></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { MutationTestSuite } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import Toggle from "@/components/toggle.vue";
import ValidatedInput from "@/components/validated_input.vue";
import { deep_copy, format_datetime } from "@/utils";
import {
  is_integer,
  is_non_negative,
  is_not_empty,
  is_number,
  make_max_num_digits_validator,
  make_num_decimal_places_validator,
  string_to_num,
} from "@/validators";
import { PropType, Ref, ref, watch, defineComponent } from "vue";

export default defineComponent({
  name: "BuggyImplementations",
  components: {
    APIErrors,
    Toggle,
    ValidatedInput,
  },
  props: {
    modelValue: {
      type: Object as PropType<MutationTestSuite>,
      required: true,
    },
  },
  emits: ["update:modelValue"],
  setup(props, { emit }) {
    const has_less_than_or_equal_to_four_digits =
      make_max_num_digits_validator(4);

    const has_less_than_or_equal_to_two_decimal_places =
      make_num_decimal_places_validator(2);

    const d_buggy_impl_names_text = ref("");

    const d_mutation_test_suite = ref(null) as Ref<MutationTestSuite | null>;

    const d_saving = ref(false);

    const d_override_max_points = ref(false);

    const on_value_changed = (
      new_value: MutationTestSuite,
      old_value: MutationTestSuite,
    ) => {
      d_mutation_test_suite.value = deep_copy(new_value, MutationTestSuite);
    };

    const created = () => {
      d_mutation_test_suite.value = deep_copy(
        props.modelValue,
        MutationTestSuite,
      );
      d_override_max_points.value =
        d_mutation_test_suite.value!.max_points !== null;
      sort_buggy_impl_names();
    };

    const toggle_override_max_points = () => {
      if (d_override_max_points.value) {
        d_mutation_test_suite.value!.max_points = 0;
      } else {
        d_mutation_test_suite.value!.max_points = null;
      }
      emit("update:modelValue", d_mutation_test_suite.value);
    };

    const sort_buggy_impl_names = () => {
      d_mutation_test_suite.value!.buggy_impl_names.sort(
        (buggy_name_a: string, buggy_name_b: string) =>
          buggy_name_a.localeCompare(buggy_name_b, undefined, {
            numeric: true,
          }),
      );
    };

    const add_buggy_implementation_names = () => {
      const split_regex = /\s+/g;
      const replace_regex = /,+/g;
      const trimmed_input = d_buggy_impl_names_text.value.trim();
      if (trimmed_input.length === 0) {
        return;
      }
      let split_buggy_impl_names = trimmed_input
        .replace(replace_regex, " ")
        .split(split_regex);
      split_buggy_impl_names = split_buggy_impl_names.filter(
        (name: string) =>
          d_mutation_test_suite.value!.buggy_impl_names.findIndex(
            (buggy_name: string) => buggy_name === name,
          ) === -1 && name.trim() !== "",
      );
      for (const buggy_name of split_buggy_impl_names) {
        d_mutation_test_suite.value!.buggy_impl_names.push(buggy_name);
      }
      d_buggy_impl_names_text.value = "";
      emit("update:modelValue", d_mutation_test_suite.value);
      sort_buggy_impl_names();
    };

    const remove_buggy_implementation_name = (index: number) => {
      d_mutation_test_suite.value!.buggy_impl_names.splice(index, 1);
      emit("update:modelValue", d_mutation_test_suite.value);
    };

    created();

    watch(() => props.modelValue, on_value_changed, {
      deep: true,
    });

    return {
      is_integer,
      is_not_empty,
      is_number,
      has_less_than_or_equal_to_four_digits,
      has_less_than_or_equal_to_two_decimal_places,
      is_non_negative,
      string_to_num,
      format_datetime,
      d_buggy_impl_names_text,
      d_mutation_test_suite,
      d_saving,
      d_override_max_points,
      on_value_changed,
      toggle_override_max_points,
      sort_buggy_impl_names,
      add_buggy_implementation_names,
      remove_buggy_implementation_name,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/button_styles.scss" as *;
@use "@/styles/forms.scss" as *;

$periwinkle: hsl(220, 30%, 56%);

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

.buggy-implementation-names-input-container {
  .input {
    width: 100%;
    max-width: 300px;
  }
}

#all-buggy-implementation-names {
  border: 1px solid color.adjust($periwinkle, $lightness: 20%);
  display: inline-block;
}

.buggy-implementation-row {
  padding: 0.25rem 0.375rem 0.25rem 0.625rem;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: flex-start;

  .remove-buggy-impl-name-container {
    padding: 0 0.25rem;
  }

  .remove-buggy-impl-name-icon {
    color: color.adjust($periwinkle, $lightness: -20%);
  }
}

.odd-buggy-implementation-row {
  background-color: color.adjust($periwinkle, $lightness: 40%);
}

.buggy-implementation-name {
  color: color.adjust(black, $lightness: 40%);
  padding-right: 1.875rem;
}
</style>
