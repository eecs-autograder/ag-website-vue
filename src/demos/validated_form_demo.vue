<template>
  <div style="padding: 10px">
    <hr />
    <h1>Validated Form</h1>
    <validated-form
      @submit="save_data"
      ref="form1"
      @form_validity_changed="d_form_is_valid = $event"
    >
      <h3>Validated Input 1</h3>
      <p>Has to be a number</p>
      <validated-input
        v-model="d_data.id"
        :aria_required="true"
        :validators="[is_number]"
        :from_string_fn="(val) => parseInt(val, 10)"
      ></validated-input>

      <h3>Validated Input 2</h3>
      <p>Has to be the string "mars"</p>
      <validated-input
        v-model="d_data.name"
        :aria_required="true"
        :validators="[
          (val) => {
            return {
              is_valid: val === 'mars',
              error_msg: 'not mars',
            };
          },
        ]"
      ></validated-input>

      <h3>Toggleable Validated Input</h3>
      <p>
        If you make this input invalid (not a number) and then toggle it away,
        it won't count towards the form's validity. <br />
        Note: When the input comes back, it should have its previously valid
        value still.
      </p>
      <toggle v-model="show_toggleable_input">
        <template #on>
          <div>Show</div>
        </template>
        <template #off>
          <div>Hide</div>
        </template>
      </toggle>
      <validated-input
        v-model="toggleable_input_value"
        v-if="show_toggleable_input"
        :aria_required="true"
        :validators="[is_number]"
        :from_string_fn="(val) => parseInt(val, 10)"
      ></validated-input>

      <p>
        The save button below is disabled (red) if any of the above inputs are
        invalid. Otherwise, it is enabled (blue).
      </p>
      <button
        type="submit"
        :disabled="!d_form_is_valid"
        :class="{
          disabled: !d_form_is_valid,
          enabled: d_form_is_valid,
        }"
        >Save</button
      >
      <h3>Validated Form is_valid status: {{ d_form_is_valid }}</h3>
      <br /><br />
    </validated-form>

    <h2>Errors display on submit</h2>
    <validated-form>
      <p>
        Sometimes you'll have form inputs that start out invalid. Warnings for
        those fields will be enabled when the user changes the data or tries to
        submit the form.
      </p>

      <validated-input
        v-model="d_empty_val"
        :aria_required="true"
        :validators="[is_not_empty]"
      ></validated-input>

      <button type="submit" class="enabled">Submit</button>
    </validated-form>
  </div>
</template>

<script lang="ts">
import Toggle from "@/components/toggle.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatorResponse,
} from "@/components/validated_input.vue";
import { ref, defineComponent } from "vue";

export default defineComponent({
  name: "ValidatedFormDemo",
  components: {
    Toggle,
    ValidatedForm,
    ValidatedInput,
  },
  setup() {
    const d_data = ref({
      id: 42,
      name: "mars",
    });

    const d_form_is_valid = ref(false);

    const d_empty_val = ref("");

    const toggleable_input_value = ref(42);

    const show_toggleable_input = ref(true);

    const save_data = () => {
      console.log("saved!");
    };

    const is_number = (value: string): ValidatorResponse => {
      return {
        is_valid: value !== "" && !isNaN(Number(value)),
        error_msg: "Invalid number!",
      };
    };

    const is_not_empty = (value: string): ValidatorResponse => {
      return {
        is_valid: value !== "",
        error_msg: "This field is required!",
      };
    };

    return {
      d_data,
      d_form_is_valid,
      d_empty_val,
      toggleable_input_value,
      show_toggleable_input,
      save_data,
      is_number,
      is_not_empty,
    };
  },
});
</script>

<style lang="scss" scoped>
.disabled {
  background-color: red;
}

.enabled {
  background-color: lightblue;
}

.enabled,
.disabled {
  margin-top: 5px;
}
</style>
