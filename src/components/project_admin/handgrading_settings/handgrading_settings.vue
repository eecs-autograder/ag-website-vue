<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
  </div>
  <div v-else id="handgrading-settings-component">
    <div v-if="d_handgrading_rubric === null" id="create-rubric">
      <div id="new-rubric-button-container" class="create-rubric-column">
        <h3 class="header">Start from scratch</h3>
        <button
          type="button"
          class="green-button"
          id="new-rubric-button"
          @click="create_new_rubric"
          :disabled="d_new_rubric_request_pending"
        >
          <i
            v-if="d_new_rubric_request_pending"
            class="fa fa-spinner fa-pulse"
            role="img"
            aria-label="Loading"
          ></i>
          <template v-else>New Handgrading Rubric</template>
        </button>
      </div>
      <div id="import-rubric-container" class="create-rubric-column">
        <h3 class="header">Import a rubric</h3>
        <div id="import-flow-container">
          <div
            id="select-import-from-course"
            class="select-container form-field-wrapper"
          >
            <div v-if="d_courses_is_admin_for === null" class="loading">
              <i
                class="fa fa-spinner fa-pulse"
                role="img"
                aria-label="Loading"
              ></i>
            </div>
            <template v-else>
              <div
                ><label class="label" for="import-from-course"
                  >Course</label
                ></div
              >
              <select-object
                :items="d_courses_is_admin_for"
                ref="course_to_import_from"
                v-model="d_course_to_import_from"
                @change="load_projects_to_import_from"
                input_id="import-from-course"
                id_field="pk"
              >
                <template v-slot:option-text="{ item }">
                  {{ item.name }} {{ item.semester }} {{ item.year }}
                </template>
              </select-object>
            </template>
          </div>
          <div
            id="select-import-from-project"
            class="select-container form-field-wrapper"
          >
            <div v-if="d_course_to_import_from !== null">
              <label class="label" for="import-from-project">Project</label>
            </div>
            <div v-if="d_loading_projects" class="loading">
              <i
                class="fa fa-spinner fa-pulse"
                role="img"
                aria-label="Loading"
              ></i>
            </div>
            <template v-else-if="d_selected_course_projects !== null">
              <select-object
                ref="project_to_import_from"
                :items="d_selected_course_projects"
                input_id="import-from-project"
                id_field="pk"
                v-model="d_project_to_import_from"
              >
                <option selected disabled :value="null"
                  >-- Select a Project --</option
                >
                <template v-slot:option-text="{ item }">
                  {{ item.name }}
                </template>
              </select-object>
            </template>
          </div>
          <div id="import-button-container" class="button-footer">
            <button
              type="button"
              class="green-button"
              :disabled="d_project_to_import_from === null"
              @click="import_rubric"
            >
              <i
                v-if="d_import_request_pending"
                class="fa fa-spinner fa-pulse"
                role="img"
                aria-label="Loading"
              ></i>
              <template v-else>Import</template>
            </button>
          </div>
        </div>
      </div>
    </div>
    <template v-else>
      <div id="rubric-columns-container">
        <div id="settings-column" class="edit-rubric-column">
          <div class="column-header">
            <div class="header-text">Settings</div>
          </div>
          <validated-form
            ref="handgrading_settings_form"
            autocomplete="off"
            spellcheck="false"
            @submit="save_rubric_settings"
            @form_validity_changed="d_settings_form_is_valid = $event"
          >
            <div class="checkbox-input-container">
              <label class="checkbox-label">
                <input
                  id="publish-grades"
                  class="checkbox"
                  type="checkbox"
                  v-model="
                    d_handgrading_rubric.show_grades_and_rubric_to_students
                  "
                />
                Publish grades and rubric
              </label>
            </div>

            <div class="checkbox-input-container">
              <label class="checkbox-label">
                <input
                  id="show-only-applied-rubrics"
                  class="checkbox"
                  type="checkbox"
                  v-model="
                    d_handgrading_rubric.show_only_applied_rubric_to_students
                  "
                />
                Show only applied rubric items
                <tooltip placement="top" width="large">
                  Student will only see the rubric items that were applied to
                  their submission.
                  <br /><br />
                  All other rubric items will be hidden, including those with
                  positive points.
                </tooltip>
              </label>
            </div>

            <div class="form-field-wrapper extra-space">
              <label for="handgrading-points-style" class="label"
                >Points style</label
              >
              <br />
              <select
                v-model="d_handgrading_rubric.points_style"
                id="handgrading-points-style"
                class="select"
              >
                <option :value="PointsStyle.start_at_zero_and_add">
                  Start at 0 and add
                </option>
                <option :value="PointsStyle.start_at_max_and_subtract">
                  Start at max and subtract
                </option>
              </select>
            </div>

            <div
              id="max-points-container"
              class="form-field-wrapper extra-space"
            >
              <label class="label" for="handgrading-max-points">
                {{
                  d_handgrading_rubric.points_style ===
                  PointsStyle.start_at_max_and_subtract
                    ? "Max points"
                    : "Override max points"
                }}
              </label>

              <validated-input
                input_id="handgrading-max-points"
                ref="max_points"
                v-model="d_handgrading_rubric.max_points"
                input_style="width: 150px;"
                :validators="max_points_validators"
                :aria_required="
                  d_handgrading_rubric.points_style ===
                  PointsStyle.start_at_max_and_subtract
                "
                :to_string_fn="(num) => (num === null ? '' : num.toString())"
                :from_string_fn="
                  (val) => (val.trim() === '' ? null : Number(val))
                "
              >
              </validated-input>
            </div>

            <div class="checkbox-input-container">
              <label class="checkbox-label">
                <input
                  id="handgraders-can-leave-comments"
                  class="checkbox"
                  type="checkbox"
                  v-model="d_handgrading_rubric.handgraders_can_leave_comments"
                />
                Handgraders can leave comments
                <tooltip placement="top" width="large">
                  Allow handgraders to leave custom comments. Handgraders can
                  always apply pre-configured annotations. <br />
                  <br />
                  Staff can always leave custom comments.
                </tooltip>
              </label>
            </div>

            <div class="checkbox-input-container">
              <label class="checkbox-label">
                <input
                  id="handgraders-can-adjust-points"
                  class="checkbox"
                  type="checkbox"
                  v-model="d_handgrading_rubric.handgraders_can_adjust_points"
                />
                Handgraders can adjust points
                <tooltip placement="top" width="large">
                  Allow handgraders to make arbitrary total handgrading score
                  adjustments.
                  <br /><br />
                  Staff can always make score adjustments.
                </tooltip>
              </label>
            </div>

            <APIErrors ref="settings_form_errors"></APIErrors>
            <div class="button-footer">
              <button
                class="save-button"
                data-testid="save_rubric_button"
                type="submit"
                :disabled="!d_settings_form_is_valid || d_saving"
                >Save</button
              >
              <last-saved
                :last_modified="d_handgrading_rubric.last_modified"
                :saving="d_saving"
              >
              </last-saved>
            </div>
          </validated-form>
        </div>

        <div id="criteria-column" class="edit-rubric-column">
          <div class="column-header">
            <div class="header-text">Checkboxes</div>
            <button
              type="button"
              class="flat-white-button"
              @click="d_create_criterion_modal_is_open = true"
            >
              <i class="fas fa-plus" aria-hidden="true"></i> New Checkbox
            </button>
          </div>
          <draggable
            ref="criteria_order"
            v-model="d_handgrading_rubric.criteria"
            @start="
              d_pre_drag_criteria_order = d_handgrading_rubric.criteria.slice()
            "
            @change="
              criteria_order_syncer.schedule(
                d_handgrading_rubric.criteria,
                d_pre_drag_criteria_order,
              )
            "
            @end="$event.item.style.transform = 'none'"
            handle=".handle"
            ghost-class="ghost"
          >
            <single-criterion
              v-for="(criterion, index) of d_handgrading_rubric.criteria"
              :key="criterion.pk"
              :class="{ 'criterion-border': index !== 0 }"
              :criterion="criterion"
              :index="index"
              :count="d_handgrading_rubric.criteria.length"
              @move_up="move_criterion(index, -1)"
              @move_down="move_criterion(index, 1)"
            ></single-criterion>
          </draggable>
        </div>

        <div id="annotations-column" class="edit-rubric-column">
          <div class="column-header">
            <div class="header-text">
              Annotations
              <tooltip placement="bottom" width="large">
                Annotations are pre-configured comments to be applied to
                specific lines of code. <br /><br />
                They can also carry an optional per-application deduction with
                them. <br /><br />
                A cap can be placed on the total number of points deducted for
                applications of the same annotation.
              </tooltip>
            </div>
            <button
              type="button"
              class="flat-white-button"
              @click="d_create_annotation_modal_is_open = true"
            >
              <i class="fas fa-plus" aria-hidden="true"></i> New Annotation
            </button>
          </div>
          <draggable
            ref="annotation_order"
            v-model="d_handgrading_rubric.annotations"
            @start="
              d_pre_drag_annotations_order =
                d_handgrading_rubric.annotations.slice()
            "
            @change="
              annotations_order_syncer.schedule(
                d_handgrading_rubric.annotations,
                d_pre_drag_annotations_order,
              )
            "
            @end="$event.item.style.transform = 'none'"
            handle=".handle"
            ghost-class="ghost"
          >
            <single-annotation
              v-for="(annotation, index) of d_handgrading_rubric.annotations"
              :key="annotation.pk"
              :class="{ 'criterion-border': index !== 0 }"
              :annotation="annotation"
              :index="index"
              :count="d_handgrading_rubric.annotations.length"
              @move_up="move_annotation(index, -1)"
              @move_down="move_annotation(index, 1)"
            ></single-annotation>
          </draggable>
        </div>
      </div>
    </template>

    <modal
      ref="create_criterion_modal"
      size="large"
      click_outside_to_close
      aria_label="Add checkbox"
      v-if="d_create_criterion_modal_is_open"
      @close="d_create_criterion_modal_is_open = false"
    >
      <div class="modal-header">New Checkbox</div>
      <criterion-form
        @submit="create_criterion"
        @form_validity_changed="d_create_criterion_form_is_valid = $event"
        ref="create_criterion_form"
      >
        <APIErrors ref="create_criterion_errors"></APIErrors>
        <div class="modal-button-footer">
          <button
            type="submit"
            class="save-button"
            data-testid="create_criterion_button"
            :disabled="
              d_creating_criterion || !d_create_criterion_form_is_valid
            "
            >Create</button
          >
          <button
            type="button"
            class="white-button"
            @click="d_create_criterion_modal_is_open = false"
            >Cancel</button
          >
        </div>
      </criterion-form>
    </modal>

    <modal
      ref="create_annotation_modal"
      size="large"
      click_outside_to_close
      aria_label="Add annotation"
      v-if="d_create_annotation_modal_is_open"
      @close="d_create_annotation_modal_is_open = false"
    >
      <div class="modal-header">New Annotation</div>
      <annotation-form
        @submit="create_annotation"
        @form_validity_changed="d_create_annotation_form_is_valid = $event"
        ref="create_annotation_form"
      >
        <APIErrors ref="create_annotation_errors"></APIErrors>
        <div class="modal-button-footer">
          <button
            type="submit"
            class="save-button"
            data-testid="create_annotation_button"
            :disabled="
              d_creating_annotation || !d_create_annotation_form_is_valid
            "
            >Create</button
          >
          <button
            type="button"
            class="white-button"
            @click="d_create_annotation_modal_is_open = false"
            >Cancel</button
          >
        </div>
      </annotation-form>
    </modal>
  </div>
</template>

<script lang="ts">
import Draggable from "vuedraggable";
import {
  Annotation,
  AnnotationObserver,
  Course,
  Criterion,
  CriterionObserver,
  HandgradingRubric,
  PointsStyle,
  Project,
} from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import LastSaved from "@/components/last_saved.vue";
import Modal from "@/components/modal.vue";
import AnnotationForm, {
  AnnotationFormData,
} from "@/components/project_admin/handgrading_settings/annotation_form.vue";
import { CriterionFormData } from "@/components/project_admin/handgrading_settings/criterion_form.vue";
import SingleAnnotation from "@/components/project_admin/handgrading_settings/single_annotation.vue";
import SingleCriterion from "@/components/project_admin/handgrading_settings/single_criterion.vue";
import SelectObject from "@/components/select_object.vue";
import Toggle from "@/components/toggle.vue";
import Tooltip from "@/components/tooltip.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
} from "@/components/validated_input.vue";
import {
  GlobalErrorsSubject,
  new_handle_api_errors_async,
  new_handle_global_errors_async,
  new_make_error_handler_func,
} from "@/error_handling";
import { OrderSyncer } from "@/order_syncer";
import { BeforeDestroy, Created, Mounted } from "@/lifecycle";
import { assert_not_null, deep_copy, format_datetime } from "@/utils";
import {
  is_integer,
  is_not_empty,
  is_number,
  make_max_value_validator,
  make_min_value_validator,
  string_to_num,
} from "@/validators";
import CriterionForm from "./criterion_form.vue";
import {
  PropType,
  inject,
  Ref,
  ref,
  computed,
  onBeforeUnmount,
  watch,
  defineComponent,
} from "vue";

export default defineComponent({
  name: "HandgradingSettings",
  components: {
    AnnotationForm,
    APIErrors,
    CriterionForm,
    Draggable,
    LastSaved,
    Modal,
    SelectObject,
    SingleAnnotation,
    SingleCriterion,
    Toggle,
    Tooltip,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    project: {
      type: Object as PropType<Project>,
      required: true,
    },
  },
  setup(props) {
    const max_points = ref(null);

    const settings_form_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const create_criterion_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const create_annotation_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_handgrading_rubric = ref(null) as Ref<HandgradingRubric | null>;

    const d_courses_is_admin_for = ref(null) as Ref<Course[] | null>;

    const d_course_to_import_from = ref(null) as Ref<Course | null>;

    const d_selected_course_projects = ref(null) as Ref<Project[] | null>;

    const d_loading_projects = ref<boolean>(false);

    const d_project_to_import_from = ref(null) as Ref<Project | null>;

    const d_new_rubric_request_pending = ref(false);

    const d_import_request_pending = ref(false);

    const d_override_max_points = ref(false);

    const d_loading = ref(true);

    const d_mounted = ref(false);

    const d_saving = ref(false);

    const d_settings_form_is_valid = ref(false);

    const d_creating_criterion = ref(false);

    const d_create_criterion_form_is_valid = ref(false);

    const d_create_criterion_modal_is_open = ref(false);

    const d_creating_annotation = ref(false);

    const d_create_annotation_form_is_valid = ref(false);

    const d_create_annotation_modal_is_open = ref(false);

    const d_pre_drag_criteria_order = ref([]) as Ref<Criterion[]>;

    const d_pre_drag_annotations_order = ref([]) as Ref<Annotation[]>;

    let criteria_order_syncer!: OrderSyncer<Criterion>;

    let annotations_order_syncer!: OrderSyncer<Annotation>;

    const is_positive = make_min_value_validator(1);

    const is_non_positive = make_max_value_validator(0);

    const is_positive_or_empty = make_min_value_validator(1, true);

    const max_points_validators = computed(() => {
      return [
        (value: string) => {
          assert_not_null(d_handgrading_rubric.value);
          let validators = [is_positive_or_empty];
          if (
            d_handgrading_rubric.value!.points_style ===
            PointsStyle.start_at_max_and_subtract
          ) {
            validators = [is_not_empty, is_integer, is_positive];
          }
          for (let validator of validators) {
            let result = validator(value);
            if (!result.is_valid) {
              return result;
            }
          }
          return {
            is_valid: true,
            error_msg: "",
          };
        },
      ];
    });

    const created = new_handle_global_errors_async(async () => {
      criteria_order_syncer = new OrderSyncer<Criterion>(
        (criteria) =>
          Criterion.update_order(
            d_handgrading_rubric.value!.pk,
            criteria.map((c) => c.pk),
          ),
        (saved) => {
          d_handgrading_rubric.value!.criteria = saved.slice();
        },
        (e) => {
          GlobalErrorsSubject.get_instance().report_error(e);
        },
      );
      annotations_order_syncer = new OrderSyncer<Annotation>(
        (annotations) =>
          Annotation.update_order(
            d_handgrading_rubric.value!.pk,
            annotations.map((a) => a.pk),
          ),
        (saved) => {
          d_handgrading_rubric.value!.annotations = saved.slice();
        },
        (e) => {
          GlobalErrorsSubject.get_instance().report_error(e);
        },
      );
      Criterion.subscribe(observer);
      Annotation.subscribe(observer);
      if (props.project.has_handgrading_rubric) {
        d_handgrading_rubric.value = await HandgradingRubric.get_from_project(
          props.project.pk,
        );
      } else {
        d_courses_is_admin_for.value =
          await d_globals.current_user!.courses_is_admin_for();
        let current_course = d_courses_is_admin_for.value.find(
          (course) => course.pk === props.project.course,
        );
        assert_not_null(current_course);
        d_course_to_import_from.value = current_course!;
        await load_projects_to_import_from(d_course_to_import_from.value);
      }
      d_loading.value = false;
    });

    onBeforeUnmount(() => {
      Annotation.unsubscribe(observer);
      Criterion.unsubscribe(observer);
      criteria_order_syncer.flush();
      annotations_order_syncer.flush();
    });

    const on_points_style_changed = () => {
      let max_points_input = max_points.value;
      if (!!max_points_input) {
        (<ValidatedInputExposed>max_points_input).rerun_validators();
      }
    };

    const create_new_rubric = new_handle_global_errors_async(async () => {
      try {
        d_new_rubric_request_pending.value = true;
        d_handgrading_rubric.value = await HandgradingRubric.create(
          props.project.pk,
          {},
        );
      } finally {
        d_new_rubric_request_pending.value = false;
      }
    });

    const load_projects_to_import_from = new_handle_global_errors_async(
      async (course: Course) => {
        d_project_to_import_from.value = null;
        try {
          d_loading_projects.value = true;
          let projects = await Project.get_all_from_course(course.pk);
          d_selected_course_projects.value = projects.filter(
            (project) => project.has_handgrading_rubric,
          );
        } finally {
          d_loading_projects.value = false;
        }
      },
    );

    const import_rubric = new_handle_global_errors_async(async () => {
      assert_not_null(d_project_to_import_from.value);
      try {
        d_import_request_pending.value = true;
        d_handgrading_rubric.value =
          await HandgradingRubric.import_from_project(
            props.project.pk,
            d_project_to_import_from.value.pk,
          );
      } finally {
        d_import_request_pending.value = false;
      }
    });

    const save_rubric_settings = new_handle_api_errors_async(
      new_make_error_handler_func(settings_form_errors),
    )(async () => {
      try {
        d_saving.value = true;
        const api_errors = settings_form_errors.value as
          APIErrorsExposed | undefined;
        api_errors?.clear();
        assert_not_null(d_handgrading_rubric.value);
        await d_handgrading_rubric.value.save();
      } finally {
        d_saving.value = false;
      }
    });

    const create_criterion = new_handle_api_errors_async(
      new_make_error_handler_func(create_criterion_errors),
    )(async (form_data: CriterionFormData) => {
      try {
        d_creating_criterion.value = true;
        const api_errors = create_criterion_errors.value as
          APIErrorsExposed | undefined;
        api_errors?.clear();
        assert_not_null(d_handgrading_rubric.value);
        await Criterion.create(d_handgrading_rubric.value!.pk, form_data);
        d_create_criterion_modal_is_open.value = false;
      } finally {
        d_creating_criterion.value = false;
      }
    });

    const move_criterion = (index: number, delta: number) => {
      const criteria = d_handgrading_rubric.value!.criteria;
      const prev_order = criteria.slice();
      criteria.splice(index + delta, 0, criteria.splice(index, 1)[0]);
      criteria_order_syncer.schedule(criteria, prev_order);
    };

    const create_annotation = new_handle_api_errors_async(
      new_make_error_handler_func(create_annotation_errors),
    )(async (form_data: AnnotationFormData) => {
      try {
        d_creating_annotation.value = true;
        const api_errors = create_annotation_errors.value as
          APIErrorsExposed | undefined;
        api_errors?.clear();
        assert_not_null(d_handgrading_rubric.value);
        await Annotation.create(d_handgrading_rubric.value!.pk, form_data);
        d_create_annotation_modal_is_open.value = false;
      } finally {
        d_creating_annotation.value = false;
      }
    });

    const move_annotation = (index: number, delta: number) => {
      const annotations = d_handgrading_rubric.value!.annotations;
      const prev_order = annotations.slice();
      annotations.splice(index + delta, 0, annotations.splice(index, 1)[0]);
      annotations_order_syncer.schedule(annotations, prev_order);
    };

    const observer = {
      update_criteria_order_changed: (
        criterion_list: number[],
        handgrading_rubric_pk: number,
      ): void => {},
      update_criterion_changed: (criterion: Criterion): void => {
        if (
          d_handgrading_rubric.value !== null &&
          criterion.handgrading_rubric === d_handgrading_rubric.value.pk
        ) {
          let index = d_handgrading_rubric.value.criteria.findIndex(
            (item) => item.pk === criterion.pk,
          );
          if (index !== -1) {
            d_handgrading_rubric.value.criteria[index] = deep_copy(
              criterion,
              Criterion,
            );
          }
        }
      },
      update_criterion_created: (criterion: Criterion): void => {
        if (
          d_handgrading_rubric.value !== null &&
          criterion.handgrading_rubric === d_handgrading_rubric.value.pk
        ) {
          d_handgrading_rubric.value.criteria.push(criterion);
        }
      },
      update_criterion_deleted: (criterion: Criterion): void => {
        if (
          d_handgrading_rubric.value !== null &&
          criterion.handgrading_rubric === d_handgrading_rubric.value.pk
        ) {
          let index = d_handgrading_rubric.value.criteria.findIndex(
            (item) => item.pk === criterion.pk,
          );
          if (index !== -1) {
            d_handgrading_rubric.value.criteria.splice(index, 1);
          }
        }
      },
      update_annotations_order_changed: (
        annotation_list: number[],
        handgrading_rubric_pk: number,
      ): void => {},
      update_annotation_changed: (annotation: Annotation): void => {
        if (
          d_handgrading_rubric.value !== null &&
          annotation.handgrading_rubric === d_handgrading_rubric.value.pk
        ) {
          let index = d_handgrading_rubric.value.annotations.findIndex(
            (item) => item.pk === annotation.pk,
          );
          if (index !== -1) {
            d_handgrading_rubric.value.annotations[index] = deep_copy(
              annotation,
              Annotation,
            );
          }
        }
      },
      update_annotation_created: (annotation: Annotation): void => {
        if (
          d_handgrading_rubric.value !== null &&
          annotation.handgrading_rubric === d_handgrading_rubric.value.pk
        ) {
          d_handgrading_rubric.value.annotations.push(annotation);
        }
      },
      update_annotation_deleted: (annotation: Annotation): void => {
        if (
          d_handgrading_rubric.value !== null &&
          annotation.handgrading_rubric === d_handgrading_rubric.value.pk
        ) {
          let index = d_handgrading_rubric.value.annotations.findIndex(
            (item) => item.pk === annotation.pk,
          );
          if (index !== -1) {
            d_handgrading_rubric.value.annotations.splice(index, 1);
          }
        }
      },
    };

    created();

    watch(
      () => d_handgrading_rubric.value?.points_style,
      on_points_style_changed,
    );

    return {
      d_globals,
      d_handgrading_rubric,
      d_courses_is_admin_for,
      d_course_to_import_from,
      d_selected_course_projects,
      d_loading_projects,
      d_project_to_import_from,
      d_new_rubric_request_pending,
      d_import_request_pending,
      d_override_max_points,
      d_loading,
      d_mounted,
      d_saving,
      d_settings_form_is_valid,
      d_creating_criterion,
      d_create_criterion_form_is_valid,
      d_create_criterion_modal_is_open,
      d_creating_annotation,
      d_create_annotation_form_is_valid,
      d_create_annotation_modal_is_open,
      d_pre_drag_criteria_order,
      d_pre_drag_annotations_order,
      criteria_order_syncer,
      annotations_order_syncer,
      is_not_empty,
      is_number,
      is_integer,
      string_to_num,
      is_positive,
      is_non_positive,
      is_positive_or_empty,
      format_datetime,
      PointsStyle,
      max_points_validators,
      on_points_style_changed,
      create_new_rubric,
      load_projects_to_import_from,
      import_rubric,
      save_rubric_settings,
      create_criterion,
      move_criterion,
      create_annotation,
      move_annotation,
      max_points,
      settings_form_errors,
      create_criterion_errors,
      create_annotation_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/colors.scss";
@import "@/styles/button_styles.scss";
@import "@/styles/forms.scss";
@import "@/styles/loading.scss";
@import "@/styles/modal.scss";

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

#create-rubric {
  display: flex;
  flex-wrap: wrap;
  max-width: 750px;
}

.create-rubric-column {
  flex-grow: 1;
  padding-top: 1.5rem;
  padding-left: 1.5rem;

  .header {
    margin-bottom: 0.875rem;
  }
}

#select-import-from-project .loading {
  margin-top: 0.625rem;
}

.select-container {
  max-width: 250px;
}

// ------------------------------------------------------------------------------------------------

#rubric-columns-container {
  display: flex;
  padding: 0 0.625rem;
  flex-wrap: wrap;
}

.edit-rubric-column {
  padding: 0.625rem 0.625rem;
  width: 100%;
  max-width: 600px;
}

.column-header {
  display: flex;
  align-items: center;
  justify-content: space-between;

  .header-text {
    margin: 0;
    display: inline-block;
    font-size: 1.125rem;
    font-weight: bold;
    padding: 0.625rem 0;
  }
}

#criteria-column {
  padding-right: 0.875rem;
}

.divider,
.criterion-border {
  border-top: 1px solid $pebble-medium;
}

@media only screen and (min-width: 900px) {
  #rubric-columns-container {
    flex-wrap: nowrap;
  }

  .edit-rubric-column {
    flex-grow: 1;
    max-width: 400px;
  }

  #settings-column {
    max-width: 320px;
  }

  #criteria-column {
    border-left: 1px solid $pebble-dark;
    border-right: 1px solid $pebble-dark;
  }
}

.ghost {
  opacity: 0.5;
  background-color: #c8ebfb;
}
</style>
