<template>
  <validated-form
    ref="form"
    @submit="submit"
    @form_validity_changed="$emit('form_validity_changed', $event)"
  >
    <div class="form-field-wrapper">
      <label class="label" :for="`criterion-name-${component_uid}`">Name</label>
      <validated-input
        v-model="d_form_data.short_description"
        :input_id="`criterion-name-${component_uid}`"
        ref="short_description"
        :aria_required="true"
        :validators="[is_not_empty]"
      ></validated-input>
    </div>

    <div class="form-field-wrapper">
      <label class="label" :for="`criterion-points-${component_uid}`"
        >Points</label
      >
      <validated-input
        v-model="d_form_data.points"
        ref="points"
        :input_id="`criterion-points-${component_uid}`"
        :aria_required="true"
        :validators="[is_not_empty, is_integer]"
        :from_string_fn="string_to_num"
      ></validated-input>
    </div>

    <div class="form-field-wrapper">
      <label class="label" :for="`criterion-description-${component_uid}`"
        >Description</label
      >
      <validated-input
        v-model="d_form_data.long_description"
        ref="long_description"
        :input_id="`criterion-description-${component_uid}`"
        :num_rows="3"
        :validators="[]"
      ></validated-input>
    </div>

    <slot></slot>
  </validated-form>
</template>

<script lang="ts">
import { Criterion } from "ag-client-typescript";
import ValidatedForm, {
  ValidatedFormExposed,
} from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
} from "@/components/validated_input.vue";
import { Created } from "@/lifecycle";
import { is_integer, is_not_empty, string_to_num } from "@/validators";
import { generate_uid } from "@/utils";
import {
  PropType,
  Ref,
  ref,
  computed,
  nextTick,
  watch,
  defineComponent,
} from "vue";

export class CriterionFormData {
  short_description: string;
  long_description: string;
  points: number;
  constructor(
    args: CriterionFormData = {
      short_description: "",
      long_description: "",
      points: 0,
    },
  ) {
    this.short_description = args.short_description;
    this.long_description = args.long_description;
    this.points = args.points;
  }
}

export default defineComponent({
  name: "CriterionForm",
  components: {
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    criterion: {
      type: [Criterion, CriterionFormData] as PropType<Criterion>,
      default: () => new CriterionFormData(),
    },
  },
  emits: ["submit", "form_validity_changed"],
  setup(props, { emit }) {
    const short_description = ref(null) as Ref<ValidatedInputExposed | null>;

    const form = ref(null) as Ref<ValidatedFormExposed | null>;

    const d_form_data = ref(new CriterionFormData()) as Ref<CriterionFormData>;

    const component_uid = computed(() => {
      return generate_uid();
    });

    const on_criterion_changed = (
      new_value: Criterion,
      old_value: Criterion,
    ) => {
      d_form_data.value = new CriterionFormData(new_value);
    };

    const created = () => {
      d_form_data.value = new CriterionFormData(props.criterion);
      nextTick(() => {
        (<ValidatedInputExposed>short_description.value).focus();
      });
    };

    const submit = () => {
      emit("submit", d_form_data.value);
    };

    const reset = () => {
      (<ValidatedFormExposed>form.value).reset_warning_state();
      d_form_data.value = new CriterionFormData(props.criterion);
    };

    created();

    watch(() => props.criterion, on_criterion_changed);

    return {
      d_form_data,
      is_not_empty,
      is_integer,
      string_to_num,
      component_uid,
      on_criterion_changed,
      submit,
      reset,
      short_description,
      form,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/colors.scss";
@import "@/styles/button_styles.scss";
@import "@/styles/forms.scss";
</style>
