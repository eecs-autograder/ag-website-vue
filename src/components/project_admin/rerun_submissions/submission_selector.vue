<template>
  <!-- Given a Group, loads a list of its submissions and shows a checkbox
       for each submission. -->

  <div class="submission-selector">
    <div
      class="header"
      role="button"
      tabindex="0"
      :aria-expanded="!d_collapsed"
      @click="d_collapsed = !d_collapsed"
      @keydown.enter="d_collapsed = !d_collapsed"
      @keydown.space.prevent="d_collapsed = !d_collapsed"
    >
      <i
        class="caret fas"
        :class="d_collapsed ? 'fa-caret-right' : 'fa-caret-down'"
        aria-hidden="true"
      ></i>
      <div class="member-names">
        <div
          class="member-name"
          v-for="(member, index) of group.member_names"
          :key="index"
        >
          {{ member
          }}<span class="separator" v-if="index < group.member_names.length - 1"
            >,</span
          >
        </div>
      </div>
    </div>
    <div v-show="!d_collapsed">
      <div v-if="d_loading" class="loading-horiz-centered loading-medium">
        <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
      </div>
      <div v-else class="selector-body">
        <div class="button-footer">
          <button
            data-testid="select_all_button"
            class="white-button"
            @click="select_all"
          >
            <i class="far fa-check-square" aria-hidden="true"></i>
            Select All
          </button>
          <button
            data-testid="clear_all_button"
            class="white-button"
            @click="clear_all"
          >
            <i class="far fa-square" aria-hidden="true"></i>
            Clear All
          </button>
          <button
            data-testid="remove_group_button"
            class="white-button"
            @click="$emit('remove_group', group)"
          >
            <i class="fas fa-times" aria-hidden="true"></i>
            Remove Group
          </button>
        </div>
        <div
          class="checkbox-input-container"
          ref="submission_checkbox"
          data-testid="submission_checkbox"
          v-for="submission of d_submissions"
          :key="submission.pk"
        >
          <label>
            <input
              type="checkbox"
              class="checkbox"
              :checked="d_selected_submissions.has(submission)"
              @change="toggle_submission(submission)"
            />
            {{ format_datetime(submission.timestamp) }}
          </label>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import * as ag_cli from "ag-client-typescript";
import { ArraySet, pk_more } from "@/array_set";
import { handle_global_errors_async } from "@/error_handling";
import { format_datetime } from "@/utils";
import { PropType, Ref, ref, defineComponent } from "vue";

export default defineComponent({
  name: "SubmissionSelector",
  props: {
    group: {
      type: ag_cli.Group as PropType<ag_cli.Group>,
      required: true,
    },
  },
  emits: ["submissions_unselected", "submissions_selected", "remove_group"],
  setup(props, { emit }) {
    const d_submissions = ref([]) as Ref<ag_cli.Submission[]>;

    const d_selected_submissions = ref(
      new ArraySet<ag_cli.Submission>([], {
        less_func: pk_more,
      }),
    );

    const d_loading = ref(true);

    const d_collapsed = ref(false);

    const created = handle_global_errors_async(async () => {
      d_submissions.value = await ag_cli.Submission.get_all_from_group(
        props.group.pk,
      );
      d_loading.value = false;
    });

    const toggle_submission = (submission: ag_cli.Submission) => {
      if (d_selected_submissions.value.has(submission)) {
        d_selected_submissions.value.remove(submission);
        emit("submissions_unselected", [submission]);
      } else {
        d_selected_submissions.value.insert(submission);
        emit("submissions_selected", [submission]);
      }
    };

    const select_all = () => {
      d_selected_submissions.value = new ArraySet(d_submissions.value.slice(), {
        less_func: pk_more,
      });
      emit("submissions_selected", d_selected_submissions.value.data);
    };

    const clear_all = () => {
      const to_emit = d_selected_submissions.value.data;
      d_selected_submissions.value = new ArraySet([], {
        less_func: pk_more,
      });
      emit("submissions_unselected", to_emit);
    };

    void created();

    return {
      d_submissions,
      d_selected_submissions,
      d_loading,
      d_collapsed,
      format_datetime,
      toggle_submission,
      select_all,
      clear_all,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;
@use "@/styles/button_styles.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/loading.scss" as *;
@use "@/styles/section_header.scss" as *;

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.header {
  @include collapsible-section-header($line-color: $pebble-dark);
}

.member-names {
  display: flex;
  flex-wrap: wrap;

  .separator {
    margin-right: 0.25rem;
  }
}

.selector-body {
  margin-left: 0.75rem;
}
</style>
