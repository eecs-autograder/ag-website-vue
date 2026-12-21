<template>
  <validated-form
    ref="form"
    @submit="submit"
    @form_validity_changed="$emit('form_validity_changed', $event)"
  >
    <div class="form-field-wrapper">
      <label class="label" :for="`annotation-name-${component_uid}`"
        >Name</label
      >
      <validated-input
        v-model="d_form_data.short_description"
        :input_id="`annotation-name-${component_uid}`"
        ref="short_description"
        :aria_required="true"
        :validators="[is_not_empty]"
      ></validated-input>
    </div>

    <div class="form-field-wrapper">
      <label class="label" :for="`annotation-deduction-${component_uid}`"
        >Deduction</label
      >
      <validated-input
        v-model="d_form_data.deduction"
        ref="deduction"
        :input_id="`annotation-deduction-${component_uid}`"
        :aria_required="true"
        :validators="[is_not_empty, is_integer, is_non_positive]"
        :from_string_fn="string_to_num"
      ></validated-input>
    </div>

    <div class="form-field-wrapper">
      <label class="label" :for="`annotation-max-deduction-${component_uid}`"
        >Max deduction</label
      >
      <validated-input
        v-model="d_form_data.max_deduction"
        ref="max_deduction"
        :input_id="`annotation-max-deduction-${component_uid}`"
        :validators="[is_non_positive_or_empty]"
        :to_string_fn="(num) => (num === null ? '' : num.toString())"
        :from_string_fn="(val) => (val.trim() === '' ? null : Number(val))"
      >
      </validated-input>
    </div>

    <div class="form-field-wrapper">
      <label class="label" :for="`annotation-description-${component_uid}`"
        >Description</label
      >
      <validated-input
        v-model="d_form_data.long_description"
        ref="long_description"
        :input_id="`annotation-description-${component_uid}`"
        :num_rows="3"
        :validators="[]"
      ></validated-input>
    </div>

    <slot></slot>
  </validated-form>
</template>

<script lang="ts">
import { Annotation } from "ag-client-typescript";
import ValidatedForm, {
  ValidatedFormExposed,
} from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
} from "@/components/validated_input.vue";
import { Created } from "@/lifecycle";
import {
  is_integer,
  is_not_empty,
  make_max_value_validator,
  string_to_num,
} from "@/validators";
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

export class AnnotationFormData {
  short_description: string;
  long_description: string;
  deduction: number;
  max_deduction: number | null;
  constructor(
    args: AnnotationFormData = {
      short_description: "",
      long_description: "",
      deduction: 0,
      max_deduction: null,
    },
  ) {
    this.short_description = args.short_description;
    this.long_description = args.long_description;
    this.deduction = args.deduction;
    this.max_deduction = args.max_deduction;
  }
}

export default defineComponent({
  name: "AnnotationForm",
  components: {
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    annotation: {
      type: [Annotation, AnnotationFormData] as PropType<Annotation>,
      default: () => new AnnotationFormData(),
    },
  },
  emits: ["submit", "form_validity_changed"],
  setup(props, { emit }) {
    const short_description = ref(null) as Ref<ValidatedInputExposed | null>;

    const form = ref(null) as Ref<ValidatedFormExposed | null>;

    const d_form_data = ref(
      new AnnotationFormData(),
    ) as Ref<AnnotationFormData>;

    const is_non_positive = make_max_value_validator(0);

    const is_non_positive_or_empty = make_max_value_validator(0, true);

    const component_uid = computed(() => {
      return generate_uid();
    });

    const created = () => {
      d_form_data.value = new AnnotationFormData(props.annotation);
      nextTick(() => {
        (<ValidatedInputExposed>short_description.value).focus();
      });
    };

    const on_annotation_changed = (
      new_value: Annotation,
      old_value: Annotation,
    ) => {
      d_form_data.value = new AnnotationFormData(props.annotation);
    };

    const submit = () => {
      emit("submit", d_form_data.value);
    };

    const reset = () => {
      (<ValidatedFormExposed>form.value).reset_warning_state();
      d_form_data.value = new AnnotationFormData(props.annotation);
    };

    created();

    watch(() => props.annotation, on_annotation_changed);

    return {
      d_form_data,
      is_not_empty,
      is_integer,
      is_non_positive,
      is_non_positive_or_empty,
      string_to_num,
      component_uid,
      on_annotation_changed,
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
