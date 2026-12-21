<template>
  <div v-if="!d_loading" id="group-registration">
    <div id="registration-header"> Group Registration </div>
    <div
      id="registration-buttons"
      v-if="
        !project.disallow_group_registration &&
        invitation_sent === null &&
        invitations_received.length === 0
      "
    >
      <template v-if="project.min_group_size === 1">
        <button
          id="work-alone-button"
          class="teal-button"
          @click="d_show_confirm_working_alone_modal = true"
        >
          I am working alone
        </button>
        <div>- or -</div>
      </template>
      <button
        id="send-group-invitation-button"
        class="purple-button"
        @click="d_show_send_group_invitation_modal = true"
      >
        Send group invitation
      </button>
    </div>

    <div v-if="project.disallow_group_registration" id="registration-closed">
      Group registration has been closed for this project. <br />
      Please email the course staff to proceed.
    </div>
    <div v-else id="registration-open">
      <div
        id="resolve-invitation-message"
        v-if="invitations_received.length > 0 || invitation_sent !== null"
      >
        <i
          class="fas fa-info-circle"
          id="resolve-invitation-square"
          aria-hidden="true"
        >
        </i>
        You must resolve pending invitations before sending a new one.
      </div>

      <div
        v-if="invitation_sent !== null"
        id="invitation-sent-container"
        class="invitation-sent"
      >
        <div class="invitation-header">Invitation Sent</div>
        <div class="invitation-body">
          <table class="member-table">
            <tbody>
              <tr class="table-header">
                <th class="table-cell"> Member Name </th>
                <th class="table-cell"> Status </th>
              </tr>
              <tr
                v-for="(username, index) of invitation_sent.recipient_usernames"
                :key="index"
              >
                <td class="table-cell">{{ username }}</td>
                <td class="table-cell">{{
                  invitee_acceptance_status(username)
                }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="invitation-footer">
          <button
            id="delete-invitation-button"
            class="orange-button"
            @click="d_show_delete_invitation_modal = true"
          >
            Delete Invitation
          </button>
        </div>
      </div>

      <div
        v-if="invitations_received.length > 0"
        id="invitations-received-container"
      >
        <div
          v-for="(invitation, index) of invitations_received"
          :key="invitation.pk"
          class="single-invitation-received"
        >
          <invitation-received
            ref="invitation_received"
            v-model="invitations_received[index]"
            :project="project"
            @invitation_rejected="invitations_received.splice(index, 1)"
          >
          </invitation-received>
        </div>
      </div>
    </div>

    <modal
      v-if="d_show_confirm_working_alone_modal"
      @close="d_show_confirm_working_alone_modal = false"
      ref="confirm_working_alone_modal"
      size="medium"
      click_outside_to_close
      aria_labelledby="confirm-working-alone-modal-title"
      initial_focus="#confirm-working-alone-modal-title"
    >
      <h2
        id="confirm-working-alone-modal-title"
        class="modal-header"
        tabindex="-1"
        >Confirm Working Alone</h2
      >
      <APIErrors ref="work_alone_api_errors"> </APIErrors>
      <div class="modal-button-footer">
        <button
          id="confirm-working-alone-button"
          class="teal-button"
          @click="work_alone"
          :disabled="d_awaiting_action"
        >
          Work Alone
        </button>
        <button
          id="cancel-confirm-working-alone-button"
          class="white-button"
          @click="d_show_confirm_working_alone_modal = false"
        >
          Cancel
        </button>
      </div>
    </modal>

    <modal
      v-if="d_show_send_group_invitation_modal"
      @close="d_show_send_group_invitation_modal = false"
      ref="send_group_invitation_modal"
      size="large"
      click_outside_to_close
    >
      <div class="modal-header"> Send Invitation </div>
      <group-members-form
        ref="send_invitation_form"
        :min_num_inputs="Math.max(1, project.min_group_size - 1)"
        :max_num_inputs="project.max_group_size - 1"
        :course="course"
        @submit="send_invitation"
      >
        <template v-slot:header>
          <div class="users-to-invite-label"> Users to Invite: </div>
        </template>
        <template v-slot:footer>
          <APIErrors ref="send_invitation_api_errors"> </APIErrors>
          <div class="modal-button-footer">
            <button
              id="confirm-send-invitation-button"
              class="green-button"
              type="submit"
              :disabled="d_sending_invitation"
            >
              Send Invitation
            </button>
            <button
              id="cancel-send-invitation-button"
              class="white-button"
              type="button"
              @click="d_show_send_group_invitation_modal = false"
            >
              Cancel
            </button>
          </div>
        </template>
      </group-members-form>
    </modal>

    <modal
      v-if="d_show_delete_invitation_modal"
      @close="d_show_delete_invitation_modal = false"
      ref="delete_invitation_modal"
      size="large"
      click_outside_to_close
      aria_labelledby="delete-invitation-modal-title"
      aria_describedby="delete-invitation-modal-description"
      initial_focus="#delete-invitation-modal-title"
    >
      <h2 id="delete-invitation-modal-title" class="modal-header" tabindex="-1"
        >Confirm Delete</h2
      >
      <div id="delete-invitation-modal-description">
        Are you sure you want to <b>delete</b> your invitation to:
        <ul v-if="invitation_sent !== null" class="list-of-usernames">
          <li
            v-for="(username, index) of invitation_sent.recipient_usernames"
            :key="index"
            class="username"
          >
            {{ username }}
          </li>
        </ul>
      </div>
      <APIErrors ref="delete_invitation_api_errors"> </APIErrors>
      <div class="modal-button-footer">
        <button
          id="confirm-delete-invitation-button"
          class="orange-button"
          @click="delete_invitation"
          :disabled="d_deleting_invitation"
        >
          Delete Invitation
        </button>
        <button
          id="confirm-keep-sent-invitation-button"
          class="white-button"
          @click="d_show_delete_invitation_modal = false"
        >
          Keep Invitation
        </button>
      </div>
    </modal>
  </div>
</template>

<script lang="ts">
import { Course, Group, GroupInvitation, Project } from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import GroupMembersForm from "@/components/group_members_form.vue";
import Modal from "@/components/modal.vue";
import { GroupMember } from "@/components/project_admin/edit_groups/create_single_group.vue";
import InvitationReceived from "@/components/project_view/group_registration/invitation_received.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput from "@/components/validated_input.vue";
import {
  handle_api_errors_async,
  handle_global_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { PropType, inject, Ref, ref, defineComponent } from "vue";

export default defineComponent({
  name: "GroupRegistration",
  components: {
    APIErrors,
    GroupMembersForm,
    InvitationReceived,
    Modal,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    project: {
      type: Object as PropType<Project>,
      required: true,
    },
    course: {
      type: Object as PropType<Course>,
      required: true,
    },
  },
  setup(props) {
    const delete_invitation_api_errors = ref(
      null,
    ) as Ref<APIErrorsExposed | null>;

    const send_invitation_api_errors = ref(
      null,
    ) as Ref<APIErrorsExposed | null>;

    const work_alone_api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_awaiting_action = ref(false);

    const d_deleting_invitation = ref(false);

    const d_loading = ref(true);

    const d_sending_invitation = ref(false);

    const invitation_sent = ref(null) as Ref<GroupInvitation | null>;

    const invitations_received = ref([]) as Ref<GroupInvitation[]>;

    const users_to_invite = ref([]) as Ref<GroupMember[]>;

    const d_show_confirm_working_alone_modal = ref(false);

    const d_show_send_group_invitation_modal = ref(false);

    const d_show_delete_invitation_modal = ref(false);

    const created = handle_global_errors_async(async () => {
      if (props.project.disallow_group_registration) {
        d_loading.value = false;
        return;
      }
      if (props.project.max_group_size === 1) {
        await work_alone();
        d_loading.value = false;
        return;
      }
      invitations_received.value =
        await d_globals.current_user!.group_invitations_received();
      invitations_received.value = invitations_received.value.filter(
        (group_invitation: GroupInvitation) =>
          group_invitation.project === props.project.pk,
      );
      let invitations_sent =
        await d_globals.current_user!.group_invitations_sent();
      invitations_sent = invitations_sent.filter(
        (group_invitation: GroupInvitation) =>
          group_invitation.project === props.project.pk,
      );
      if (invitations_sent.length > 0) {
        invitation_sent.value = invitations_sent[0];
      }
      d_loading.value = false;
    });

    const delete_invitation = handle_api_errors_async(
      make_error_handler_func(delete_invitation_api_errors),
    )(async () => {
      try {
        d_deleting_invitation.value = true;
        const api_errors = delete_invitation_api_errors.value as
          APIErrorsExposed | undefined;
        api_errors?.clear();
        await invitation_sent.value!.reject();
        invitation_sent.value = null;
        d_show_delete_invitation_modal.value = false;
      } finally {
        d_deleting_invitation.value = false;
      }
    });

    const invitee_acceptance_status = (username: string) => {
      return invitation_sent.value!.recipients_who_accepted.findIndex(
        (name: string) => username === name,
      ) !== -1
        ? "Accepted"
        : "Pending";
    };

    const send_invitation = handle_api_errors_async(
      make_error_handler_func(send_invitation_api_errors),
    )(async (usernames: string[]) => {
      try {
        d_sending_invitation.value = true;
        const api_errors = send_invitation_api_errors.value as
          APIErrorsExposed | undefined;
        api_errors?.clear();
        invitation_sent.value = await GroupInvitation.send_invitation(
          props.project.pk,
          usernames,
        );
        d_show_send_group_invitation_modal.value = false;
      } finally {
        d_sending_invitation.value = false;
      }
    });

    const work_alone = handle_api_errors_async(
      make_error_handler_func(work_alone_api_errors),
    )(async () => {
      try {
        d_awaiting_action.value = true;
        await Group.create_solo_group(props.project.pk);
      } finally {
        d_awaiting_action.value = false;
      }
    });

    void created();

    return {
      d_globals,
      d_awaiting_action,
      d_deleting_invitation,
      d_loading,
      d_sending_invitation,
      invitation_sent,
      invitations_received,
      users_to_invite,
      d_show_confirm_working_alone_modal,
      d_show_send_group_invitation_modal,
      d_show_delete_invitation_modal,
      delete_invitation,
      invitee_acceptance_status,
      send_invitation,
      work_alone,
      delete_invitation_api_errors,
      send_invitation_api_errors,
      work_alone_api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/colors.scss" as *;
@use "@/styles/button_styles.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/modal.scss" as *;
@use "./group_registration.scss" as *;

$purple: hsl(275, 48%, 56%);
$teal: hsl(180, 100%, 24%);

* {
  box-sizing: border-box;
}

#group-registration {
  max-width: 600px;
}

#registration-header {
  text-align: left;
  font-size: 1.5rem;
  margin-top: 0.875rem;
  margin-left: 0.5rem;
}

#registration-buttons {
  margin: 0.625rem 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;

  @media only screen and (min-width: 500px) {
    max-width: 300px;
  }
  padding: 0 0.5rem;

  :is(button, .button) {
    width: 100%;
    margin: 0.25rem 0;
  }
}

#registration-closed {
  padding: 0.875rem 1.25rem;
}

#resolve-invitation-message {
  padding: 0.875rem 1.25rem 0.125rem;
}

#resolve-invitation-square {
  color: $purple;
  margin: 0 0.25rem;
}

.single-invitation-received {
  margin-top: 0.875rem;
}

.invitation-sent {
  @include invitation(
    color.adjust($gray-blue-1, $lightness: 5%),
    color.adjust($gray-blue-1, $lightness: 5%)
  );

  .invitation-footer {
    justify-content: flex-end;
  }
}

#work-alone-button {
  box-shadow: none;
}

#send-group-invitation-button {
  box-shadow: none;
}

.users-to-invite-label {
  font-weight: bold;
}

.modal-button-footer {
  margin-top: 1.25rem;
}
</style>
