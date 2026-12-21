<template>
  <form @submit.prevent.stop="handle_submit">
    <slot></slot>
  </form>
</template>

<script setup lang="ts">
import { use_validation_group } from "@/composables/use_validation";

// TODO: when we upgrade to Vue>=3.3, components using use_validation_group can
// just import ValidatedInputEmitTypes to define the components emits (can be used to
// define an intersection type for emits as well).
// i.e.
// type EmitTypes = ValidatorEmitTypes & {
//   (e: "submit"): void
// }
// See https://vuejs.org/guide/typescript/composition-api.html#syntax-limitations
type EmitTypes = {
  (e: "update:is_valid", value: boolean): void;
  (e: "submit"): void;
};
const emit = defineEmits<EmitTypes>();
const all_valid = use_validation_group(emit);

const handle_submit = () => {
  if (all_valid.value) {
    emit("submit");
  }
};
</script>

<style scoped lang="scss">
@use "@/styles/colors.scss" as *;
</style>
