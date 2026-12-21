<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
  </div>
  <div v-else id="edit-groups-component">
    <div class="edit-group-container">
      <div class="section-title"> Edit Group </div>
      <group-lookup
        ref="group_lookup"
        :groups="groups_by_members.data as Group[]"
        :initialize_from_url="true"
        @update_group_selected="selected_group = $event"
      >
      </group-lookup>
      <edit-single-group
        v-if="selected_group !== null"
        :course="course"
        :project="project"
        :group="selected_group"
      >
      </edit-single-group>
    </div>
    <div class="extensions-container">
      <table class="extensions-table">
        <tbody>
          <tr>
            <th class="section-title" colspan="2">Extensions Granted</th>
          </tr>
          <template
            v-for="(group, index) of groups_with_extensions"
            :key="group.pk"
          >
            <tr
              :class="index % 2 === 0 ? 'even-row' : 'odd-row'"
              v-if="group.extended_due_date !== null"
            >
              <td class="group-members">
                <div
                  v-for="(member_name, index) of group.member_names"
                  :key="index"
                  :class="{
                    'space-out-members':
                      index !== group.member_names.length - 1,
                  }"
                >
                  {{ member_name }}
                </div>
              </td>
              <td class="extension-date">
                {{ format_datetime(group.extended_due_date) }}
              </td>
            </tr></template
          >
        </tbody>
      </table>
      <div v-if="groups_with_extensions.length === 0">
        No extensions have been issued for this project.
      </div>
    </div>

    <modal
      v-if="d_show_create_group_modal"
      @close="d_show_create_group_modal = false"
      ref="create_group_modal"
      click_outside_to_close
      size="large"
      aria_label="Create new group modal"
    >
      <div class="modal-header"> Create New Group </div>
      <create-single-group
        :course="course"
        :project="project"
      ></create-single-group>
    </modal>

    <modal
      v-if="d_show_merge_groups_modal"
      @close="d_show_merge_groups_modal = false"
      ref="merge_groups_modal"
      click_outside_to_close
      size="large"
      aria_label="Merge groups modal"
    >
      <div class="modal-header">Merge Groups</div>
      <merge-groups
        :project="project"
        :groups="groups_by_members.data as Group[]"
        ref="merge_groups"
      >
      </merge-groups>
    </modal>

    <div class="fixed-footer">
      <button
        class="create-group-button"
        type="button"
        @click="d_show_create_group_modal = true"
      >
        Create New Group
      </button>

      <button
        class="merge-groups-button"
        type="button"
        :disabled="groups_by_pk.data.length < 2"
        @click="d_show_merge_groups_modal = true"
      >
        Merge Groups
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import { Course, Group, Project } from "ag-client-typescript";
import {
  ArraySet,
  HasMemberNames,
  HasPK,
  member_names_less,
  pk_less,
} from "@/array_set";
import GroupLookup from "@/components/group_lookup.vue";
import Modal from "@/components/modal.vue";
import CreateSingleGroup from "@/components/project_admin/edit_groups/create_single_group.vue";
import EditSingleGroup from "@/components/project_admin/edit_groups/edit_single_group.vue";
import MergeGroups from "@/components/project_admin/edit_groups/merge_groups.vue";
import { handle_global_errors_async } from "@/error_handling";
import { deep_copy, format_datetime } from "@/utils";
import {
  PropType,
  Ref,
  ref,
  computed,
  onMounted,
  onBeforeUnmount,
  defineComponent,
} from "vue";

export default defineComponent({
  name: "EditGroups",
  components: {
    CreateSingleGroup,
    EditSingleGroup,
    GroupLookup,
    MergeGroups,
    Modal,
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
    const d_loading = ref(true);

    const groups_by_members = ref(
      new ArraySet<Group, HasMemberNames>([], {
        less_func: member_names_less,
      }),
    );

    const groups_by_pk = ref(
      new ArraySet<Group, HasPK>([], {
        less_func: pk_less,
      }),
    );

    const d_groups_with_extensions = ref(
      new ArraySet<Group, HasPK>([], {
        less_func: pk_less,
      }),
    );

    const selected_group = ref(null) as Ref<Group | null>;

    const d_show_create_group_modal = ref(false);

    const d_show_merge_groups_modal = ref(false);

    const groups_with_extensions = computed(() => {
      const groups = d_groups_with_extensions.value.data.slice();
      groups.sort((group_a: Group, group_b: Group) => {
        if (group_a.extended_due_date === group_b.extended_due_date) {
          return group_a.member_names[0].localeCompare(group_b.member_names[0]);
        }
        return group_a.extended_due_date!.localeCompare(
          group_b.extended_due_date!,
        );
      });
      return groups;
    });

    const created = handle_global_errors_async(async () => {
      const groups = await Group.get_all_from_project(props.project.pk);
      groups_by_members.value = new ArraySet<Group, HasMemberNames>(
        groups.slice(),
        {
          less_func: member_names_less,
        },
      );
      groups_by_pk.value = new ArraySet<Group, HasPK>(groups.slice(), {
        less_func: pk_less,
      });
      d_groups_with_extensions.value = new ArraySet<Group, HasPK>(
        groups.filter((group) => group.extended_due_date !== null),
        {
          less_func: pk_less,
        },
      );
      d_loading.value = false;
    });

    onMounted(() => {
      Group.subscribe(observer);
    });

    onBeforeUnmount(() => {
      Group.unsubscribe(observer);
    });

    const observer = {
      update_group_created: (group: Group): void => {
        if (group.project !== props.project.pk) {
          return;
        }
        const copy = deep_copy(group, Group);
        groups_by_pk.value.insert(copy);
        groups_by_members.value.insert(copy);

        // Note: A newly created group won't have an extension.

        selected_group.value = copy;
        d_show_create_group_modal.value = false;
      },
      update_group_changed: (group: Group): void => {
        if (group.project !== props.project.pk) {
          return;
        }
        const original = groups_by_pk.value.get(group);
        groups_by_members.value.remove(original);
        groups_by_pk.value.remove(original);
        const copy = deep_copy(group, Group);
        groups_by_pk.value.insert(copy);
        groups_by_members.value.insert(copy);
        d_groups_with_extensions.value.remove(original, false);
        if (copy.extended_due_date !== null) {
          d_groups_with_extensions.value.insert(copy);
        }
      },
      update_group_merged: (
        new_group: Group,
        group1_pk: number,
        group2_pk: number,
      ): void => {
        if (new_group.project !== props.project.pk) {
          return;
        }
        const original1 = groups_by_pk.value.get({
          pk: group1_pk,
        });
        const original2 = groups_by_pk.value.get({
          pk: group2_pk,
        });
        groups_by_members.value.remove(original1);
        groups_by_members.value.remove(original2);
        groups_by_pk.value.remove(original1);
        groups_by_pk.value.remove(original2);
        d_groups_with_extensions.value.remove(original1, false);
        d_groups_with_extensions.value.remove(original2, false);
        const copy = deep_copy(new_group, Group);
        groups_by_pk.value.insert(copy);
        groups_by_members.value.insert(copy);
        if (copy.extended_due_date !== null) {
          d_groups_with_extensions.value.insert(copy);
        }
        d_show_merge_groups_modal.value = false;
      },
    };

    void created();

    return {
      d_loading,
      groups_by_members,
      groups_by_pk,
      d_groups_with_extensions,
      selected_group,
      d_show_create_group_modal,
      d_show_merge_groups_modal,
      format_datetime,
      groups_with_extensions,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/fixed_footer.scss" as *;
@use "@/styles/loading.scss" as *;
@use "@/styles/modal.scss" as *;

* {
  box-sizing: border-box;
}

$footer-height: 2.875rem;

#edit-groups-component {
  margin: 0.75rem;
  margin-bottom: 0;
  padding-bottom: calc(#{$footer-height} + 1rem);

  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;

  max-width: 1100px;
}

.section-title {
  font-weight: bold;
  padding-bottom: 0.5rem;
}

.edit-group-container {
  margin-bottom: 1.5rem;

  width: 100%;
  max-width: 600px;
}

.extensions-table {
  text-align: left;
  border-collapse: collapse;
  font-size: 1rem;
  width: 100%;
}

.even-row {
  background-color: hsl(210, 20%, 96%);
}

.odd-row {
  background-color: hsl(210, 20%, 90%);
}

.group-members,
.extension-date {
  padding: 0.625rem;
}

.space-out-members {
  padding-bottom: 0.25rem;
}

.fixed-footer {
  @include fixed-footer($footer-height);

  :is(button, .button):last-child {
    margin-right: 0.25rem;
    margin-left: 0.75rem;
  }

  .merge-groups-button {
    @extend .teal-button;
  }

  .create-group-button {
    @extend .teal-button;
  }
}
</style>
