<template>
  <new-validated-form
    ref="group_members_form"
    @submit="submit"
    @update:is_valid="$emit('form_validity_changed', $event)"
  >
    <slot name="header"></slot>
    <div class="group-members-container">
      <div
        class="username-container"
        v-for="(member, index) of state.usernames"
        :key="index"
      >
        <validated-text-input
          v-model="state.usernames[index]"
          :aria_required="true"
          :validators="[is_email]"
          ref="username_input"
          @update:modelValue="$emit('update:modelValue', state.usernames)"
        >
          <template v-slot:label>{{ `Member ${index + 1} username` }}</template>
          <template #suffix>
            <button
              class="remove-member-button"
              :disabled="state.usernames.length <= min_num_inputs"
              :title="`Remove ${member} from group`"
              type="button"
              @click="
                state.usernames.splice(index, 1);
                $emit('update:modelValue', state.usernames);
              "
            >
              <i class="fas fa-times" aria-hidden="true"></i>
            </button>
          </template>
        </validated-text-input>
      </div>
      <div class="add-member-container">
        <button
          class="add-member-button"
          type="button"
          :disabled="
            max_num_inputs != null && state.usernames.length >= max_num_inputs
          "
          @click="add_member"
        >
          <i class="fas fa-plus" aria-hidden="true"></i>
          Add Member
        </button>
      </div>
    </div>
    <slot name="footer"></slot>
  </new-validated-form>
</template>

<script setup lang="ts">
import { Course } from "ag-client-typescript";
import { reactive, watch, onMounted, nextTick, ref } from "vue";
import NewValidatedForm from "./validated_input/NewValidatedForm.vue";
import ValidatedTextInput from "./validated_input/ValidatedTextInput.vue";
import { ValidatedTextInputExposed } from "@/exposed_component_types/validated_text_input_exposed";
import { is_email } from "@/new_validators";

type PropTypes = {
  course: Course;
  max_num_inputs: number | null;
  min_num_inputs: number;
  modelValue?: string[];
};

const props = withDefaults(defineProps<PropTypes>(), {
  modelValue: () => [],
});

const emit = defineEmits<{
  form_validity_changed: [is_valid: boolean];
  "update:modelValue": [usernames: string[]];
  submit: [usernames: string[]];
}>();

const group_members_form = ref<InstanceType<typeof NewValidatedForm>>();
const username_input = ref<ValidatedTextInputExposed[]>([]);

const state = reactive({
  usernames: [] as string[],
});

const initialize = (value: string[]) => {
  if (value.length === 0) {
    state.usernames = Array<string>(props.min_num_inputs).fill(
      props.course.allowed_guest_domain,
    );
  } else {
    state.usernames = value.slice();
  }
};

const add_member = () => {
  state.usernames.push(props.course.allowed_guest_domain);
  void nextTick(() => {
    const inputs = username_input.value;
    if (inputs && inputs[state.usernames.length - 1]) {
      inputs[state.usernames.length - 1].focus({ cursor_to_front: true });
    }
  });
};

const submit = () => {
  emit("submit", state.usernames);
};

const reset = () => {
  initialize(props.modelValue);
};

watch(
  () => props.modelValue,
  (new_value: string[], old_value: string[]) => {
    initialize(new_value);
  },
  { deep: true },
);

initialize(props.modelValue);

onMounted(() => {
  const inputs = username_input.value;
  if (inputs && inputs[0]) {
    inputs[0].focus({ cursor_to_front: true });
  }
});

defineExpose({
  state,
  submit,
  reset,
});
</script>

<style scoped lang="scss">
@use "@/styles/colors.scss" as *;
@use "@/styles/button_styles.scss" as *;

$purple: hsl(275, 48%, 56%);
$teal: hsl(180, 100%, 24%);

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.group-members-container {
  max-width: 500px;
}

.username-container {
  padding-bottom: 0.625rem;
}

.remove-member-button {
  @extend .light-gray-button;
  margin-left: 0.5rem;
}

.add-member-button {
  @extend .flat-white-button;
}
</style>
