<template>
  <div class="handgrader-roster-container">
    <roster
      ref="handgrader_roster"
      user_role="handgraders"
      :roster="d_handgraders"
      @add_users="add_handgraders_to_roster($event)"
      @remove_user="remove_handgrader_from_roster($event)"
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
  name: "HandgraderRoster",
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

    const handgrader_roster = ref(null) as Ref<InstanceType<
      typeof Roster
    > | null>;

    const d_handgraders = ref(null) as Ref<User[] | null>;

    const created = new_handle_global_errors_async(async () => {
      d_handgraders.value = await props.course.get_handgraders();
    });

    const add_handgraders_to_roster = new_handle_api_errors_async(
      new_make_error_handler_func(api_errors),
    )(async (new_handgraders: string[]) => {
      await props.course.add_handgraders(new_handgraders);
      d_handgraders.value = await props.course.get_handgraders();
      (<InstanceType<typeof Roster>>handgrader_roster.value).reset_form();
    });

    const remove_handgrader_from_roster = new_handle_global_errors_async(
      async (handgraders_to_delete: User[]) => {
        await props.course.remove_handgraders(handgraders_to_delete);
        d_handgraders.value = await props.course.get_handgraders();
      },
    );

    created();

    return {
      d_handgraders,
      add_handgraders_to_roster,
      remove_handgrader_from_roster,
      api_errors,
      handgrader_roster,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/loading.scss";
</style>
