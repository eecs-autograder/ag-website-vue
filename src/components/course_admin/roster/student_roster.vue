<template>
  <div class="student-roster-container">
    <roster
      ref="student_roster"
      user_role="students"
      :roster="d_students"
      :include_replace_button="true"
      @add_users="add_students_to_roster($event)"
      @replace_users="replace_roster($event)"
      @remove_user="remove_student_from_roster($event)"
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
  name: "StudentRoster",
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

    const student_roster = ref(null) as Ref<InstanceType<typeof Roster> | null>;

    const d_students = ref(null) as Ref<User[] | null>;

    const created = new_handle_global_errors_async(async () => {
      d_students.value = await props.course.get_students();
    });

    const add_students_to_roster = new_handle_api_errors_async(
      new_make_error_handler_func(api_errors),
    )(async (new_students: string[]) => {
      await props.course.add_students(new_students);
      d_students.value = await props.course.get_students();
      (<InstanceType<typeof Roster>>student_roster.value).reset_form();
    });

    const replace_roster = new_handle_api_errors_async(
      new_make_error_handler_func(api_errors),
    )(async (new_students: string[]) => {
      await props.course.set_students(new_students);
      d_students.value = await props.course.get_students();
      (<InstanceType<typeof Roster>>student_roster.value).reset_form();
    });

    const remove_student_from_roster = new_handle_global_errors_async(
      async (students_to_delete: User[]) => {
        await props.course.remove_students(students_to_delete);
        d_students.value = await props.course.get_students();
      },
    );

    created();

    return {
      d_students,
      add_students_to_roster,
      replace_roster,
      remove_student_from_roster,
      api_errors,
      student_roster,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/loading.scss";
</style>
