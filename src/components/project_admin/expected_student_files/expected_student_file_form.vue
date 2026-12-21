<template>
  <validated-form
    ref="expected_student_file_form"
    autocomplete="off"
    spellcheck="false"
    @submit="submit_form"
    @form_validity_changed="$emit('on_form_validity_changed', $event)"
  >
    <div class="input-wrapper">
      <label class="input-label" :for="`filename-${label_uuid}`">
        Filename
      </label>
      <validated-input
        ref="pattern"
        v-model="d_expected_student_file.pattern"
        :aria_required="true"
        :validators="[is_not_empty]"
        :input_id="`filename-${label_uuid}`"
        input_style="border-width: 1px; margin-top: 4px;"
      >
      </validated-input>
    </div>

    <div class="exact-match-container">
      <div class="radio-input">
        <label class="exact-match-label">
          <input
            ref="exact_match_button"
            type="radio"
            data-testid="exact_match_button"
            :disabled="wildcard_is_present"
            :value="true"
            v-model="d_exact_match"
          />
          Exact Match
        </label>
      </div>
      <div class="radio-input">
        <label class="wildcard-label">
          <input
            ref="not_exact_match_button"
            type="radio"
            data-testid="not_exact_match_button"
            :value="false"
            v-model="d_exact_match"
          />
          Shell Wildcard
          <tooltip placement="top" width="large">
            Shell-style wildcards can be used to allow students to submit
            multiple files that match a pattern, e.g. test_*.cpp. <br /><br />
            The special characters supported are the same as those used by
            Python's fnmatch function.
          </tooltip>
        </label>
      </div>
    </div>

    <div v-if="!d_exact_match || wildcard_is_present" class="min-max-container">
      <div class="input-wrapper">
        <label class="input-label" :for="`min-matches-${label_uuid}`">
          Minimum number of matches
        </label>
        <validated-input
          ref="min_num_matches"
          v-model="d_expected_student_file.min_num_matches"
          :aria_required="true"
          :validators="[is_not_empty, is_number, is_non_negative]"
          :input_id="`min-matches-${label_uuid}`"
          input_style="width: 75px; border-width: 1px; margin-top: 4px;"
        >
        </validated-input>
      </div>

      <div class="input-wrapper">
        <label class="input-label" :for="`max-matches-${label_uuid}`">
          Maximum number of matches
        </label>
        <validated-input
          ref="max_num_matches"
          v-model="d_expected_student_file.max_num_matches"
          :aria_required="true"
          :validators="[is_not_empty, is_number]"
          :input_id="`max-matches-${label_uuid}`"
          input_style="width: 75px; border-width: 1px; margin-top: 4px;"
        >
        </validated-input>
      </div>
    </div>

    <slot name="form_footer"></slot>
  </validated-form>
</template>

<script lang="ts">
import { NewExpectedStudentFileData } from "ag-client-typescript";
import Tooltip from "@/components/tooltip.vue";
import ValidatedForm, {
  ValidatedFormExposed,
} from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
} from "@/components/validated_input.vue";
import { generate_uid } from "@/utils";
import { is_non_negative, is_not_empty, is_number } from "@/validators";
import { PropType, Ref, ref, computed, watch, defineComponent } from "vue";

export class ExpectedStudentFileFormData implements NewExpectedStudentFileData {
  pattern: string;
  min_num_matches: number;
  max_num_matches: number;
  constructor({
    pattern = "",
    min_num_matches = 1,
    max_num_matches = 1,
  }: {
    pattern?: string;
    min_num_matches?: number;
    max_num_matches?: number;
  }) {
    this.pattern = pattern;
    this.min_num_matches = min_num_matches;
    this.max_num_matches = max_num_matches;
  }
}

export default defineComponent({
  name: "ExpectedStudentFileForm",
  components: {
    Tooltip,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    expected_student_file: {
      type: null as unknown as PropType<ExpectedStudentFileFormData>,
      default: () => new ExpectedStudentFileFormData({}),
    },
  },
  emits: ["submit", "on_form_validity_changed"],
  setup(props, { emit }) {
    const pattern = ref(null) as Ref<ValidatedInputExposed | null>;

    const expected_student_file_form = ref(
      null,
    ) as Ref<ValidatedFormExposed | null>;

    const d_expected_student_file = ref(
      new ExpectedStudentFileFormData({}),
    ) as Ref<ExpectedStudentFileFormData>;

    const d_exact_match = ref(true);

    const label_uuid = computed(() => {
      return generate_uid();
    });

    const wildcard_is_present = computed(() => {
      return d_expected_student_file.value.pattern.match("[*?![\\]]") !== null;
    });

    const created = () => {
      d_expected_student_file.value = new ExpectedStudentFileFormData(
        props.expected_student_file,
      );
    };

    const focus = () => {
      (<ValidatedInputExposed>pattern.value).focus({
        select: true,
      });
    };

    const on_wildcard_is_present_changed = (
      new_val: boolean,
      old_val: boolean,
    ) => {
      if (new_val) {
        d_exact_match.value = false;
      }
    };

    const submit_form = () => {
      if (d_exact_match.value || !wildcard_is_present.value) {
        d_expected_student_file.value.min_num_matches = 1;
        d_expected_student_file.value.max_num_matches = 1;
      }
      emit("submit", d_expected_student_file.value);
    };

    const reset = () => {
      (<ValidatedFormExposed>(
        expected_student_file_form.value
      )).reset_warning_state();
      d_expected_student_file.value = new ExpectedStudentFileFormData(
        props.expected_student_file,
      );
    };

    created();

    watch(() => wildcard_is_present.value, on_wildcard_is_present_changed);

    return {
      d_expected_student_file,
      d_exact_match,
      is_non_negative,
      is_not_empty,
      is_number,
      label_uuid,
      wildcard_is_present,
      focus,
      on_wildcard_is_present_changed,
      submit_form,
      reset,
      pattern,
      expected_student_file_form,
    };
  },
});
</script>

<style lang="scss" scoped>
.radio-input {
  display: inline-block;
  padding: 4px 0;
}

.exact-match-container {
  padding: 4px 0 0 0;
}

.exact-match-container label {
  padding-left: 3px;
}

.exact-match-label {
  padding-right: 50px;
}

.min-max-container {
  padding-bottom: 5px;
}

.input-wrapper {
  padding: 10px 0 5px 0;
}

.input-label {
  font-size: 16px;
  font-weight: 500;
}
</style>
