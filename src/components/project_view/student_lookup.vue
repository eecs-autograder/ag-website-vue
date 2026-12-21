<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
  </div>
  <div v-else id="student-lookup-component">
    <group-lookup
      class="lookup-container"
      :groups="d_groups.data"
      :initialize_from_url="true"
      @update_group_selected="d_selected_group = $event"
    ></group-lookup>
    <template v-if="d_selected_group !== null">
      <group-members
        class="group-members"
        :group="d_selected_group"
        :include_late_day_totals="true"
      >
      </group-members>

      <div class="extra-info" v-if="d_selected_group !== null">
        <div
          class="extension-text"
          v-if="d_selected_group.extended_due_date !== null"
        >
          Extension:
          <span class="extension">{{
            format_datetime(d_selected_group.extended_due_date)
          }}</span>
        </div>
        <div
          class="bonus-submissions-wrapper"
          v-if="
            project.num_bonus_submissions !== 0 ||
            d_selected_group.bonus_submissions_remaining !== 0
          "
        >
          <span class="num-bonus-submissions">
            {{ d_selected_group.bonus_submissions_remaining }}
          </span>
          bonus submission(s) remaining.
        </div>
      </div>

      <submission-list
        class="student-lookup-submission-list"
        :course="course"
        :project="project"
        :group="d_selected_group"
      ></submission-list>
    </template>
  </div>
</template>

<script lang="ts">
import { Course, Group, GroupObserver, Project } from "ag-client-typescript";
import { ArraySet, member_names_less } from "@/array_set";
import GroupLookup from "@/components/group_lookup.vue";
import GroupMembers from "@/components/project_view/group_members.vue";
import SubmissionList from "@/components/submission_list/submission_list.vue";
import { new_handle_global_errors_async } from "@/error_handling";
import { Created, Destroyed } from "@/lifecycle";
import { format_datetime, safe_assign } from "@/utils";
import { PropType, Ref, ref, onUnmounted, defineComponent } from "vue";

export default defineComponent({
  name: "StudentLookup",
  components: {
    GroupLookup,
    GroupMembers,
    SubmissionList,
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
    const d_groups = ref(
      new ArraySet<Group>([], {
        less_func: member_names_less,
      }),
    );

    const d_selected_group = ref(null) as Ref<Group | null>;

    const d_loading = ref(true);

    const created = new_handle_global_errors_async(async () => {
      d_groups.value = new ArraySet<Group>(
        await Group.get_all_from_project(props.project.pk),
        {
          less_func: member_names_less,
        },
      );
      Group.subscribe(observer);
      d_loading.value = false;
    });

    onUnmounted(() => {
      Group.unsubscribe(observer);
    });

    const observer = {
      update_group_created: (group: Group): void => {
        if (group.project === props.project.pk) {
          d_groups.value.insert(group);
        }
      },
      update_group_changed: (group: Group): void => {},
      update_group_merged: (
        new_group: Group,
        group1_pk: number,
        group2_pk: number,
      ): void => {},
    };

    created();

    return {
      d_groups,
      d_selected_group,
      d_loading,
      format_datetime,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/colors.scss";
@import "@/styles/loading.scss";

.lookup-container {
  margin: 0.5rem;
}

.group-members {
  margin: 0.5rem;
}

.extra-info {
  margin: 0.625rem;
}

.extension {
  color: darken($ocean-blue, 10%);
}

.extension-text {
  font-weight: bold;
  font-size: 1.1rem;
}

.bonus-submissions-wrapper {
  margin: 0.25rem 0;
}

.num-bonus-submissions {
  color: darken($green, 5%);
  font-weight: bold;
}

.student-lookup-submission-list {
  border-top: 1px solid $pebble-medium;
}
</style>
