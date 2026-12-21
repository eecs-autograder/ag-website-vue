<template>
  <div v-if="d_has_hints" class="mutant-hints">
    <fieldset class="fieldset">
      <legend class="legend">Hints</legend>

      <div
        class="unlocked-hint-wrapper"
        v-for="hint of d_unlocked_hints"
        :key="hint.pk"
      >
        <unlocked-hint
          :hint="hint"
          ref="unlocked_hint"
          tabindex="-1"
        ></unlocked-hint>
      </div>

      <div
        v-if="d_hint_limits !== null && d_unlocked_hints.length !== 0"
        class="hint-limits"
      >
        <div>
          <span class="num-hints-unlocked">{{
            d_hint_limits.num_hints_unlocked.today
          }}</span><span v-if="d_hint_limits.num_hints_allowed.today !== null"
            >/{{ d_hint_limits.num_hints_allowed.today }}</span
          >
          hint(s) unlocked today.
        </div>

        <div>
          <span class="num-hints-unlocked">{{
            d_hint_limits.num_hints_unlocked.submission
          }}</span><span
            v-if="d_hint_limits.num_hints_allowed.submission !== null"
            >/{{ d_hint_limits.num_hints_allowed.submission }}</span
          >
          hint(s) unlocked on this submission.
        </div>
      </div>

      <div
        v-if="
          d_hints_remaining !== null &&
          d_hints_remaining.num_hints_remaining !== 0
        "
        class="request-hint-wrapper"
      >
        Not sure what else to test?<br />
        <span class="num-hints-remaining">{{
          d_hints_remaining.num_hints_remaining
        }}</span>
        more hint(s) remain for
        {{ display_mutant_name(d_hints_remaining) }}
        <div class="request-hint-button-wrapper">
          <button
            @click="request_hint"
            class="blue-button request-hint-button"
            :disabled="d_requesting_new_hint || reached_daily_hint_limit"
          >
            Request a hint
          </button>
        </div>
      </div>
      <div
        v-if="
          d_hints_remaining !== null &&
          d_hints_remaining.num_hints_remaining === 0
        "
        class="request-hint-wrapper all-hints-unlocked-msg"
      >
        All hints unlocked for {{ display_mutant_name(d_hints_remaining) }}.
        Once you catch this bug, you can request hints for other remaining bugs.
      </div>
    </fieldset>

    <modal
      ref="unrated_hints_modal"
      v-if="d_show_unrated_hints_modal"
      @close="d_show_unrated_hints_modal = false"
      :click_outside_to_close="true"
      size="large"
      :include_closing_x="true"
    >
      <div class="modal-header" style="font-size: 1.5rem; font-weight: bold">
        We value your feedback
      </div>

      <div style="margin: 0.5rem 0">
        <template v-if="has_unrated_hints">
          Please take a moment to tell us about the hint(s) you've received
        </template>

        Thank you! Please request your hint by clicking the button below.
      </div>

      <div
        class="unlocked-hint-wrapper"
        v-for="hint of unrated_hints"
        :key="hint.pk"
      >
        <unlocked-hint :hint="hint"></unlocked-hint>
      </div>

      <div class="modal-button-footer">
        <label class="checkbox-label" v-if="has_unrated_hints">
          <input
            type="checkbox"
            class="checkbox"
            v-model="d_decline_to_give_feedback"
          />
          I decline to give feedback, <br />
          please give me a hint anyway
        </label>
        <button
          type="button"
          data-testid="submit_button"
          :class="has_unrated_hints ? 'orange-button' : 'blue-button'"
          style="margin-left: auto"
          @click="request_hint"
          :disabled="!d_decline_to_give_feedback && has_unrated_hints"
        >
          Request Hint
        </button>
      </div>
    </modal>
  </div>
</template>

<script lang="ts">
// istanbul ignore file

import {
  FeedbackCategory,
  HttpClient,
  HttpError,
  MutationTestSuiteResultFeedback,
  Submission,
} from "ag-client-typescript";
import { handle_global_errors_async } from "@/error_handling";
import UnlockedHint from "./unlocked_hint.vue";
import {
  HintRatingData,
  MutantHintService,
  UnlockedHintData,
  display_mutant_name,
} from "./mutant_hint_service";
import { toggle } from "@/utils";
import Modal from "@/components/modal.vue";
import { UnratedMutantHintData } from "@/components/submission_list/submission_list.vue";
import {
  ComponentPublicInstance,
  PropType,
  inject,
  Ref,
  ref,
  computed,
  onBeforeUnmount,
  nextTick,
  watch,
  defineComponent,
} from "vue";

interface HintLimits {
  num_hints_unlocked: {
    today: number;
    submission: number;
  };
  num_hints_allowed: {
    today: number;
    submission: number;
  };
}

interface HintsRemaining {
  num_hints_remaining: number;
  mutant_name: string;
  true_mutant_name?: string;
}

export default defineComponent({
  name: "MutantHints",
  components: {
    Modal,
    UnlockedHint,
  },
  props: {
    mutation_test_suite_result: {
      type: Object as PropType<MutationTestSuiteResultFeedback>,
      required: true,
    },
    submission: {
      type: Object as PropType<Submission>,
      required: true,
    },
    fdbk_category: {
      type: String as PropType<FeedbackCategory>,
      required: true,
    },
  },
  setup(props) {
    const unlocked_hint = ref(null) as Ref<ComponentPublicInstance[] | null>;

    const unrated_mutant_hint_data = inject<UnratedMutantHintData>(
      "unrated_mutant_hint_data",
    )!;

    const d_has_hints = ref<boolean | null>(null);

    const d_hints_remaining = ref(null) as Ref<HintsRemaining | null>;

    const d_unlocked_hints = ref([]) as Ref<UnlockedHintData[]>;

    const d_hint_limits = ref(null) as Ref<HintLimits | null>;

    const d_requesting_new_hint = ref<boolean>(false);

    const d_show_unrated_hints_modal = ref<boolean>(false);

    const d_decline_to_give_feedback = ref<boolean>(false);

    const unrated_hints = computed(() => {
      return unrated_mutant_hint_data.unrated_hints;
    });

    const has_unrated_hints = computed(() => {
      return unrated_hints.value.length !== 0;
    });

    const reached_daily_hint_limit = computed(() => {
      if (
        d_hint_limits.value?.num_hints_allowed.submission === null &&
        d_hint_limits.value.num_hints_allowed.today === null
      ) {
        return false;
      }
      if (
        d_hint_limits.value?.num_hints_allowed.submission !== null &&
        d_hint_limits.value?.num_hints_allowed.submission ===
          d_hint_limits.value?.num_hints_unlocked.submission
      ) {
        return true;
      }
      if (
        d_hint_limits.value?.num_hints_allowed.today !== null &&
        d_hint_limits.value?.num_hints_allowed.today ===
          d_hint_limits.value?.num_hints_unlocked.today
      ) {
        return true;
      }
      return false;
    });

    const on_mutation_test_suite_results_change = (
      new_value: MutationTestSuiteResultFeedback,
      old_value: MutationTestSuiteResultFeedback,
    ) => {
      return load_hint_info();
    };

    const created = async () => {
      await load_hint_info();
      MutantHintService.subscribe(observer);
    };

    onBeforeUnmount(() => {
      MutantHintService.unsubscribe(observer);
    });

    const load_hint_info = handle_global_errors_async(async () => {
      try {
        await load_hint_limits();
        const unlocked_hints_response = await HttpClient.get_instance().get<
          UnlockedHintData[]
        >(
          `/mutation_test_suite_results/${props.mutation_test_suite_result.pk}/hints/`,
        );
        d_unlocked_hints.value = unlocked_hints_response.data;
        d_unlocked_hints.value.sort((a, b) => a.pk - b.pk);
        d_has_hints.value = true;
      } catch (e) {
        if (e instanceof HttpError && e.status === 404) {
          d_has_hints.value = false;
        } else {
          // istanbul ignore next
          throw e;
        }
      }
    });

    const load_hint_limits = handle_global_errors_async(async () => {
      try {
        const limits_response = await HttpClient.get_instance().get<HintLimits>(
          `/mutation_test_suite_results/${props.mutation_test_suite_result.pk}/mutant_hint_limits/`,
        );
        d_hint_limits.value = limits_response.data;
        const hints_available_response =
          await HttpClient.get_instance().get<HintsRemaining>(
            `/mutation_test_suite_results/${props.mutation_test_suite_result.pk}/num_hints_remaining/`,
          );
        if (hints_available_response.status === 204) {
          d_hints_remaining.value = null;
        } else {
          d_hints_remaining.value = hints_available_response.data;
        }
      } catch (e) {
        if (e instanceof HttpError && e.status === 404) {
          d_has_hints.value = false;
        } else {
          // istanbul ignore next
          throw e;
        }
      }
    });

    const request_hint = handle_global_errors_async(async () => {
      return toggle(d_requesting_new_hint, "value", async () => {
        if (has_unrated_hints.value && !d_show_unrated_hints_modal.value) {
          d_show_unrated_hints_modal.value = true;
        } else {
          try {
            await MutantHintService.request_new_hint(
              props.mutation_test_suite_result.pk,
            );
          } finally {
            d_show_unrated_hints_modal.value = false;
          }
        }
      });
    });

    const observer = {
      update_hint_unlocked: (hint: UnlockedHintData): void => {
        if (
          hint.mutation_test_suite_result ===
          props.mutation_test_suite_result.pk
        ) {
          d_unlocked_hints.value.push(hint);
        }
        void nextTick(() => {
          const component = (<ComponentPublicInstance[]>unlocked_hint.value)[
            d_unlocked_hints.value.length - 1
          ];
          (<HTMLElement>component.$el).focus();
        });
        void load_hint_limits();
      },
      update_hint_rated: (hint_pk: number, data: HintRatingData): void => {
        const index = d_unlocked_hints.value.findIndex(
          (item) => item.pk === hint_pk,
        );
        if (index !== -1) {
          d_unlocked_hints.value[index].hint_rating = data.hint_rating;
          d_unlocked_hints.value[index].user_comment = data.user_comment;
        }
      },
    };

    void created();

    watch(
      () => props.mutation_test_suite_result,
      on_mutation_test_suite_results_change,
    );

    return {
      unrated_mutant_hint_data,
      d_has_hints,
      d_hints_remaining,
      d_unlocked_hints,
      d_hint_limits,
      d_requesting_new_hint,
      display_mutant_name,
      d_show_unrated_hints_modal,
      d_decline_to_give_feedback,
      unrated_hints,
      has_unrated_hints,
      reached_daily_hint_limit,
      on_mutation_test_suite_results_change,
      load_hint_info,
      load_hint_limits,
      request_hint,
      unlocked_hint,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/button_styles.scss" as *;

.fieldset {
  margin-top: 5px;
  border-width: 1px;
  border-color: $light-blue;
  border-bottom: none;
  border-left: none;
  border-right: none;
  min-width: 0;
  padding-right: 0;
  padding-bottom: 5px;
}

.legend {
  font-weight: bold;
  font-size: 18px;
  color: black;
}

.unlocked-hint-wrapper {
  margin-bottom: 0.5rem;

  &:last-of-type {
    margin-bottom: 0;
  }
}

.hint-limits {
  padding-bottom: 0.5rem;
  font-size: 0.875rem;
}

.request-hint-wrapper {
  padding: 0.25rem 0;
}

.request-hint-button-wrapper {
  padding-top: 0.125rem;
}

.request-hint-button {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
}

.num-hints-unlocked,
.num-hints-remaining {
  color: color.adjust($green, $lightness: -5%);
  font-weight: bold;
}

.all-hints-unlocked-msg {
  font-size: 0.9em;
}
</style>
