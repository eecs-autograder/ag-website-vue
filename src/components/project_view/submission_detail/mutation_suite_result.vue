<template>
  <div class="mutation-suite-result">
    <mutant-hints
      :mutation_test_suite_result="mutation_test_suite_result"
      :fdbk_category="fdbk_category"
      :submission="submission"
    ></mutant-hints>

    <div
      v-if="show_setup_fieldset"
      class="fieldset"
      role="region"
      :aria-label="`${mutation_test_suite_result.mutation_test_suite_name} setup result`"
    >
      <div class="legend" data-testid="setup_command_name">
        {{
          mutation_test_suite_result.setup_command_name !== null
            ? mutation_test_suite_result.setup_command_name
            : "Setup"
        }}
      </div>
      <div data-testid="setup_section">
        <div
          v-if="
            mutation_test_suite_result.setup_return_code !== null ||
            (mutation_test_suite_result.setup_timed_out !== null &&
              mutation_test_suite_result.setup_timed_out)
          "
          data-testid="setup_return_code"
          class="feedback-row"
        >
          <div class="feedback-label"> Exit status: </div>
          <div class="feedback">
            <div class="correctness-output">
              <span
                v-if="
                  mutation_test_suite_result.setup_timed_out !== null &&
                  mutation_test_suite_result.setup_timed_out
                "
              >
                <i
                  class="far fa-clock timed-out-icon setup-timed-out-icon"
                  aria-hidden="true"
                ></i>
                <span> (Timed Out) </span>
              </span>
              <span v-else>
                {{ mutation_test_suite_result.setup_return_code }}

                <span v-if="mutation_test_suite_result.setup_return_code === 0">
                  <i
                    class="fas fa-check correct-icon"
                    role="img"
                    aria-label="Correct"
                  ></i>
                </span>
                <span
                  v-else-if="mutation_test_suite_result.setup_return_code !== 0"
                >
                  <i
                    class="fas fa-times incorrect-icon"
                    role="img"
                    aria-label="Incorrect"
                  ></i>
                </span>
              </span>
            </div>
          </div>
        </div>

        <div
          v-if="mutation_test_suite_result.fdbk_settings.show_setup_stdout"
          data-testid="setup_stdout_section"
          class="feedback-row"
        >
          <div class="feedback-label"> Output: </div>
          <div class="feedback">
            <template v-if="!d_setup_stdout_loaded">
              <div class="loading-output">
                <i
                  class="fa fa-spinner fa-pulse fa-fw"
                  role="img"
                  aria-label="Loading"
                ></i>
              </div>
            </template>
            <template v-else>
              <div v-if="!d_setup_stdout_content" class="short-output">
                No output
              </div>
              <div v-else class="lengthy-output">
                <view-file
                  :file_contents="d_setup_stdout_content"
                  view_file_max_height="50vh"
                ></view-file>
              </div>
            </template>
          </div>
        </div>

        <div
          v-if="mutation_test_suite_result.fdbk_settings.show_setup_stderr"
          data-testid="setup_stderr_section"
          class="feedback-row"
        >
          <div class="feedback-label"> Error output: </div>
          <div class="feedback">
            <template v-if="!d_setup_stderr_loaded">
              <div class="loading-output">
                <i
                  class="fa fa-spinner fa-pulse fa-fw"
                  role="img"
                  aria-label="Loading"
                ></i>
              </div>
            </template>
            <template v-else>
              <div v-if="!d_setup_stderr_content" class="short-output"
                >No output</div
              >
              <div v-else class="lengthy-output">
                <view-file
                  :file_contents="d_setup_stderr_content"
                  view_file_max_height="50vh"
                ></view-file>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>

    <div
      class="fieldset"
      role="region"
      :aria-label="`${mutation_test_suite_result.mutation_test_suite_name} Student tests`"
    >
      <div class="legend"> Student Tests </div>
      <div data-testid="student_tests_section">
        <div
          v-if="mutation_test_suite_result.student_tests.length === 0"
          class="feedback-row no-tests-submitted-message"
        >
          <div> No test cases were submitted. </div>
        </div>

        <div
          v-if="mutation_test_suite_result.discarded_tests.length"
          data-testid="discarded_tests_section"
          class="feedback-row"
        >
          <div class="feedback-explanation">
            This suite accepts up to
            <span class="num-tests-accepted">
              {{ mutation_test_suite_result.student_tests.length }}</span
            >
            tests, but you submitted
            <span class="total-tests-submitted">
              {{
                mutation_test_suite_result.student_tests.length +
                mutation_test_suite_result.discarded_tests.length
              }}</span>.
          </div>

          <div class="feedback-label test-names-feedback-label">
            Discarded test cases:
          </div>
          <div class="feedback test-names-feedback">
            <div class="list" data-testid="discarded_tests" role="list">
              <div
                v-for="(
                  discarded_test_name, index
                ) of mutation_test_suite_result.discarded_tests"
                :key="index"
                class="list-item"
                role="listitem"
              >
                <span class="list-icon"
                  ><i
                    class="far fa-trash-alt discarded-test-icon"
                    aria-hidden="true"
                  ></i
                ></span>
                <span class="test-name">{{ discarded_test_name }}</span>
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="
            mutation_test_suite_result.invalid_tests !== null &&
            mutation_test_suite_result.invalid_tests.length
          "
          data-testid="false_positive_tests_section"
          class="feedback-row"
        >
          <div class="feedback-explanation">
            False positives detected in
            {{ mutation_test_suite_result.invalid_tests.length }} of your tests.
            Those tests reported an error when run against a correct
            implementation.
          </div>
          <div class="feedback-label test-names-feedback-label"
            >Tests with false positives:</div
          >
          <div class="feedback test-names-feedback">
            <div class="list" data-testid="false_positives" role="list">
              <div
                v-for="(
                  false_positive_test, index
                ) of mutation_test_suite_result.invalid_tests"
                :key="index"
                class="list-item"
                role="listitem"
              >
                <span
                  v-if="test_timed_out(false_positive_test)"
                  class="list-icon"
                >
                  <i class="far fa-clock timed-out-icon" aria-hidden="true"></i>
                </span>
                <span v-else class="list-icon">
                  <i
                    class="fas fa-exclamation-triangle false-positive-test-icon"
                    aria-hidden="true"
                  ></i>
                </span>
                <span class="test-name"
                  >{{ false_positive_test }}
                  <span
                    v-if="test_timed_out(false_positive_test)"
                    class="test-timed-out"
                  >
                    (Timed out)
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="valid_tests.length"
          class="feedback-row"
          data-testid="valid_tests_section"
        >
          <div class="feedback-label test-names-feedback-label">
            Valid test cases:
          </div>
          <div class="feedback test-names-feedback">
            <div class="list" data-testid="valid_tests" role="list">
              <div
                v-for="(valid_test, index) of valid_tests"
                :key="index"
                class="list-item"
                role="listitem"
              >
                <span class="list-icon"
                  ><i
                    class="far fa-check-circle valid-test-icon"
                    aria-hidden="true"
                  ></i
                ></span>
                <span class="test-name">{{ valid_test }}</span>
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="
            (mutation_test_suite_result.fdbk_settings
              .show_get_test_names_stdout ||
              mutation_test_suite_result.fdbk_settings
                .show_get_test_names_stderr) &&
            mutation_test_suite_result.student_tests.length
          "
          class="feedback-row"
        >
          <div class="feedback-label show-output-button-label"
            >Test names output:</div
          >
          <div class="feedback">
            <button
              class="show-output-button"
              data-testid="show_test_names_output_button"
              :aria-controls="`test-names-output-section-${component_uid}`"
              :aria-expanded="d_show_student_test_names_output"
              @click="toggle_d_show_student_test_names_output"
            >
              {{ d_show_student_test_names_output ? "Hide" : "Show" }} Output
            </button>
          </div>
        </div>

        <div
          :id="`test-names-output-section-${component_uid}`"
          v-show="d_show_student_test_names_output"
        >
          <div class="feedback-row" data-testid="test_names_stdout_section">
            <div
              v-if="
                mutation_test_suite_result.fdbk_settings
                  .show_get_test_names_stdout &&
                d_show_student_test_names_output
              "
            >
              <div class="feedback-label test-names-feedback-label">
                Output:
              </div>
              <div class="feedback test-names-feedback">
                <template v-if="!d_student_test_names_stdout_loaded">
                  <div class="loading-output">
                    <i
                      class="fa fa-spinner fa-pulse fa-fw"
                      role="img"
                      aria-label="Loading"
                    ></i>
                  </div>
                </template>
                <template v-else>
                  <div
                    v-if="!d_student_test_names_stdout_content"
                    class="short-output"
                    >No output</div
                  >
                  <div v-else class="lengthy-output">
                    <view-file
                      :file_contents="d_student_test_names_stdout_content"
                      view_file_max_height="50vh"
                    ></view-file>
                  </div>
                </template>
              </div>
            </div>
          </div>

          <div
            v-if="
              mutation_test_suite_result.fdbk_settings
                .show_get_test_names_stderr && d_show_student_test_names_output
            "
            class="feedback-row"
            data-testid="test_names_stderr_section"
          >
            <div class="feedback-label test-names-feedback-label">
              Error output:
            </div>
            <div class="feedback test-names-feedback">
              <template v-if="!d_student_test_names_stderr_loaded">
                <div class="loading-output">
                  <i
                    class="fa fa-spinner fa-pulse fa-fw"
                    role="img"
                    aria-label="Loading"
                  ></i>
                </div>
              </template>
              <template v-else>
                <div
                  v-if="!d_student_test_names_stderr_content"
                  class="short-output"
                  >No output</div
                >
                <div v-else class="lengthy-output">
                  <view-file
                    :file_contents="d_student_test_names_stderr_content"
                    view_file_max_height="50vh"
                  ></view-file>
                </div>
              </template>
            </div>
          </div>
        </div>

        <div
          v-if="
            (mutation_test_suite_result.fdbk_settings
              .show_validity_check_stdout ||
              mutation_test_suite_result.fdbk_settings
                .show_validity_check_stderr) &&
            mutation_test_suite_result.student_tests.length
          "
          class="feedback-row"
        >
          <div class="feedback-label show-output-button-label"
            >Validity output:</div
          >
          <div class="feedback">
            <button
              class="show-output-button"
              data-testid="show_validity_check_output_button"
              @click="toggle_d_show_validity_check_output"
              :aria-controls="`test-validity-output-section-${component_uid}`"
              :aria-expanded="d_show_validity_check_output"
            >
              {{ d_show_validity_check_output ? "Hide" : "Show" }} Output
            </button>
          </div>
        </div>

        <div :id="`test-validity-output-section-${component_uid}`">
          <div
            v-if="
              mutation_test_suite_result.fdbk_settings
                .show_validity_check_stdout && d_show_validity_check_output
            "
            class="feedback-row"
            data-testid="validity_check_stdout_section"
          >
            <div class="feedback-label"> Output: </div>
            <div class="feedback">
              <template v-if="!d_validity_check_stdout_loaded">
                <div class="loading-output">
                  <i
                    class="fa fa-spinner fa-pulse fa-fw"
                    role="img"
                    aria-label="Loading"
                  ></i>
                </div>
              </template>
              <template v-else>
                <div
                  v-if="!d_validity_check_stdout_content"
                  class="short-output"
                  >No output</div
                >
                <div v-else class="lengthy-output">
                  <view-file
                    :file_contents="d_validity_check_stdout_content"
                    view_file_max_height="50vh"
                  ></view-file>
                </div>
              </template>
            </div>
          </div>

          <div
            v-if="
              mutation_test_suite_result.fdbk_settings
                .show_validity_check_stderr && d_show_validity_check_output
            "
            class="feedback-row"
            data-testid="validity_check_stderr_section"
          >
            <div class="feedback-label"> Error output: </div>
            <div class="feedback">
              <template v-if="!d_validity_check_stderr_loaded">
                <div class="loading-output">
                  <i
                    class="fa fa-spinner fa-pulse fa-fw"
                    role="img"
                    aria-label="Loading"
                  ></i>
                </div>
              </template>
              <template v-else>
                <div
                  v-if="!d_validity_check_stderr_content"
                  class="short-output"
                  >No output</div
                >
                <div v-else class="lengthy-output">
                  <view-file
                    :file_contents="d_validity_check_stderr_content"
                    view_file_max_height="50vh"
                  ></view-file>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="show_buggy_implementations_fieldset"
      class="fieldset"
      role="region"
      :aria-label="`${mutation_test_suite_result.mutation_test_suite_name} buggy implementations`"
    >
      <div class="legend"> Buggy Implementations </div>
      <div data-testid="buggy_implementations_section">
        <div
          v-if="mutation_test_suite_result.num_bugs_exposed !== null"
          data-testid="num_bugs_exposed_section"
          class="feedback-row"
        >
          <div class="feedback-label buggy-impl-feedback-label">
            # of exposed bugs:
          </div>
          <div class="feedback buggy-impl-feedback">
            <div class="short-output">{{
              mutation_test_suite_result.num_bugs_exposed
            }}</div>
          </div>
        </div>

        <div v-if="show_exposed_bug_names" class="feedback-row">
          <div class="feedback-label buggy-impl-feedback-label">
            Bugs exposed:
          </div>
          <div class="feedback buggy-impl-feedback">
            <div class="list" data-testid="bugs_exposed" role="list">
              <div
                v-for="(bug_name, index) of bug_names_to_show"
                :key="index"
                class="list-item"
                :class="{ 'unexposed-bug': !exposed_bug_set.has(bug_name) }"
                role="listitem"
              >
                <span class="list-icon"
                  ><i class="fas fa-bug bug-icon" aria-hidden="true"></i
                ></span>
                <span class="bug-name">{{ bug_name }}</span>
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="
            mutation_test_suite_result.fdbk_settings
              .show_grade_buggy_impls_stdout ||
            mutation_test_suite_result.fdbk_settings
              .show_grade_buggy_impls_stderr
          "
          class="feedback-row"
        >
          <div class="feedback-label show-output-button-label">Bug output:</div>
          <div class="feedback">
            <button
              class="show-output-button"
              data-testid="show_buggy_output_button"
              @click="toggle_d_show_buggy_implementations_output"
              :aria-controls="`buggy-impl-output-section-${component_uid}`"
              :aria-expanded="d_show_buggy_implementations_output"
            >
              {{ d_show_buggy_implementations_output ? "Hide" : "Show" }} Output
            </button>
          </div>
        </div>
        <div :id="`buggy-impl-output-section-${component_uid}`">
          <div
            v-if="
              mutation_test_suite_result.fdbk_settings
                .show_grade_buggy_impls_stdout &&
              d_show_buggy_implementations_output
            "
            data-testid="buggy_stdout_section"
            class="feedback-row"
          >
            <div class="feedback-label buggy-impl-feedback-label">
              Output:
            </div>
            <div class="feedback buggy-impl-feedback">
              <template v-if="!d_grade_buggy_stdout_loaded">
                <div class="loading-output">
                  <i
                    class="fa fa-spinner fa-pulse fa-fw"
                    role="img"
                    aria-label="Loading"
                  ></i>
                </div>
              </template>
              <template v-else>
                <div v-if="!d_grade_buggy_stdout_content" class="short-output"
                  >No output</div
                >
                <div v-else class="lengthy-output">
                  <view-file
                    :file_contents="d_grade_buggy_stdout_content"
                    view_file_max_height="50vh"
                  ></view-file>
                </div>
              </template>
            </div>
          </div>

          <div
            v-if="
              mutation_test_suite_result.fdbk_settings
                .show_grade_buggy_impls_stderr &&
              d_show_buggy_implementations_output
            "
            class="feedback-row"
            data-testid="buggy_stderr_section"
          >
            <div class="feedback-label buggy-impl-feedback-label">
              Error output:
            </div>
            <div class="feedback buggy-impl-feedback">
              <template v-if="!d_grade_buggy_stderr_loaded">
                <div class="loading-output">
                  <i
                    class="fa fa-spinner fa-pulse fa-fw"
                    role="img"
                    aria-label="Loading"
                  ></i>
                </div>
              </template>
              <template v-else>
                <div v-if="!d_grade_buggy_stderr_content" class="short-output"
                  >No output</div
                >
                <div v-else class="lengthy-output">
                  <view-file
                    :file_contents="d_grade_buggy_stderr_content"
                    view_file_max_height="50vh"
                  ></view-file>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {
  BugsExposedFeedbackLevel,
  FeedbackCategory,
  MutationTestSuiteResultFeedback,
  ResultOutput,
  Submission,
} from "ag-client-typescript";
import { CorrectnessLevel } from "@/components/project_view/submission_detail/correctness";
import CorrectnessIcon from "@/components/project_view/submission_detail/correctness_icon.vue";
import ViewFile from "@/components/view_file/view_file.vue";
import { handle_global_errors_async } from "@/error_handling";
import MutantHints from "./mutant_hints/mutant_hints.vue";
import { generate_uid } from "@/utils";
import { PropType, Ref, ref, computed, watch, defineComponent } from "vue";

export default defineComponent({
  name: "MutationSuiteResult",
  components: {
    CorrectnessIcon,
    MutantHints,
    ViewFile,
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
    const d_setup_stdout_content = ref(null) as Ref<Promise<string> | null>;

    const d_setup_stderr_content = ref(null) as Ref<Promise<string> | null>;

    const d_student_test_names_stdout_content = ref(
      null,
    ) as Ref<Promise<string> | null>;

    const d_student_test_names_stderr_content = ref(
      null,
    ) as Ref<Promise<string> | null>;

    const d_validity_check_stdout_content = ref(
      null,
    ) as Ref<Promise<string> | null>;

    const d_validity_check_stderr_content = ref(
      null,
    ) as Ref<Promise<string> | null>;

    const d_grade_buggy_stdout_content = ref(
      null,
    ) as Ref<Promise<string> | null>;

    const d_grade_buggy_stderr_content = ref(
      null,
    ) as Ref<Promise<string> | null>;

    const d_show_buggy_implementations_output = ref(false);

    const d_show_student_test_names_output = ref(false);

    const d_show_validity_check_output = ref(false);

    const d_load_grade_buggy_output = ref(false);

    const d_load_student_test_names_output = ref(false);

    const d_load_validity_check_output = ref(false);

    const d_setup_stdout_loaded = ref(false);

    const d_setup_stderr_loaded = ref(false);

    const d_student_test_names_stdout_loaded = ref(false);

    const d_student_test_names_stderr_loaded = ref(false);

    const d_validity_check_stdout_loaded = ref(false);

    const d_validity_check_stderr_loaded = ref(false);

    const d_grade_buggy_stdout_loaded = ref(false);

    const d_grade_buggy_stderr_loaded = ref(false);

    const d_output_size = ref(
      null,
    ) as Ref<ResultOutput.MutationTestSuiteResultOutputSize | null>;

    const show_setup_fieldset = computed((): boolean => {
      return (
        props.mutation_test_suite_result.fdbk_settings.show_setup_stdout ||
        props.mutation_test_suite_result.fdbk_settings.show_setup_stderr ||
        props.mutation_test_suite_result.setup_return_code !== null ||
        (props.mutation_test_suite_result.setup_timed_out !== null &&
          props.mutation_test_suite_result.setup_timed_out!)
      );
    });

    const show_buggy_implementations_fieldset = computed((): boolean => {
      return (
        props.mutation_test_suite_result.fdbk_settings
          .show_grade_buggy_impls_stdout ||
        props.mutation_test_suite_result.fdbk_settings
          .show_grade_buggy_impls_stderr ||
        props.mutation_test_suite_result.num_bugs_exposed !== null
      );
    });

    const show_exposed_bug_names = computed(() => {
      return (
        (props.mutation_test_suite_result.bugs_exposed !== null &&
          props.mutation_test_suite_result.bugs_exposed.length !== 0) ||
        props.mutation_test_suite_result.all_bug_names !== null
      );
    });

    const bug_names_to_show = computed(() => {
      return (
        props.mutation_test_suite_result.all_bug_names ??
        props.mutation_test_suite_result.bugs_exposed
      );
    });

    const exposed_bug_set = computed(() => {
      return new Set(props.mutation_test_suite_result.bugs_exposed);
    });

    const valid_tests = computed((): string[] => {
      if (props.mutation_test_suite_result.invalid_tests === null) {
        return props.mutation_test_suite_result.student_tests;
      }
      const invalid_tests = new Set(
        props.mutation_test_suite_result.invalid_tests,
      );
      const valid_tests = props.mutation_test_suite_result.student_tests.filter(
        (student_test) => !invalid_tests.has(student_test),
      );
      return valid_tests;
    });

    const component_uid = computed(() => {
      return generate_uid();
    });

    const on_mutation_test_suite_results_change = (
      new_value: MutationTestSuiteResultFeedback,
      old_value: MutationTestSuiteResultFeedback,
    ) => {
      return get_output();
    };

    const created = async () => {
      await get_output();
    };

    const toggle_d_show_buggy_implementations_output = () => {
      d_show_buggy_implementations_output.value =
        !d_show_buggy_implementations_output.value;
      if (
        d_show_buggy_implementations_output.value &&
        !d_load_grade_buggy_output.value
      ) {
        d_load_grade_buggy_output.value = true;
        d_grade_buggy_stdout_loaded.value = false;
        d_grade_buggy_stderr_loaded.value = false;
        load_grade_buggy_stdout_content();
        load_grade_buggy_stderr_content();
      }
    };

    const toggle_d_show_student_test_names_output = () => {
      d_show_student_test_names_output.value =
        !d_show_student_test_names_output.value;
      if (
        d_show_student_test_names_output.value &&
        !d_load_student_test_names_output.value
      ) {
        d_load_student_test_names_output.value = true;
        d_student_test_names_stdout_loaded.value = false;
        d_student_test_names_stderr_loaded.value = false;
        load_student_test_names_stdout_content();
        load_student_test_names_stderr_content();
      }
    };

    const toggle_d_show_validity_check_output = () => {
      d_show_validity_check_output.value = !d_show_validity_check_output.value;
      if (
        d_show_validity_check_output.value &&
        !d_load_validity_check_output.value
      ) {
        d_load_validity_check_output.value = true;
        d_validity_check_stdout_loaded.value = false;
        d_validity_check_stderr_loaded.value = false;
        load_validity_check_stdout_content();
        load_validity_check_stderr_content();
      }
    };

    const get_output = handle_global_errors_async(async () => {
      d_output_size.value =
        await ResultOutput.get_mutation_test_suite_result_output_size(
          props.submission!.pk,
          props.mutation_test_suite_result.pk,
          props.fdbk_category,
        );
      d_setup_stdout_loaded.value = false;
      d_setup_stderr_loaded.value = false;
      d_grade_buggy_stdout_loaded.value = false;
      d_grade_buggy_stderr_loaded.value = false;
      d_student_test_names_stdout_loaded.value = false;
      d_student_test_names_stderr_loaded.value = false;
      d_validity_check_stdout_loaded.value = false;
      d_validity_check_stderr_loaded.value = false;
      load_setup_stdout_content();
      load_setup_stderr_content();
      if (d_load_student_test_names_output.value) {
        load_student_test_names_stdout_content();
        load_student_test_names_stderr_content();
      }
      if (d_load_validity_check_output.value) {
        load_validity_check_stdout_content();
        load_validity_check_stderr_content();
      }
      if (d_load_grade_buggy_output.value) {
        load_grade_buggy_stdout_content();
        load_grade_buggy_stderr_content();
      }
    });

    const load_setup_stdout_content = () => {
      if (
        d_output_size.value!.setup_stdout_size === null ||
        d_output_size.value!.setup_stdout_size === 0
      ) {
        d_setup_stdout_content.value = null;
      } else {
        d_setup_stdout_content.value =
          ResultOutput.get_mutation_test_suite_result_setup_stdout(
            props.submission.pk,
            props.mutation_test_suite_result.pk,
            props.fdbk_category,
          );
      }
      d_setup_stdout_loaded.value = true;
    };

    const load_setup_stderr_content = () => {
      if (
        d_output_size.value!.setup_stderr_size === null ||
        d_output_size.value!.setup_stderr_size === 0
      ) {
        d_setup_stderr_content.value = null;
      } else {
        d_setup_stderr_content.value =
          ResultOutput.get_mutation_test_suite_result_setup_stderr(
            props.submission.pk,
            props.mutation_test_suite_result.pk,
            props.fdbk_category,
          );
      }
      d_setup_stderr_loaded.value = true;
    };

    const load_student_test_names_stdout_content = () => {
      if (
        d_output_size.value!.get_student_test_names_stdout_size === null ||
        d_output_size.value!.get_student_test_names_stdout_size === 0
      ) {
        d_student_test_names_stdout_content.value = null;
      } else {
        d_student_test_names_stdout_content.value =
          ResultOutput.get_mutation_test_suite_result_get_student_test_names_stdout(
            props.submission.pk,
            props.mutation_test_suite_result.pk,
            props.fdbk_category,
          );
      }
      d_student_test_names_stdout_loaded.value = true;
    };

    const load_student_test_names_stderr_content = () => {
      if (
        d_output_size.value!.get_student_test_names_stderr_size === null ||
        d_output_size.value!.get_student_test_names_stderr_size === 0
      ) {
        d_student_test_names_stderr_content.value = null;
      } else {
        d_student_test_names_stderr_content.value =
          ResultOutput.get_mutation_test_suite_result_get_student_test_names_stderr(
            props.submission.pk,
            props.mutation_test_suite_result.pk,
            props.fdbk_category,
          );
      }
      d_student_test_names_stderr_loaded.value = true;
    };

    const load_validity_check_stdout_content = () => {
      if (
        d_output_size.value!.validity_check_stdout_size === null ||
        d_output_size.value!.validity_check_stdout_size === 0
      ) {
        d_validity_check_stdout_content.value = null;
      } else {
        d_validity_check_stdout_content.value =
          ResultOutput.get_mutation_test_suite_result_validity_check_stdout(
            props.submission.pk,
            props.mutation_test_suite_result.pk,
            props.fdbk_category,
          );
      }
      d_validity_check_stdout_loaded.value = true;
    };

    const load_validity_check_stderr_content = () => {
      if (
        d_output_size.value!.validity_check_stderr_size === null ||
        d_output_size.value!.validity_check_stderr_size === 0
      ) {
        d_validity_check_stderr_content.value = null;
      } else {
        d_validity_check_stderr_content.value =
          ResultOutput.get_mutation_test_suite_result_validity_check_stderr(
            props.submission.pk,
            props.mutation_test_suite_result.pk,
            props.fdbk_category,
          );
      }
      d_validity_check_stderr_loaded.value = true;
    };

    const load_grade_buggy_stdout_content = () => {
      if (
        d_output_size.value!.grade_buggy_impls_stdout_size === null ||
        d_output_size.value!.grade_buggy_impls_stdout_size === 0
      ) {
        d_grade_buggy_stdout_content.value = null;
      } else {
        d_grade_buggy_stdout_content.value =
          ResultOutput.get_mutation_test_suite_result_grade_buggy_impls_stdout(
            props.submission.pk,
            props.mutation_test_suite_result.pk,
            props.fdbk_category,
          );
      }
      d_grade_buggy_stdout_loaded.value = true;
    };

    const load_grade_buggy_stderr_content = () => {
      if (
        d_output_size.value!.grade_buggy_impls_stderr_size === null ||
        d_output_size.value!.grade_buggy_impls_stderr_size === 0
      ) {
        d_grade_buggy_stderr_content.value = null;
      } else {
        d_grade_buggy_stderr_content.value =
          ResultOutput.get_mutation_test_suite_result_grade_buggy_impls_stderr(
            props.submission.pk,
            props.mutation_test_suite_result.pk,
            props.fdbk_category,
          );
      }
      d_grade_buggy_stderr_loaded.value = true;
    };

    const test_timed_out = (test: string): boolean => {
      if (props.mutation_test_suite_result.timed_out_tests === null) {
        return false;
      }
      return (
        props.mutation_test_suite_result.timed_out_tests!.findIndex(
          (item) => item === test,
        ) !== -1
      );
    };

    void created();

    watch(
      () => props.mutation_test_suite_result,
      on_mutation_test_suite_results_change,
    );

    return {
      CorrectnessLevel,
      BugsExposedFeedbackLevel,
      d_setup_stdout_content,
      d_setup_stderr_content,
      d_student_test_names_stdout_content,
      d_student_test_names_stderr_content,
      d_validity_check_stdout_content,
      d_validity_check_stderr_content,
      d_grade_buggy_stdout_content,
      d_grade_buggy_stderr_content,
      d_show_buggy_implementations_output,
      d_show_student_test_names_output,
      d_show_validity_check_output,
      d_load_grade_buggy_output,
      d_load_student_test_names_output,
      d_load_validity_check_output,
      d_setup_stdout_loaded,
      d_setup_stderr_loaded,
      d_student_test_names_stdout_loaded,
      d_student_test_names_stderr_loaded,
      d_validity_check_stdout_loaded,
      d_validity_check_stderr_loaded,
      d_grade_buggy_stdout_loaded,
      d_grade_buggy_stderr_loaded,
      d_output_size,
      show_setup_fieldset,
      show_buggy_implementations_fieldset,
      show_exposed_bug_names,
      bug_names_to_show,
      exposed_bug_set,
      valid_tests,
      component_uid,
      on_mutation_test_suite_results_change,
      toggle_d_show_buggy_implementations_output,
      toggle_d_show_student_test_names_output,
      toggle_d_show_validity_check_output,
      get_output,
      load_setup_stdout_content,
      load_setup_stderr_content,
      load_student_test_names_stdout_content,
      load_student_test_names_stderr_content,
      load_validity_check_stdout_content,
      load_validity_check_stderr_content,
      load_grade_buggy_stdout_content,
      load_grade_buggy_stderr_content,
      test_timed_out,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/button_styles.scss" as *;
@use "@/styles/components/submission_detail.scss" as *;

$discarded-test-color: #b53389;
$false-positive-test-color: color.adjust($warning-red, $lightness: 10%);
$valid-test-color: $ocean-blue;
$bug-color: $navy-blue;

.setup-timed-out-icon {
  padding-right: 3px;
}

.list {
  padding: 0.25rem;

  .list-item {
    padding: 0 0 0.25rem 0;
    word-break: break-word;

    .list-icon {
      padding-right: 0.625rem;
    }
  }
}

.no-tests-submitted-message {
  padding: 0.25rem 0.125rem;
}

.discarded-test-icon {
  color: $discarded-test-color;
}

.num-tests-accepted,
.total-tests-submitted {
  text-decoration: underline;
  color: $discarded-test-color;
}

.false-positive-test-icon {
  color: $false-positive-test-color;
  font-size: 15px;
}

.timed-out-icon {
  color: $false-positive-test-color;
}

.test-timed-out {
  color: $false-positive-test-color;
  padding-left: 2px;
}

.valid-test-icon {
  color: $valid-test-color;
}

.unexposed-bug {
  .list-icon {
    visibility: hidden;
  }

  .bug-name {
    color: $stormy-gray-light;
  }
}

.bug-icon {
  color: $bug-color;
  font-size: 14px;
}

.feedback-explanation {
  font-weight: bold;
  padding: 5px 2px;
}

.show-output-button-label {
  font-weight: bold;
}

.show-output-button {
  @extend .white-button;
  box-shadow: none;
  margin: 0 10px;
}

.correct-icon,
.incorrect-icon {
  padding-left: 3px;
}

@media only screen and (min-width: 700px) {
  $width-of-mutation-feedback-label: 200px;

  .feedback-label {
    width: $width-of-mutation-feedback-label;
  }

  .feedback {
    width: calc(100% - #{$width-of-mutation-feedback-label});
  }

  .show-output-button {
    margin: 0;
  }
}
</style>
