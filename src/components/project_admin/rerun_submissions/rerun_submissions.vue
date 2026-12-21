<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
  </div>
  <div v-else id="rerun-submissions-component">
    <h2 id="grades-can-change-header" class="step-header"
      >0. Download Grades So Far</h2
    >
    <div id="grades-can-change-msg">
      <div class="msg-spacing">
        <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
        When rerunning test cases,
        <span class="emphasize">some students' scores might change</span>
      </div>

      <div class="msg-spacing">
        Please download a spreadsheet of grades for
        <span class="emphasize">all submissions</span>
        from the <span class="emphasize">Grades & Files</span> tab before
        proceeding.
      </div>
    </div>

    <h2 class="step-header">1. Choose submissions</h2>
    <div class="checkbox-input-container">
      <label>
        <input
          id="rerun-all-submissions"
          type="checkbox"
          class="checkbox"
          v-model="d_rerun_all_submissions"
        />
        Rerun All Submissions
      </label>
    </div>
    <div v-show="!d_rerun_all_submissions" class="choose-submissions-wrapper">
      <div class="form-field-wrapper group-lookup-wrapper">
        <div class="label">
          Choose a {{ project.max_group_size > 1 ? "group" : "student" }}
        </div>
        <group-lookup
          :groups="d_groups"
          :aria_label="`Search for ${project.max_group_size > 1 ? 'group' : 'student'} by username`"
          @update_group_selected="d_selected_groups.insert($event)"
        >
        </group-lookup>
      </div>

      <submission-selector
        class="submission-selector-spacing"
        v-for="group of d_selected_groups.data"
        :key="group.pk"
        :group="group"
        @submissions_selected="select_submissions"
        @submissions_unselected="unselect_submissions"
        @remove_group="unselect_group"
      >
      </submission-selector>
    </div>

    <h2 class="step-header">2. Choose test cases</h2>
    <div class="checkbox-input-container">
      <label>
        <input
          id="rerun-all-ag-test-cases"
          type="checkbox"
          class="checkbox"
          v-model="d_rerun_all_ag_test_cases"
        />
        Rerun All Tests
      </label>
    </div>

    <div
      v-show="!d_rerun_all_ag_test_cases"
      class="choose-ag-test-suites-wrapper"
    >
      <div class="label">
        Choose tests to rerun
        <tooltip placement="top" width="large">
          To rerun all tests in one suite, check the box next to the suite name,
          but leave all its tests unchecked.
        </tooltip>
      </div>

      <rerun-select-suite
        v-for="ag_test_suite of d_ag_test_suites"
        :key="ag_test_suite.pk"
        :ag_test_suite="ag_test_suite"
        :suite_is_selected="
          d_selected_test_cases_by_suite_pk.has(ag_test_suite.pk)
        "
        :selected_test_case_pks="
          d_selected_test_cases_by_suite_pk.get(
            ag_test_suite.pk,
            new Set<number>(),
          )
        "
        is_open_text="Hide tests"
        is_closed_text="Show tests"
        @ag_test_suite_selected="toggle_ag_test_suite_selected"
        @ag_test_case_selected="toggle_ag_test_case_selected"
      >
      </rerun-select-suite>
    </div>

    <template
      v-if="d_mutation_test_suites.length !== 0"
      ref="choose_mutation_test_suites"
    >
      <h2 class="step-header">3. Choose mutation testing suites</h2>
      <div class="checkbox-input-container">
        <label>
          <input
            id="rerun-all-mutation-test-suites"
            type="checkbox"
            class="checkbox"
            v-model="d_rerun_all_mutation_test_suites"
          />
          Rerun All Suites
        </label>
      </div>

      <div v-show="!d_rerun_all_mutation_test_suites">
        <div class="label"> Choose suites to rerun </div>
        <div
          class="checkbox-input-container"
          v-for="(mutation_test_suite, index) of d_mutation_test_suites"
          :key="index"
        >
          <label>
            <input
              type="checkbox"
              class="checkbox"
              data-testid="mutation_test_suite_checkbox"
              @change="toggle_mutation_test_suite_selected(mutation_test_suite)"
            />
            {{ mutation_test_suite.name }}
          </label>
        </div>
      </div>
    </template>

    <h2 class="step-header">4. Review and start rerun</h2>
    <div class="summary-line">
      <span class="emphasize">{{ num_submissions_to_rerun }}</span>
      submission(s)
    </div>
    <div class="summary-line">
      <span class="emphasize">{{ num_tests_to_rerun }}</span> test case(s) from
      <span class="emphasize">{{ num_ag_test_suites_to_rerun }}</span> suite(s)
    </div>
    <div
      class="summary-line"
      v-if="d_mutation_test_suites.length !== 0"
      ref="mutation_test_suite_summary"
    >
      <span class="emphasize">{{ num_mutation_test_suites_to_rerun }}</span>
      mutation test suite(s)
    </div>
    <APIErrors ref="api_errors"></APIErrors>
    <div class="button-footer">
      <button
        type="button"
        class="green-button"
        ref="start_rerun_button"
        @click="start_rerun"
        :disabled="d_starting_rerun"
        >Rerun</button
      >
    </div>

    <div id="rerun-table">
      <table class="rerun-table">
        <thead>
          <tr>
            <th scope="col">Started At</th>
            <th scope="col">Progress</th>
          </tr>
        </thead>
        <tbody>
          <rerun-task-detail
            v-for="task of d_rerun_tasks"
            :task="task"
            :key="task.pk"
            @request-cancel="on_request_cancel"
          >
          </rerun-task-detail>
        </tbody>
      </table>
    </div>

    <modal
      v-if="d_show_cancel_modal"
      size="large"
      ref="cancel_task_modal"
      @close="d_show_cancel_modal = false"
      :click_outside_to_close="!d_cancelling"
      :include_closing_x="!d_cancelling"
      aria_labelledby="stop-rerun-modal-title"
      initial_focus="#stop-rerun-modal-title"
    >
      <h2 id="stop-rerun-modal-title" class="modal-header" tabindex="-1"
        >Confirm Stop Rerun</h2
      >
      <div class="modal-button-footer">
        <button
          type="button"
          data-testid="stop_task_button"
          class="orange-button"
          :disabled="d_cancelling"
          @click="cancel_task"
        >
          Stop Task
        </button>
        <button
          type="button"
          class="white-button"
          :disabled="d_cancelling"
          @click="d_show_cancel_modal = false"
        >
          Go Back
        </button>
      </div>
      <APIErrors ref="cancel_api_errors"></APIErrors>
    </modal>
  </div>
</template>

<script lang="ts">
import * as ag_cli from "ag-client-typescript";
import { ArraySet, member_names_less, pk_less } from "@/array_set";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import GroupLookup from "@/components/group_lookup.vue";
import Modal from "@/components/modal.vue";
import Tooltip from "@/components/tooltip.vue";
import {
  handle_api_errors_async,
  handle_global_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { Poller } from "@/poller";
import { SafeMap } from "@/safe_map";
import { deep_copy, toggle } from "@/utils";
import {
  find_parent_suite,
  sort_by_ordering,
  update_changed_ag_test_case,
} from "../suite_observer_utils";
import RerunSelectSuite from "./rerun_select_suite.vue";
import RerunTaskDetail from "./rerun_task_detail.vue";
import SubmissionSelector from "./submission_selector.vue";
import {
  PropType,
  Ref,
  ref,
  computed,
  onBeforeUnmount,
  defineComponent,
} from "vue";

interface GroupWithSubmissions {
  group: ag_cli.Group;
  submissions: ag_cli.Submission[];
}

export default defineComponent({
  name: "RerunSubmissions",
  components: {
    APIErrors,
    GroupLookup,
    Modal,
    RerunSelectSuite,
    RerunTaskDetail,
    SubmissionSelector,
    Tooltip,
  },
  props: {
    project: {
      type: ag_cli.Project as PropType<ag_cli.Project>,
      required: true,
    },
  },
  setup(props) {
    const cancel_api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_rerun_tasks = ref([]) as Ref<ag_cli.RerunSubmissionTask[]>;

    const d_rerun_all_submissions = ref(false);

    const task_poller = ref(null) as Ref<Poller | null>;

    const d_groups = ref([]) as Ref<ag_cli.Group[]>;

    const d_selected_groups = ref(
      new ArraySet<ag_cli.Group>([], {
        less_func: member_names_less,
      }),
    );

    const d_selected_submissions = ref(
      new ArraySet<ag_cli.Submission>([], {
        less_func: pk_less,
      }),
    );

    const d_rerun_all_ag_test_cases = ref(true);

    const d_ag_test_suites = ref([]) as Ref<ag_cli.AGTestSuite[]>;

    const d_selected_test_cases_by_suite_pk = ref(
      new SafeMap<number, Set<number>>(),
    );

    const d_rerun_all_mutation_test_suites = ref(true);

    const d_mutation_test_suites = ref([]) as Ref<ag_cli.MutationTestSuite[]>;

    const d_selected_mutation_test_suite_pks = ref(new Set<number>());

    const d_starting_rerun = ref(false);

    const d_loading = ref(true);

    const d_show_cancel_modal = ref(false);

    const d_cancelling = ref(false);

    const d_task_to_cancel = ref(
      null,
    ) as Ref<ag_cli.RerunSubmissionTask | null>;

    const selected_submission_pks = computed(() => {
      return d_selected_submissions.value.data.map(
        (submission) => submission.pk,
      );
    });

    const num_submissions_to_rerun = computed(() => {
      if (d_rerun_all_submissions.value) {
        return "ALL";
      }
      return selected_submission_pks.value.length;
    });

    const num_tests_to_rerun = computed(() => {
      if (d_rerun_all_ag_test_cases.value) {
        return d_ag_test_suites.value.reduce(
          (accum, suite) => accum + suite.ag_test_cases.length,
          0,
        );
      }
      let count = 0;
      for (const [
        suite_pk,
        test_case_pks,
      ] of d_selected_test_cases_by_suite_pk.value) {
        if (test_case_pks.size !== 0) {
          count += test_case_pks.size;
        } else {
          count += d_ag_test_suites.value.find((item) => item.pk === suite_pk)!
            .ag_test_cases.length;
        }
      }
      return count;
    });

    const num_ag_test_suites_to_rerun = computed(() => {
      if (d_rerun_all_ag_test_cases.value) {
        return d_ag_test_suites.value.length;
      }
      return d_selected_test_cases_by_suite_pk.value.size;
    });

    const num_mutation_test_suites_to_rerun = computed(() => {
      if (d_rerun_all_mutation_test_suites.value) {
        return d_mutation_test_suites.value.length;
      }
      return d_selected_mutation_test_suite_pks.value.size;
    });

    const created = handle_global_errors_async(async () => {
      await load_rerun_tasks();
      d_groups.value = await ag_cli.Group.get_all_from_project(
        props.project.pk,
      );
      d_ag_test_suites.value = await ag_cli.AGTestSuite.get_all_from_project(
        props.project.pk,
      );
      d_mutation_test_suites.value =
        await ag_cli.MutationTestSuite.get_all_from_project(props.project.pk);
      ag_cli.Group.subscribe(observer);
      ag_cli.AGTestSuite.subscribe(observer);
      ag_cli.AGTestCase.subscribe(observer);
      ag_cli.MutationTestSuite.subscribe(observer);
      task_poller.value = new Poller(() => load_rerun_tasks(), 30);
      // tslint:disable-next-line no-floating-promises
      void task_poller.value.start_after_delay();
      d_loading.value = false;
    });

    onBeforeUnmount(() => {
      ag_cli.Group.unsubscribe(observer);
      ag_cli.AGTestSuite.unsubscribe(observer);
      ag_cli.AGTestCase.unsubscribe(observer);
      ag_cli.MutationTestSuite.unsubscribe(observer);
      if (task_poller.value !== null) {
        task_poller.value.stop();
      }
    });

    const load_rerun_tasks = async () => {
      d_rerun_tasks.value =
        await ag_cli.RerunSubmissionTask.get_all_from_project(props.project.pk);
    };

    const on_request_cancel = (task: ag_cli.RerunSubmissionTask) => {
      d_task_to_cancel.value = task;
      d_show_cancel_modal.value = true;
    };

    const cancel_task = handle_api_errors_async(
      make_error_handler_func(cancel_api_errors),
    )(() => {
      return toggle(d_cancelling, "value", async () => {
        await d_task_to_cancel.value!.cancel();
        d_show_cancel_modal.value = false;
      });
    });

    const start_rerun = handle_api_errors_async(
      make_error_handler_func(api_errors),
    )(() => {
      return toggle(d_starting_rerun, "value", async () => {
        const rerun = await ag_cli.RerunSubmissionTask.create(
          props.project.pk,
          {
            rerun_all_submissions: d_rerun_all_submissions.value,
            submission_pks: selected_submission_pks.value,
            rerun_all_ag_test_suites: d_rerun_all_ag_test_cases.value,
            ag_test_suite_data: get_ag_test_suite_data_for_request(),
            rerun_all_mutation_test_suites:
              d_rerun_all_mutation_test_suites.value,
            mutation_suite_pks: [
              ...d_selected_mutation_test_suite_pks.value.values(),
            ],
          },
        );
        d_rerun_tasks.value.unshift(rerun);
      });
    });

    const get_ag_test_suite_data_for_request = () => {
      const result: {
        [key: number]: number[];
      } = {};
      for (const [
        suite_pk,
        test_case_pks,
      ] of d_selected_test_cases_by_suite_pk.value) {
        result[suite_pk] = [...test_case_pks.values()];
      }
      return result;
    };

    const select_submissions = (submissions: ag_cli.Submission[]) => {
      for (const submission of submissions) {
        d_selected_submissions.value.insert(submission);
      }
    };

    const unselect_submissions = (submissions: ag_cli.Submission[]) => {
      for (const submission of submissions) {
        d_selected_submissions.value.remove(submission);
      }
    };

    const unselect_group = (group: ag_cli.Group) => {
      d_selected_groups.value.remove(group);
      d_selected_submissions.value = new ArraySet(
        d_selected_submissions.value.data.filter(
          (submission) => submission.group !== group.pk,
        ),
        {
          less_func: pk_less,
        },
      );
    };

    const toggle_ag_test_suite_selected = (
      ag_test_suite: ag_cli.AGTestSuite,
    ) => {
      const copy = new SafeMap(d_selected_test_cases_by_suite_pk.value);
      if (copy.has(ag_test_suite.pk)) {
        copy.delete(ag_test_suite.pk);
      } else {
        copy.set(ag_test_suite.pk, new Set());
      }
      d_selected_test_cases_by_suite_pk.value = copy;
    };

    const toggle_ag_test_case_selected = (ag_test_case: ag_cli.AGTestCase) => {
      const copy = new SafeMap(d_selected_test_cases_by_suite_pk.value);
      const ag_test_case_pks = copy.get(
        ag_test_case.ag_test_suite,
        new Set(),
        true,
      );
      if (ag_test_case_pks.has(ag_test_case.pk)) {
        ag_test_case_pks.delete(ag_test_case.pk);
      } else {
        ag_test_case_pks.add(ag_test_case.pk);
      }
      d_selected_test_cases_by_suite_pk.value = copy;
    };

    const toggle_mutation_test_suite_selected = (
      mutation_test_suite: ag_cli.MutationTestSuite,
    ) => {
      const copy = new Set(d_selected_mutation_test_suite_pks.value);
      if (copy.has(mutation_test_suite.pk)) {
        copy.delete(mutation_test_suite.pk);
      } else {
        copy.add(mutation_test_suite.pk);
      }
      d_selected_mutation_test_suite_pks.value = copy;
    };

    const sort_groups = () => {
      d_groups.value.sort((first, second) =>
        first.member_names[0].localeCompare(second.member_names[0]),
      );
    };

    const observer = {
      update_group_created: (group: ag_cli.Group): void => {
        if (group.project === props.project.pk) {
          d_groups.value.push(deep_copy(group, ag_cli.Group));
          sort_groups();
        }
      },
      update_group_changed: (group: ag_cli.Group): void => {
        if (group.project === props.project.pk) {
          const index = d_groups.value.findIndex((g) => g.pk === group.pk);
          d_groups.value[index] = deep_copy(group, ag_cli.Group);
          sort_groups();
        }
      },
      update_group_merged: (
        new_group: ag_cli.Group,
        group1_pk: number,
        group2_pk: number,
      ): void => {
        if (new_group.project !== props.project.pk) {
          // istanbul ignore next
          return;
        }
        d_groups.value.splice(
          d_groups.value.findIndex((group) => group.pk === group1_pk),
          1,
        );
        d_groups.value.splice(
          d_groups.value.findIndex((group) => group.pk === group2_pk),
          1,
        );
        d_groups.value.push(deep_copy(new_group, ag_cli.Group));
        sort_groups();
      },
      update_ag_test_suite_created: (
        ag_test_suite: ag_cli.AGTestSuite,
      ): void => {
        if (ag_test_suite.project === props.project.pk) {
          d_ag_test_suites.value.push(
            deep_copy(ag_test_suite, ag_cli.AGTestSuite),
          );
        }
      },
      update_ag_test_suite_changed: (
        ag_test_suite: ag_cli.AGTestSuite,
      ): void => {
        if (ag_test_suite.project === props.project.pk) {
          const index = d_ag_test_suites.value.findIndex(
            (suite) => suite.pk === ag_test_suite.pk,
          );
          d_ag_test_suites.value[index] = deep_copy(
            ag_test_suite,
            ag_cli.AGTestSuite,
          );
        }
      },
      update_ag_test_suite_deleted: (
        ag_test_suite: ag_cli.AGTestSuite,
      ): void => {
        if (ag_test_suite.project === props.project.pk) {
          const index = d_ag_test_suites.value.findIndex(
            (suite) => ag_test_suite.pk === suite.pk,
          );
          d_ag_test_suites.value.splice(index, 1);
          d_selected_test_cases_by_suite_pk.value.delete(ag_test_suite.pk);
        }
      },
      update_ag_test_suites_order_changed: (
        project_pk: number,
        ag_test_suite_order: number[],
      ): void => {
        if (props.project.pk === project_pk) {
          sort_by_ordering(d_ag_test_suites.value, ag_test_suite_order);
        }
      },
      update_ag_test_case_created: (ag_test_case: ag_cli.AGTestCase): void => {
        const parent_suite = find_parent_suite(
          ag_test_case,
          d_ag_test_suites.value,
        );
        if (parent_suite !== null) {
          parent_suite.ag_test_cases.push(
            deep_copy(ag_test_case, ag_cli.AGTestCase),
          );
        }
      },
      update_ag_test_case_changed: (ag_test_case: ag_cli.AGTestCase): void => {
        update_changed_ag_test_case(
          deep_copy(ag_test_case, ag_cli.AGTestCase),
          d_ag_test_suites.value,
        );
      },
      update_ag_test_case_deleted: (ag_test_case: ag_cli.AGTestCase): void => {
        const parent_suite_index = d_ag_test_suites.value.findIndex(
          (ag_suite) => ag_suite.pk === ag_test_case.ag_test_suite,
        );
        if (parent_suite_index === -1) {
          // Test case could belong to another project
          // istanbul ignore next
          return;
        }
        const parent_suite = d_ag_test_suites.value[parent_suite_index];
        const case_index = parent_suite!.ag_test_cases.findIndex(
          (test_case) => test_case.pk === ag_test_case.pk,
        );
        parent_suite!.ag_test_cases.splice(case_index, 1);
      },
      update_ag_test_cases_order_changed: (
        ag_test_suite_pk: number,
        ag_test_case_order: number[],
      ): void => {
        const ag_test_suite = d_ag_test_suites.value.find(
          (suite) => suite.pk === ag_test_suite_pk,
        );
        if (ag_test_suite !== undefined) {
          sort_by_ordering(ag_test_suite.ag_test_cases, ag_test_case_order);
        }
      },
      update_mutation_test_suite_created: (
        mutation_test_suite: ag_cli.MutationTestSuite,
      ): void => {
        if (mutation_test_suite.project === props.project.pk) {
          d_mutation_test_suites.value.push(mutation_test_suite);
        }
      },
      update_mutation_test_suite_changed: (
        mutation_test_suite: ag_cli.MutationTestSuite,
      ): void => {
        if (mutation_test_suite.project === props.project.pk) {
          const index = d_mutation_test_suites.value.findIndex(
            (suite) => suite.pk === mutation_test_suite.pk,
          );
          d_mutation_test_suites.value[index] = deep_copy(
            mutation_test_suite,
            ag_cli.MutationTestSuite,
          );
        }
      },
      update_mutation_test_suite_deleted: (
        mutation_test_suite: ag_cli.MutationTestSuite,
      ): void => {
        if (mutation_test_suite.project === props.project.pk) {
          const index = d_mutation_test_suites.value.findIndex(
            (suite) => mutation_test_suite.pk === suite.pk,
          );
          d_mutation_test_suites.value.splice(index, 1);
          d_selected_mutation_test_suite_pks.value.delete(
            mutation_test_suite.pk,
          );
        }
      },
      update_mutation_test_suites_order_changed: (
        project_pk: number,
        mutation_test_suite_order: number[],
      ): void => {
        if (project_pk === props.project.pk) {
          sort_by_ordering(
            d_mutation_test_suites.value,
            mutation_test_suite_order,
          );
        }
      },
    };

    void created();

    return {
      d_rerun_tasks,
      d_rerun_all_submissions,
      task_poller,
      d_groups,
      d_selected_groups,
      d_selected_submissions,
      d_rerun_all_ag_test_cases,
      d_ag_test_suites,
      d_selected_test_cases_by_suite_pk,
      d_rerun_all_mutation_test_suites,
      d_mutation_test_suites,
      d_selected_mutation_test_suite_pks,
      d_starting_rerun,
      d_loading,
      d_show_cancel_modal,
      d_cancelling,
      d_task_to_cancel,
      selected_submission_pks,
      num_submissions_to_rerun,
      num_tests_to_rerun,
      num_ag_test_suites_to_rerun,
      num_mutation_test_suites_to_rerun,
      load_rerun_tasks,
      on_request_cancel,
      cancel_task,
      start_rerun,
      get_ag_test_suite_data_for_request,
      select_submissions,
      unselect_submissions,
      unselect_group,
      toggle_ag_test_suite_selected,
      toggle_ag_test_case_selected,
      toggle_mutation_test_suite_selected,
      sort_groups,
      cancel_api_errors,
      api_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/loading.scss" as *;
@use "@/styles/modal.scss" as *;
@use "@/styles/section_header.scss" as *;

#rerun-submissions-component {
  padding: 0.625rem;
}

#grades-can-change-header {
  margin-top: 0;
  margin-bottom: 0.25rem;
}

#grades-can-change-msg {
  margin-left: 0.5rem;
  max-width: 550px;
}

.fa-exclamation-triangle {
  color: color.adjust($light-yellow, $lightness: -25%);
}

.msg-spacing {
  margin: 0.375rem 0;
}

.emphasize {
  color: color.adjust($ocean-blue, $lightness: -5%);
  font-weight: bold;
}

.step-header {
  @include section-header($line-color: $navy-blue);

  font-size: 1.25rem;
  font-weight: bold;

  margin: 1rem 0 0.75rem;
}

.group-lookup-wrapper,
.choose-submissions-wrapper {
  max-width: 500px;
}

.submission-selector-spacing {
  margin-top: 0.5rem;
}

.choose-ag-test-suites-wrapper {
  max-width: 500px;
}

.button-footer {
  margin-top: 1.5rem;
}

#rerun-table {
  margin-top: 1.5rem;
}

.rerun-table {
  text-align: left;
  table-layout: fixed;
  width: 100%;
  max-width: 550px;
}
</style>
