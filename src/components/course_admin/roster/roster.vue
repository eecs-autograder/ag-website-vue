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
        <tr>
          <th class="email-column"> Username </th>
          <th class="name-column"> Name </th>
          <th class="remove-user-column"> Remove </th>
        </tr>
        <tr
          v-for="(person, index) in d_roster"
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
      </table>
    </div>
    <div v-else class="empty-roster-message">
      The {{ user_role }} roster is currently empty
    </div>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue, Watch } from "vue-property-decorator";

import { User } from "ag-client-typescript";

import Tooltip from "@/components/tooltip.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
  ValidatorResponse,
} from "@/components/validated_input.vue";
import { generate_uid, is_email } from "@/utils";

@Component({
  components: {
    Tooltip,
    ValidatedForm,
    ValidatedInput,
  },
})
export default class Roster extends Vue {
  @Prop({ required: true, type: String })
  user_role!: string;

  @Prop({
    required: true,
    validator: (prop) => prop instanceof Array || prop === null,
  })
  roster!: User[];

  @Prop({ default: false, type: Boolean })
  include_replace_button!: boolean;

  d_form_is_valid = false;

  d_form_text = "";
  d_roster: User[] | null = null;

  async created() {
    this.initialize_roster(this.roster);
  }

  @Watch("roster")
  on_roster_change(new_users: User[] | null, old_users: User[] | null) {
    this.initialize_roster(new_users);
  }

  initialize_roster(users: User[] | null) {
    if (users === null) {
      return;
    }

    this.d_roster = users.slice(0);
    this.d_roster.sort((user_a: User, user_b: User) => {
      if (user_a.username <= user_b.username) {
        return -1;
      }
      return 1;
    });
  }

  email_list_validator(value: string): ValidatorResponse {
    let { valid_emails, invalid_emails } = parse_emails(value);

    let is_valid = invalid_emails.length === 0;
    let error_msg = is_valid
      ? ""
      : invalid_emails[0] + " is not a valid email.";
    return {
      is_valid: is_valid,
      error_msg: error_msg,
    };
  }

  add_users() {
    let { valid_emails } = parse_emails(this.d_form_text);
    this.$emit("add_users", valid_emails);
  }

  replace_users() {
    let { valid_emails } = parse_emails(this.d_form_text);
    this.$emit("replace_users", valid_emails);
  }

  remove_person_from_roster(person_to_delete: User[], index: number) {
    this.$emit("remove_user", person_to_delete);
  }

  reset_form() {
    this.d_form_text = "";
    let validated_input = <ValidatedInputExposed>this.$refs.add_users_textarea;
    validated_input.reset_warning_state();
    this.d_form_is_valid = false;
  }

  // This only needs to be unique across instances of the component.
  // We combine it with unique id fragrments for each form input label.
  get label_uuid() {
    return generate_uid();
  }
}

function parse_emails(to_parse: string): {
  valid_emails: string[];
  invalid_emails: string[];
} {
  let valid_emails = [];
  let invalid_emails = [];

  // Replace commas with spaces
  to_parse = to_parse.replace(/,+/g, " ");
  let trimmed_input = to_parse.trim();
  // Split at whitespace
  let usernames = trimmed_input.split(/\s+/g);
  for (let username of usernames) {
    if (is_email(username)) {
      valid_emails.push(username);
    } else {
      invalid_emails.push(username);
    }
  }

  return { valid_emails: valid_emails, invalid_emails: invalid_emails };
}
</script>

<style scoped lang="scss">
@import "@/styles/button_styles.scss";
@import "@/styles/colors.scss";
@import "@/styles/forms.scss";
@import "@/styles/loading.scss";

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.empty-roster-message {
  color: darken($stormy-gray-dark, 10%);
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
  color: lighten(black, 20);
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
