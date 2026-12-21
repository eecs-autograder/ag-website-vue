<template>
  <!-- This outer div insulates the wrapped select tag from attribute
       and event bindings on the component. -->
  <div>
    <select
      :id="input_id"
      class="select"
      v-model="selected_id"
      @change="update_value"
    >
      <slot></slot>
      <option
        v-for="item of items"
        :key="item[id_field] as PropertyKey"
        :value="item[id_field]"
      >
        <slot name="option-text" v-bind:item="item">{{ item[id_field] }}</slot>
      </option>
    </select>
  </div>
</template>

<script
  setup
  lang="ts"
  generic="ItemType extends object, IdField extends keyof ItemType & string"
>
import { ref, watch } from "vue";

const props = withDefaults(
  defineProps<{
    items?: ItemType[];
    /** The selected item, identified by its `id_field`. */
    modelValue?: ItemType | null;
    /** The name of the field used to uniquely identify the items. */
    id_field: IdField;
    input_id?: string;
  }>(),
  {
    items: () => [],
    modelValue: null,
    input_id: "",
  },
);

const emit = defineEmits<{
  "update:modelValue": [selected: ItemType | undefined];
}>();

const selected_id = ref<unknown>(
  !props.modelValue ? null : props.modelValue[props.id_field],
);

watch(
  () => props.modelValue,
  (new_value) => {
    selected_id.value = !new_value ? null : new_value[props.id_field];
  },
);

function update_value() {
  emit(
    "update:modelValue",
    props.items.find((item) => item[props.id_field] === selected_id.value),
  );
}
</script>

<style scoped lang="scss">
@use "@/styles/forms.scss" as *;
</style>
