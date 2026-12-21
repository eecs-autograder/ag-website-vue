<template>
  <div v-if="d_loading" class="loading loading-medium">
    <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
  </div>
  <div v-else id="edit-late-days-component">
    <div class="search-wrapper">
      <dropdown-typeahead
        ref="lookup"
        class="lookup"
        placeholder_text="Enter a username"
        aria_label="Search for a student by username"
        @item_selected="search($event)"
        :filter_fn="(username, filter_text) => username.includes(filter_text)"
        :choices="d_students"
      >
      </dropdown-typeahead>
      <button
        type="button"
        data-testid="search_button"
        class="blue-button"
        @click="search(($refs.lookup as { filter_text: string }).filter_text)"
      >
        Search (If not in list)
      </button>
    </div>

    <div v-if="d_searching" class="loading-medium">
      <i
        class="fa fa-spinner loading fa-pulse"
        role="img"
        aria-label="Loading"
      ></i>
    </div>
    <div class="late-day-info-wrapper" v-else-if="d_selected_username !== ''">
      <div v-if="d_show_not_found_message" class="user-not-found">
        User "{{ d_selected_username }}" not found.
      </div>
      <validated-form
        v-else
        ref="late_day_form"
        @submit="save_late_days"
        @form_validity_changed="d_late_day_form_is_valid = $event"
      >
        <label for="late-day-token-email-lookup" class="label"
          >"{{ d_selected_username }}" Late Day Tokens Remaining</label
        >
        <validated-input
          ref="late_days_input"
          input_id="late-day-token-email-lookup"
          v-model="d_num_late_days"
          :aria_required="true"
          :from_string_fn="string_to_num"
          :validators="[is_non_negative]"
          input_style="width: 100px"
        >
        </validated-input>

        <APIErrors ref="api_errors"></APIErrors>

        <div class="button-footer">
          <button
            data-testid="save_button"
            class="save-button"
            type="submit"
            :disabled="!d_late_day_form_is_valid || d_saving"
          >
            Save
          </button>
        </div>
      </validated-form>
    </div>
  </div>
</template>

<script lang="ts">
import { Course, HttpError, User } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import DropdownTypeahead from "@/components/dropdown_typeahead.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput from "@/components/validated_input.vue";
import {
  handle_api_errors_async,
  handle_global_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { toggle } from "@/utils";
import { is_non_negative, string_to_num } from "@/validators";
import { PropType, Ref, ref, defineComponent } from "vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";

export default defineComponent({
  name: "EditLateDays",
  components: {
    APIErrors,
    DropdownTypeahead,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    course: {
      type: Object as PropType<Course>,
      required: true,
    },
  },
  setup(props) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_loading = ref(true);

    const d_searching = ref(false);

    const d_saving = ref(false);

    const d_students = ref([]) as Ref<string[]>;

    const d_selected_username = ref("");

    const d_num_late_days = ref(0);

    const d_show_not_found_message = ref(false);

    const d_late_day_form_is_valid = ref(false);

    const created = handle_global_errors_async(async () => {
      d_students.value = (await props.course.get_students())
        .map((user) => user.username)
        .sort((first, second) => first.localeCompare(second));
      d_loading.value = false;
    });

    const search = handle_global_errors_async(async (username: string) => {
      username = username.trim();
      if (username === "") {
        return;
      }
      d_saving.value = true;
      d_show_not_found_message.value = false;
      d_selected_username.value = "";
      try {
        d_num_late_days.value = (
          await User.get_num_late_days(props.course.pk, username)
        ).late_days_remaining;
        d_selected_username.value = username;
      } catch (e) {
        if (!(e instanceof HttpError) || e.status !== 404) {
          // istanbul ignore next
          throw e;
        }
        d_show_not_found_message.value = true;
        // Do NOT put this line in the finally block
        d_selected_username.value = username;
      } finally {
        d_saving.value = false;
      }
    });

    const save_late_days = handle_api_errors_async(
      make_error_handler_func(api_errors),
    )(() => {
      return toggle(d_saving, "value", () => {
        return User.set_num_late_days(
          props.course.pk,
          d_selected_username.value,
          d_num_late_days.value,
        );
      });
    });

    void created();

    return {
      d_loading,
      d_searching,
      d_saving,
      d_students,
      d_selected_username,
      d_num_late_days,
      d_show_not_found_message,
      d_late_day_form_is_valid,
      is_non_negative,
      string_to_num,
      search,
      save_late_days,
      api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/loading.scss" as *;

.fa-exclamation-triangle {
  color: color.adjust($light-yellow, $lightness: -25%);
}

.warning-wrapper {
  margin: 0.25rem 0;
  display: flex;

  .warning-text {
    padding-left: 0.25rem;
  }
}

.search-wrapper {
  display: flex;
  max-width: 500px;
  margin: 0.5rem 0;

  .lookup {
    flex-grow: 1;
    margin-right: 0.375rem;
  }
}

.late-day-info-wrapper {
  margin: 1.25rem 0;
  max-width: 500px;
}
</style>
