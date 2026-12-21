<template>
  <div
    class="group-summary-panel"
    :class="{
      graded: handgrading_status === HandgradingStatus.graded,
      ungraded: handgrading_status === HandgradingStatus.ungraded,
      'in-progress': handgrading_status === HandgradingStatus.in_progress,
      'no-handgradeable-submission':
        handgrading_status === HandgradingStatus.no_handgradeable_submission,
    }"
  >
    <div class="member-names">
      <div
        class="member-name"
        v-for="member of group_summary.member_names"
        :key="member"
      >
        {{ member }}
      </div>
    </div>
    <div class="status">
      {{ status_text }}
    </div>
  </div>
</template>

<script lang="ts">
import * as ag_cli from "ag-client-typescript";
import {
  get_handgrading_status,
  HandgradingStatus,
} from "./handgrading_status";
import { PropType, computed, defineComponent } from "vue";

export default defineComponent({
  name: "GroupSummaryPanel",
  props: {
    group_summary: {
      type: null as unknown as PropType<ag_cli.GroupWithHandgradingResultSummary>,
      required: true,
    },
  },
  setup(props) {
    const handgrading_status = computed(() => {
      return get_handgrading_status(props.group_summary);
    });

    const status_text = computed(() => {
      const status = get_handgrading_status(props.group_summary);
      if (status === HandgradingStatus.graded) {
        const result = props.group_summary.handgrading_result!;
        return `${result.total_points}/${result.total_points_possible}`;
      }
      return status;
    });

    return {
      HandgradingStatus,
      handgrading_status,
      status_text,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/colors.scss" as *;

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.group-summary-panel {
  display: flex;
  justify-content: space-between;
  font-size: 0.875rem;
}

.member-names,
.status {
  padding: 0.25rem 0.375rem;
}

.member-name {
  padding: 0.125rem 0;
}

.graded {
  color: color.adjust($green, $lightness: -35%);
}

.ungraded {
  color: color.adjust($orange, $lightness: -35%);
}

.in-progress {
  color: color.adjust($ocean-blue, $lightness: -10%);
}

.no-handgradeable-submission {
  color: $normal-text-color-3;
}
</style>
