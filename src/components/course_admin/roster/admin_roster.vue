<template>
  <div class="admin-roster-container">
    <roster
      ref="admin_roster"
      user_role="admins"
      :roster="d_admins"
      @add_users="add_admins_to_roster($event)"
      @remove_user="remove_admin_from_roster($event)"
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
  name: "AdminRoster",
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

    const admin_roster = ref(null) as Ref<InstanceType<typeof Roster> | null>;

    const d_admins = ref(null) as Ref<User[] | null>;

    const created = new_handle_global_errors_async(async () => {
      d_admins.value = await props.course.get_admins();
    });

    const add_admins_to_roster = new_handle_api_errors_async(
      new_make_error_handler_func(api_errors),
    )(async (new_admins: string[]) => {
      await props.course.add_admins(new_admins);
      d_admins.value = await props.course.get_admins();
      (<InstanceType<typeof Roster>>admin_roster.value).reset_form();
    });

    const remove_admin_from_roster = new_handle_global_errors_async(
      async (admins_to_delete: User[]) => {
        await props.course.remove_admins(admins_to_delete);
        d_admins.value = await props.course.get_admins();
      },
    );

    created();

    return {
      d_admins,
      add_admins_to_roster,
      remove_admin_from_roster,
      api_errors,
      admin_roster,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/loading.scss";
</style>
