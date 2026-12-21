<template>
  <div class="rubric-item">
    <template v-if="!d_edit_mode">
      <div class="header row">
        <span class="short-description">{{
          d_criterion.short_description
        }}</span>
        <span class="header-icons">
          <i class="fas fa-arrows-alt handle" aria-hidden="true"></i>
          <MoveButtons
            :index="index"
            :count="count"
            @move_up="$emit('move_up')"
            @move_down="$emit('move_down')"
          />
          <button
            type="button"
            class="edit-criterion-button"
            aria-label="Edit criterion"
            @click="d_edit_mode = true"
          >
            <i class="edit-icon fas fa-pencil-alt" aria-hidden="true"></i>
          </button>
          <button
            type="button"
            class="delete-criterion-button"
            aria-label="Delete criterion"
            @click="d_delete_modal_is_open = true"
          >
            <i class="delete-icon fas fa-trash-alt" aria-hidden="true"></i>
          </button>
        </span>
      </div>
      <div class="points row">
        {{ d_criterion.points }}
        {{ Math.abs(d_criterion.points) === 1 ? "point" : "points" }}
      </div>
      <div
        class="long-description"
        v-if="d_criterion.long_description !== ''"
        >{{ d_criterion.long_description }}</div
      >
    </template>
    <criterion-form
      v-else
      ref="criterion_form"
      :criterion="d_criterion"
      @form_validity_changed="d_criterion_form_is_valid = $event"
      @submit="save"
    >
      <APIErrors ref="save_criterion_errors"></APIErrors>
      <div class="button-footer">
        <button
          type="submit"
          class="save-button"
          :disabled="d_saving || !d_criterion_form_is_valid"
          >Save</button
        >
        <button type="button" class="white-button" @click="d_edit_mode = false"
          >Cancel</button
        >
      </div>
    </criterion-form>

    <modal
      ref="delete_criterion_modal"
      size="large"
      click_outside_to_close
      v-if="d_delete_modal_is_open"
      @close="d_delete_modal_is_open = false"
      :aria_labelledby="`delete-criterion-modal-title-${modal_uid}`"
      :aria_describedby="`delete-criterion-modal-description-${modal_uid}`"
      :initial_focus="`#delete-criterion-modal-title-${modal_uid}`"
    >
      <h2
        :id="`delete-criterion-modal-title-${modal_uid}`"
        class="modal-header"
        tabindex="-1"
        >Confirm Delete</h2
      >
      <div :id="`delete-criterion-modal-description-${modal_uid}`">
        Are you sure you want to delete the checkbox "<b>{{
          d_criterion.short_description
        }}</b
        >"? <br /><br />
        This will delete all associated results. <br />
        <b>THIS ACTION CANNOT BE UNDONE.</b>
      </div>
      <APIErrors ref="delete_criterion_errors"></APIErrors>
      <div class="modal-button-footer button-footer-right">
        <button
          type="button"
          class="delete-button red-button"
          @click="delete_criterion"
          :disabled="d_deleting"
          >Delete</button
        >
        <button
          type="button"
          class="cancel-delete-button white-button"
          @click="d_delete_modal_is_open = false"
          >Cancel</button
        >
      </div>
    </modal>
  </div>
</template>

<script lang="ts">
import { Criterion } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import Modal from "@/components/modal.vue";
import MoveButtons from "@/components/MoveButtons.vue";
import CriterionForm, {
  CriterionFormData,
} from "@/components/project_admin/handgrading_settings/criterion_form.vue";
import {
  handle_api_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { deep_copy, format_datetime, generate_uid, safe_assign } from "@/utils";
import { PropType, Ref, ref, watch, defineComponent } from "vue";

export default defineComponent({
  name: "SingleCriterion",
  components: {
    APIErrors,
    CriterionForm,
    Modal,
    MoveButtons,
  },
  props: {
    criterion: {
      type: Object as PropType<Criterion>,
      required: true,
    },
    index: {
      type: Number,
      required: true,
    },
    count: {
      type: Number,
      required: true,
    },
  },
  emits: ["move_up", "move_down"],
  setup(props) {
    const save_criterion_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const delete_criterion_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_criterion = ref(
      new Criterion({
        pk: 0,
        handgrading_rubric: 0,
        last_modified: "",
        short_description: "",
        long_description: "",
        points: 0,
      }),
    ) as Ref<Criterion>;

    const d_deleting = ref(false);

    const d_delete_modal_is_open = ref(false);

    const d_edit_mode = ref(false);

    const d_saving = ref(false);

    const d_criterion_form_is_valid = ref(false);

    const modal_uid = generate_uid();

    const created = () => {
      d_criterion.value = deep_copy(props.criterion, Criterion);
    };

    const on_criterion_changed = (new_val: Criterion, old_val: Criterion) => {
      d_criterion.value = deep_copy(new_val, Criterion);
    };

    const save = handle_api_errors_async(
      make_error_handler_func(save_criterion_errors),
    )(async (form_data: CriterionFormData) => {
      try {
        d_saving.value = true;
        safe_assign(d_criterion.value, form_data);
        await d_criterion.value.save();
        d_edit_mode.value = false;
      } finally {
        d_saving.value = false;
      }
    });

    const delete_criterion = handle_api_errors_async(
      make_error_handler_func(delete_criterion_errors),
    )(async () => {
      try {
        d_deleting.value = true;
        await d_criterion.value.delete();
        d_delete_modal_is_open.value = false;
      } finally {
        d_deleting.value = false;
      }
    });

    created();

    watch(() => props.criterion, on_criterion_changed);

    return {
      d_criterion,
      d_deleting,
      d_delete_modal_is_open,
      d_edit_mode,
      d_saving,
      d_criterion_form_is_valid,
      format_datetime,
      modal_uid,
      on_criterion_changed,
      save,
      delete_criterion,
      save_criterion_errors,
      delete_criterion_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/colors.scss" as *;
@use "@/styles/button_styles.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/modal.scss" as *;

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.rubric-item {
  padding: 0.625rem 0.875rem;
}

.row {
  display: flex;
  justify-content: space-between;
  margin: 0.5rem 0;
}

.short-description {
  font-weight: bold;
}

.header-icons {
  display: flex;
  align-items: center;

  .handle {
    cursor: grabbing;
    padding: 0 0.25rem;
  }

  .edit-criterion-button,
  .delete-criterion-button {
    background: none;
    border: none;
    cursor: pointer;
    font-size: inherit;
    padding: 0 0.25rem;
  }

  .edit-icon {
    color: color.adjust($gray-blue-2, $lightness: -15%);
  }

  .edit-criterion-button:hover .edit-icon {
    color: color.adjust($gray-blue-2, $lightness: -8%);
  }

  .delete-icon {
    color: color.adjust($cherry, $lightness: 10%);
  }

  .delete-criterion-button:hover .delete-icon {
    color: color.adjust($cherry, $lightness: 17%);
  }
}

.points,
.long-description {
  font-size: 0.875rem;
}

.points {
  color: $navy-blue;
}

.long-description {
  padding-top: 0.25rem;
  white-space: pre-wrap;
}
</style>
