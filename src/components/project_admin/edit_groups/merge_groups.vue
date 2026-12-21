<template>
  <div id="merge-groups-component">
    <div class="merge-groups-container">
      <div class="form-field-wrapper">
        <div class="label"> Group 1 </div>
        <group-lookup
          ref="group_lookup"
          :groups="available_groups"
          aria_label="Search for Group 1 by username"
          @update_group_selected="group_1 = $event"
        >
        </group-lookup>
        <div class="group-members" v-if="group_1 !== null">
          <div
            v-for="(member, index) of group_1.member_names"
            :key="index"
            class="group-member"
          >
            {{ member }}
          </div>
        </div>
      </div>
      <div class="spacer"></div>
      <div class="form-field-wrapper">
        <div class="label"> Group 2 </div>
        <group-lookup
          ref="group_lookup"
          :groups="available_groups"
          aria_label="Search for Group 2 by username"
          @update_group_selected="group_2 = $event"
        >
        </group-lookup>
        <div class="group-members" v-if="group_2 !== null">
          <div
            v-for="(member, index) of group_2.member_names"
            :key="index"
            class="group-member"
          >
            {{ member }}
          </div>
        </div>
      </div>
    </div>

    <APIErrors ref="api_errors"> </APIErrors>
    <div class="modal-button-footer">
      <button
        id="merge-groups-button"
        @click="merge_groups"
        type="button"
        :disabled="group_1 === null || group_2 === null || d_merging"
      >
        Merge Groups
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import { Group, Project } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import GroupLookup from "@/components/group_lookup.vue";
import ValidatedForm from "@/components/validated_form.vue";
import {
  handle_api_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { PropType, Ref, ref, computed, defineComponent } from "vue";

export default defineComponent({
  name: "MergeGroups",
  components: {
    APIErrors,
    GroupLookup,
    ValidatedForm,
  },
  props: {
    project: {
      type: Object as PropType<Project>,
      required: true,
    },
    groups: {
      type: Array as PropType<Group[]>,
      required: true,
    },
  },
  setup(props) {
    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const group_1 = ref(null) as Ref<Group | null>;

    const group_2 = ref(null) as Ref<Group | null>;

    const d_merging = ref(false);

    const available_groups = computed(() => {
      if (group_1.value === null && group_2.value === null) {
        return props.groups;
      } else if (group_1.value === null) {
        return props.groups.filter((group) => group.pk !== group_2.value!.pk);
      } else if (group_2.value === null) {
        return props.groups.filter((group) => group.pk !== group_1.value!.pk);
      }
      return props.groups.filter(
        (group) =>
          group.pk !== group_1.value!.pk && group.pk !== group_2.value!.pk,
      );
    });

    const merge_groups = handle_api_errors_async(
      make_error_handler_func(api_errors),
    )(async () => {
      try {
        d_merging.value = true;
        await group_1.value!.merge_groups(group_2.value!.pk);
      } finally {
        d_merging.value = false;
      }
    });

    return {
      group_1,
      group_2,
      d_merging,
      available_groups,
      merge_groups,
      api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/button_styles.scss" as *;
@use "@/styles/forms.scss" as *;

.merge-groups-container {
  display: flex;
  flex-wrap: wrap;

  .form-field-wrapper {
    flex-grow: 1;
  }
}

.spacer {
  width: 2rem;
  height: 0;
}

.group-members {
  border: 1px solid color.adjust(lavender, $lightness: -3%);
  background-color: lavender;
  margin: 0.625rem 0;
  padding-top: 0.5rem;
  border-radius: 2px;
}

.group-member {
  padding: 0 0.625rem 0.5rem 0.625rem;
  font-size: 1rem;
}

#merge-groups-button {
  @extend .green-button;
}
</style>
