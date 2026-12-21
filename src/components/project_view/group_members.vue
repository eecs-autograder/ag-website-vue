<template>
  <table class="group-members-container" cellpadding="0">
    <tbody>
      <tr>
        <th scope="col" class="header-cell">
          <template v-if="group.member_names.length > 1">
            Group members
          </template>
          <template v-else> Student </template>
        </th>
        <th scope="col" v-if="show_late_days" class="header-cell">
          Late Day Tokens
        </th>
      </tr>
      <tr
        v-for="(member, index) of group.member_names"
        :key="member"
        :class="{ 'odd-row': index % 2 !== 0 }"
      >
        <td ref="member_name" data-testid="member_name" class="body-cell">
          {{ member }}
        </td>
        <td
          ref="late_days"
          data-testid="late_days"
          class="body-cell"
          v-if="member in d_late_day_totals"
        >
          {{ d_late_day_totals[member] }}
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script lang="ts">
import { Group, User } from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import { handle_global_errors_async } from "@/error_handling";
import {
  PropType,
  inject,
  Ref,
  ref,
  computed,
  watch,
  defineComponent,
} from "vue";

export default defineComponent({
  name: "GroupMembers",
  props: {
    group: {
      type: Object as PropType<Group>,
      required: true,
    },
    include_late_day_totals: {
      type: Boolean,
      default: false,
    },
  },
  setup(props) {
    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_late_day_totals = ref({}) as Ref<{
      [username: string]: number;
    }>;

    const show_late_days = computed(() => {
      return (
        props.include_late_day_totals &&
        d_globals.current_course!.num_late_days !== 0
      );
    });

    const created = () => {
      return load_late_days();
    };

    const on_group_changed = (new_group: Group, old_group: Group) => {
      return load_late_days();
    };

    const load_late_days = handle_global_errors_async(async () => {
      if (!show_late_days.value) {
        return;
      }
      const new_totals: {
        [username: string]: number;
      } = {};
      for (const member_name of props.group.member_names) {
        const response = await User.get_num_late_days(
          d_globals.current_course!.pk,
          member_name,
        );
        new_totals[member_name] = response.late_days_remaining;
      }
      d_late_day_totals.value = new_totals;
    });

    void created();

    watch(() => props.group, on_group_changed);

    return {
      d_globals,
      d_late_day_totals,
      show_late_days,
      on_group_changed,
      load_late_days,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

.group-members-container {
  border-collapse: collapse;

  border: 2px solid $pebble-medium;
  border-radius: 3px;
  width: 100%;
  max-width: 500px;

  .header-cell {
    padding: 0.625rem;
    font-weight: bold;
    text-align: left;
    background-color: $white-gray;
  }

  .body-cell {
    font-size: 1rem;
    padding: 0.5rem;
  }

  .odd-row {
    background-color: $white-gray;
  }
}
</style>
