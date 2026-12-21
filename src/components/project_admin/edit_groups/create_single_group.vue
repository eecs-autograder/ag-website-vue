<template>
  <div id="create-group-component">
    <!-- @vue-expect-error min_num_inputs and max_num_inputs are not passed -->
    <group-members-form
      ref="create_group_form"
      :project="project"
      :course="course"
      @submit="create_group"
      :ignore_group_size_limits="true"
    >
      <template v-slot:header>
        <div class="label">Group members</div>
      </template>
      <template v-slot:footer>
        <APIErrors ref="api_errors"> </APIErrors>
        <button
          class="create-group-button"
          type="submit"
          :disabled="d_creating_group"
        >
          Create Group
        </button>
      </template>
    </group-members-form>
  </div>
</template>

<script lang="ts">
import { Course, Group, Project } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import GroupMembersForm from "@/components/group_members_form.vue";
import ValidatedForm from "@/components/validated_form.vue";
import {
  handle_api_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { PropType, ref, Ref, defineComponent } from "vue";

export interface GroupMember {
  id: number;
  username: string;
}

export default defineComponent({
  name: "CreateSingleGroup",
  components: {
    APIErrors,
    GroupMembersForm,
    ValidatedForm,
  },
  props: {
    course: {
      type: Object as PropType<Course>,
      required: true,
    },
    project: {
      type: Object as PropType<Project>,
      required: true,
    },
  },
  setup(props) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_creating_group = ref(false);

    const create_group = handle_api_errors_async(
      make_error_handler_func(api_errors),
    )(async (usernames: string[]) => {
      try {
        d_creating_group.value = true;
        api_errors.value?.clear();
        await Group.create(props.project.pk, {
          member_names: usernames,
        });
      } finally {
        d_creating_group.value = false;
      }
    });

    return {
      d_creating_group,
      create_group,
      api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;

.label {
  margin-top: 0.625rem;
}

.create-group-button {
  @extend .teal-button;
  margin-top: 0.875rem;
}
</style>
