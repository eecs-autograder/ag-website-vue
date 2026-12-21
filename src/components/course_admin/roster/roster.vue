<template>
  <div class="roster-container">
    <validated-form
      ref="add_users_form"
      autocomplete="off"
      @submit="add_users"
      @form_validity_changed="d_form_is_valid = $event"
    >
      <label
        :for="`add-users-label-${label_uuid}`"
        class="enrollment-add-label"
      >
        Add {{ user_role }}
        <tooltip width="medium" placement="bottom">
          Enter a comma-separated list of email addresses.
        </tooltip>
      </label>
      <ValidatedInput
        ref="add_users_textarea"
        :input_id="`add-users-label-${label_uuid}`"
        v-model="d_form_text"
        :validators="[email_list_validator]"
        :num_rows="7"
      >
      </ValidatedInput>
      <slot name="before_save_button"></slot>
      <div class="button-footer">
        <button
          type="submit"
          data-testid="add_users_button"
          class="save-button"
          :disabled="!d_form_is_valid"
        >
          Add to Roster
        </button>

        <button
          v-if="include_replace_button"
          type="button"
          data-testid="replace_users_button"
          @click="replace_users"
          class="orange-button"
          :disabled="!d_form_is_valid"
        >
          Replace Roster
        </button>
      </div>
    </validated-form>

    <div v-if="d_roster === null" class="loading loading-medium">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
    <div v-else-if="d_roster.length !== 0" class="user-table-wrapper">
      <table class="user-table">
        <tbody>
          <tr>
            <th class="email-column"> Username </th>
            <th class="name-column"> Name </th>
            <th class="remove-user-column"> Remove </th>
          </tr>
          <tr
            v-for="(person, index) in d_roster"
            :key="index"
            :class="index % 2 ? 'odd-row' : 'even-row'"
          >
            <td class="email-column email">{{ person.username }}</td>
            <td class="name-column name"
              >{{ person.first_name }} {{ person.last_name }}</td
            >
            <td class="remove-user-column">
              <button
                type="button"
                class="unstyled-button"
                :aria-label="'Remove ' + person.username"
                @click="remove_person_from_roster([person], index)"
              >
                <i class="fas fa-user-times remove-user" aria-hidden="true"></i>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else class="empty-roster-message">
      The {{ user_role }} roster is currently empty
    </div>
  </div>
</template>

<script lang="ts">
import { User } from "ag-client-typescript";
import Tooltip from "@/components/tooltip.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
  ValidatorResponse,
} from "@/components/validated_input.vue";
import { generate_uid, is_email } from "@/utils";
import { PropType, Ref, ref, computed, watch, defineComponent } from "vue";

export default defineComponent({
  name: "Roster",
  components: {
    Tooltip,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    user_role: {
      type: String,
      required: true,
    },
    roster: {
      type: null as unknown as PropType<User[] | null>,
      required: true,
      validator: (prop: unknown) => prop instanceof Array || prop === null,
    },
    include_replace_button: {
      type: Boolean,
      default: false,
    },
  },
  emits: ["add_users", "replace_users", "remove_user"],
  setup(props, { emit }) {
    const add_users_textarea = ref(null) as Ref<ValidatedInputExposed | null>;

    const d_form_is_valid = ref(false);

    const d_form_text = ref("");

    const d_roster = ref(null) as Ref<User[] | null>;

    const label_uuid = computed(() => {
      return generate_uid();
    });

    const created = async () => {
      initialize_roster(props.roster);
    };

    const on_roster_change = (
      new_users: User[] | null,
      old_users: User[] | null,
    ) => {
      initialize_roster(new_users);
    };

    const initialize_roster = (users: User[] | null) => {
      if (users === null) {
        return;
      }
      d_roster.value = users.slice(0);
      d_roster.value.sort((user_a: User, user_b: User) => {
        if (user_a.username <= user_b.username) {
          return -1;
        }
        return 1;
      });
    };

    const email_list_validator = (value: string): ValidatorResponse => {
      const { valid_emails, invalid_emails } = parse_emails(value);
      const is_valid = invalid_emails.length === 0;
      const error_msg = is_valid
        ? ""
        : invalid_emails[0] + " is not a valid email.";
      return {
        is_valid: is_valid,
        error_msg: error_msg,
      };
    };

    const add_users = () => {
      const { valid_emails } = parse_emails(d_form_text.value);
      emit("add_users", valid_emails);
    };

    const replace_users = () => {
      const { valid_emails } = parse_emails(d_form_text.value);
      emit("replace_users", valid_emails);
    };

    const remove_person_from_roster = (
      person_to_delete: User[],
      index: number,
    ) => {
      emit("remove_user", person_to_delete);
    };

    const reset_form = () => {
      d_form_text.value = "";
      const validated_input = <ValidatedInputExposed>add_users_textarea.value;
      validated_input.reset_warning_state();
      d_form_is_valid.value = false;
    };

    void created();

    watch(() => props.roster, on_roster_change, { deep: 1 });

    return {
      d_form_is_valid,
      d_form_text,
      d_roster,
      label_uuid,
      on_roster_change,
      initialize_roster,
      email_list_validator,
      add_users,
      replace_users,
      remove_person_from_roster,
      reset_form,
      add_users_textarea,
    };
  },
});

function parse_emails(to_parse: string): {
  valid_emails: string[];
  invalid_emails: string[];
} {
  const valid_emails = [];
  const invalid_emails = [];

  // Replace commas with spaces
  to_parse = to_parse.replace(/,+/g, " ");
  const trimmed_input = to_parse.trim();
  // Split at whitespace
  const usernames = trimmed_input.split(/\s+/g);
  for (const username of usernames) {
    if (is_email(username)) {
      valid_emails.push(username);
    } else {
      invalid_emails.push(username);
    }
  }
  return {
    valid_emails: valid_emails,
    invalid_emails: invalid_emails,
  };
}
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/loading.scss" as *;

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.empty-roster-message {
  color: color.adjust($stormy-gray-dark, $lightness: -10%);
}

.enrollment-add-label {
  color: black;
  font-size: 1.25rem;
  font-weight: bold;
}

.user-table-wrapper {
  overflow: auto;
}

.user-table {
  border-collapse: collapse;
}

.user-table {
  th {
    border-bottom: 2px solid hsl(210, 20%, 92%);
    color: black;
  }

  th,
  td {
    padding: 0.625rem 0.872rem;
    font-size: 1rem;
  }

  tr td {
    border-bottom: 1px solid hsl(210, 20%, 94%);
  }
}

.odd-row {
  background-color: white;
}

.even-row {
  background-color: $white-gray;
}

.email-column {
  text-align: left;
  width: 45%;
}

.email {
  color: black;
}

.name-column {
  text-align: left;
  width: 50%;
}

.name {
  color: color.adjust(black, $lightness: 20%);
}

.remove-user-column {
  text-align: center;
  width: 5%;
}

.remove-user {
  color: hsl(212, 10%, 47%);
  cursor: pointer;

  &:hover {
    color: $navy-blue;
  }
}
</style>
