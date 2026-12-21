<template>
  <div>
    <div class="invitation-received">
      <div class="invitation-header">
        <b>{{ d_invitation!.sender_username }}</b> has invited you to work
        together!
      </div>
      <div class="invitation-body">
        <table class="member-table">
          <tbody>
            <tr class="table-header">
              <th class="table-cell"> Member Name </th>
              <th class="table-cell"> Status </th>
            </tr>
            <tr v-for="(username, index) of other_group_members" :key="index">
              <td class="table-cell">{{ username }}</td>
              <td class="table-cell">{{
                member_acceptance_status(username)
              }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="invitation-footer">
        <button
          data-testid="accept_invitation_button"
          class="green-button"
          :disabled="already_accepted || d_accepting"
          @click="d_show_confirm_accept_invitation_modal = true"
        >
          Accept
        </button>
        <button
          data-testid="reject_invitation_button"
          class="orange-button"
          @click="d_show_confirm_reject_invitation_modal = true"
        >
          Reject
        </button>
      </div>
    </div>

    <modal
      v-if="d_show_confirm_accept_invitation_modal"
      @close="d_show_confirm_accept_invitation_modal = false"
      ref="confirm_accept_modal"
      size="large"
      click_outside_to_close
      aria_labelledby="accept-invitation-modal-title"
      aria_describedby="accept-invitation-modal-description"
      initial_focus="#accept-invitation-modal-title"
    >
      <h2 id="accept-invitation-modal-title" class="modal-header" tabindex="-1"
        >Confirm Accept</h2
      >
      <div id="accept-invitation-modal-description">
        Are you sure you want to <b>accept</b> the invitation for a group with:
        <ul class="list-of-usernames">
          <li
            v-for="(username, index) of other_group_members"
            :key="index"
            class="username"
          >
            {{ username }}
          </li>
        </ul>
      </div>
      <APIErrors ref="accept_invitation_api_errors"></APIErrors>
      <div class="modal-button-footer">
        <button
          data-testid="confirm_accept_button"
          class="green-button"
          :disabled="d_accepting"
          @click="accept_invitation"
        >
          Accept
        </button>
        <button
          data-testid="cancel_accept_button"
          class="white-button"
          @click="d_show_confirm_accept_invitation_modal = false"
        >
          Cancel (Do Nothing)
        </button>
      </div>
    </modal>

    <modal
      v-if="d_show_confirm_reject_invitation_modal"
      @close="d_show_confirm_reject_invitation_modal = false"
      ref="confirm_reject_modal"
      size="large"
      click_outside_to_close
      aria_labelledby="reject-invitation-modal-title"
      aria_describedby="reject-invitation-modal-description"
      initial_focus="#reject-invitation-modal-title"
    >
      <h2 id="reject-invitation-modal-title" class="modal-header" tabindex="-1"
        >Confirm Reject</h2
      >
      <div class="modal-body">
        <div id="reject-invitation-modal-description" class="modal-message">
          Are you sure you want to <b>reject</b> the invitation for a group
          with:
          <ul class="list-of-usernames">
            <li
              v-for="(username, index) of other_group_members"
              :key="index"
              class="username"
            >
              {{ username }}
            </li>
          </ul>
        </div>
        <APIErrors ref="reject_invitation_api_errors"></APIErrors>
        <div class="modal-button-footer">
          <button
            data-testid="confirm_reject_button"
            class="orange-button"
            :disabled="d_rejecting"
            @click="reject_invitation"
          >
            Reject
          </button>
          <button
            data-testid="cancel_reject_button"
            class="white-button"
            @click="d_show_confirm_reject_invitation_modal = false"
          >
            Cancel (Do Nothing)
          </button>
        </div>
      </div>
    </modal>
  </div>
</template>

<script lang="ts">
import { GroupInvitation, Project } from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import Modal from "@/components/modal.vue";
import {
  handle_api_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { deep_copy } from "@/utils";
import {
  PropType,
  inject,
  Ref,
  ref,
  computed,
  watch,
  defineComponent,
} from "vue";

export default defineComponent({
  name: "InvitationReceived",
  components: {
    APIErrors,
    Modal,
  },
  props: {
    modelValue: {
      type: Object as PropType<GroupInvitation>,
      required: true,
    },
    project: {
      type: Object as PropType<Project>,
      required: true,
    },
  },
  emits: ["update:modelValue", "invitation_rejected"],
  setup(props, { emit }) {
    const accept_invitation_api_errors = ref(
      null,
    ) as Ref<APIErrorsExposed | null>;

    const reject_invitation_api_errors = ref(
      null,
    ) as Ref<APIErrorsExposed | null>;

    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_accepting = ref(false);

    const d_invitation = ref(null) as Ref<GroupInvitation | null>;

    const d_loading = ref(true);

    const d_rejecting = ref(false);

    const d_show_confirm_accept_invitation_modal = ref(false);

    const d_show_confirm_reject_invitation_modal = ref(false);

    const already_accepted = computed(() => {
      const index = d_invitation.value!.recipients_who_accepted.findIndex(
        (invitee: string) => invitee === d_globals.current_user!.username,
      );
      return index !== -1;
    });

    const other_group_members = computed(() => {
      const other_invitees = [d_invitation.value!.sender_username];
      d_invitation.value!.recipient_usernames.forEach((invitee: string) => {
        if (invitee !== d_globals.current_user!.username) {
          other_invitees.push(invitee);
        }
      });
      return other_invitees;
    });

    const on_value_changed = (
      new_value: GroupInvitation,
      old_value: GroupInvitation,
    ) => {
      d_invitation.value = deep_copy(new_value, GroupInvitation);
    };

    const created = () => {
      d_invitation.value = deep_copy(props.modelValue, GroupInvitation);
    };

    const member_acceptance_status = (username: string) => {
      if (username === d_invitation.value!.sender_username) {
        return "Sender";
      }
      return d_invitation.value!.recipients_who_accepted.findIndex(
        (name: string) => username === name,
      ) !== -1
        ? "Accepted"
        : "Pending";
    };

    const accept_invitation = handle_api_errors_async(
      make_error_handler_func(accept_invitation_api_errors),
    )(async () => {
      try {
        d_accepting.value = true;
        (
          accept_invitation_api_errors.value as APIErrorsExposed | undefined
        )?.clear();
        await d_invitation.value!.accept();
        const copy_of_invitation = deep_copy(
          d_invitation.value!,
          GroupInvitation,
        );
        emit("update:modelValue", copy_of_invitation);
        d_show_confirm_accept_invitation_modal.value = false;
      } finally {
        d_accepting.value = false;
      }
    });

    const reject_invitation = handle_api_errors_async(
      make_error_handler_func(reject_invitation_api_errors),
    )(async () => {
      const api_errors = reject_invitation_api_errors.value as
        APIErrorsExposed | undefined;
      api_errors?.clear();
      d_rejecting.value = true;
      await d_invitation.value!.reject();
      d_show_confirm_reject_invitation_modal.value = false;
      emit("invitation_rejected");
      d_rejecting.value = false;
    });

    created();

    watch(() => props.modelValue, on_value_changed);

    return {
      d_globals,
      d_accepting,
      d_invitation,
      d_loading,
      d_rejecting,
      d_show_confirm_accept_invitation_modal,
      d_show_confirm_reject_invitation_modal,
      already_accepted,
      other_group_members,
      on_value_changed,
      member_acceptance_status,
      accept_invitation,
      reject_invitation,
      accept_invitation_api_errors,
      reject_invitation_api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;
@use "@/styles/button_styles.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/modal.scss" as *;
@use "./group_registration.scss" as *;

.invitation-received {
  @include invitation($pebble-medium, $pebble-medium);
}
</style>
