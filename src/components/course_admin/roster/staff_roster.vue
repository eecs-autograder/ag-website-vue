<template>
  <div class="staff-roster-container">
    <roster
      ref="staff_roster"
      user_role="staff"
      :roster="d_staff"
      @add_users="add_staff_to_roster($event)"
      @remove_user="remove_staff_from_roster($event)"
    >
      <template v-slot:before_save_button>
        <APIErrors ref="api_errors"></APIErrors>
      </template>
    </roster>
  </div>
</template>

<script lang="ts">
import { Course, User } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import Roster from "@/components/course_admin/roster/roster.vue";
import {
  new_handle_api_errors_async,
  new_handle_global_errors_async,
  new_make_error_handler_func,
} from "@/error_handling";
import { PropType, Ref, ref, defineComponent } from "vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";

export default defineComponent({
  name: "StaffRoster",
  components: {
    APIErrors,
    Roster,
  },
  props: {
    course: {
      type: Object as PropType<Course>,
      required: true,
    },
  },
  setup(props) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const staff_roster = ref(null) as Ref<InstanceType<typeof Roster> | null>;

    const d_staff = ref(null) as Ref<User[] | null>;

    const created = new_handle_global_errors_async(async () => {
      d_staff.value = await props.course.get_staff();
    });

    const add_staff_to_roster = new_handle_api_errors_async(
      new_make_error_handler_func(api_errors),
    )(async (new_staff: string[]) => {
      await props.course.add_staff(new_staff);
      d_staff.value = await props.course.get_staff();
      (<InstanceType<typeof Roster>>staff_roster.value).reset_form();
    });

    const remove_staff_from_roster = new_handle_global_errors_async(
      async (staff_members_to_delete: User[]) => {
        await props.course.remove_staff(staff_members_to_delete);
        d_staff.value = await props.course.get_staff();
      },
    );

    created();

    return {
      d_staff,
      add_staff_to_roster,
      remove_staff_from_roster,
      api_errors,
      staff_roster,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/loading.scss";
</style>
