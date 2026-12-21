<template>
  <div id="group-lookup-component">
    <div class="group-lookup-search-bar">
      <dropdown-typeahead
        ref="group_typeahead"
        placeholder_text="Enter a username"
        :aria_label="aria_label"
        :choices="groups"
        @item_selected="on_group_selected"
        :filter_fn="group_filter_fn"
      >
        <template slot-scope="{ item }">
          <span v-for="(member, index) of item.member_names">
            <span class="typeahead-row">
              {{ member
              }}{{ index === item.member_names.length - 1 ? "" : ", " }}
            </span>
          </span>
        </template>
      </dropdown-typeahead>
    </div>
  </div>
</template>

<script lang="ts">
import { Group } from "ag-client-typescript";
import DropdownTypeahead from "@/components/dropdown_typeahead.vue";
import { Created } from "@/lifecycle";
import { get_query_param } from "@/utils";
import { useRoute, useRouter } from "vue-router/composables";
import { PropType, defineComponent } from "vue";

export default defineComponent({
  name: "GroupLookup",
  components: {
    DropdownTypeahead,
  },
  props: {
    groups: {
      type: Array as PropType<Group[]>,
      required: true,
    },
    aria_label: {
      type: String,
      default: "Search for group by username",
    },
    initialize_from_url: {
      type: Boolean,
      default: false,
    },
  },
  emits: ["update_group_selected"],
  setup(props, { emit }) {
    const route = useRoute();

    const router = useRouter();

    const created = () => {
      if (props.initialize_from_url) {
        let requested_group_pk = get_query_param(
          route.query,
          "current_student_lookup",
        );
        if (requested_group_pk !== null) {
          on_group_selected(
            props.groups.find(
              (group) => group.pk === Number(requested_group_pk),
            )!,
          );
        }
      }
    };

    const group_filter_fn = (group: Group, filter_text: string) => {
      for (let member_name of group.member_names) {
        if (member_name.toLowerCase().indexOf(filter_text.toLowerCase()) >= 0) {
          return true;
        }
      }
      return false;
    };

    const on_group_selected = (group: Group) => {
      emit("update_group_selected", group);
      router
        .replace({
          query: {
            ...route.query,
            current_student_lookup: group.pk.toString(),
          },
        })
        .catch((err) => {}); // Ignore "NavigationDuplicated"
    };

    created();

    return {
      group_filter_fn,
      on_group_selected,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/colors.scss";

.typeahead-row {
  font-size: 0.875rem;
  padding-right: 0.25rem;
}
</style>
