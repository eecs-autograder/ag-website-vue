<template>
  <div class="single-annotation">
    <template v-if="!d_edit_mode">
      <div class="header row">
        <span class="short-description">{{
          d_annotation.short_description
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
            class="edit-annotation-button"
            aria-label="Edit annotation"
            @click="d_edit_mode = true"
          >
            <i class="edit-icon fas fa-pencil-alt" aria-hidden="true"></i>
          </button>
          <button
            type="button"
            class="delete-annotation-button"
            aria-label="Delete annotation"
            @click="d_delete_modal_is_open = true"
          >
            <i class="delete-icon fas fa-trash-alt" aria-hidden="true"></i>
          </button>
        </span>
      </div>
      <div class="deduction row">
        {{ d_annotation.deduction }}
        {{ d_annotation.deduction === -1 ? "point" : "points" }}
        <template v-if="d_annotation.max_deduction !== null">
          ({{ d_annotation.max_deduction }} max)
        </template>
      </div>
      <div
        class="long-description"
        v-if="d_annotation.long_description !== ''"
        >{{ d_annotation.long_description }}</div
      >
    </template>
    <annotation-form
      v-else
      ref="annotation_form"
      :annotation="d_annotation"
      @form_validity_changed="d_annotation_form_is_valid = $event"
      @submit="save"
    >
      <APIErrors ref="save_annotation_errors"></APIErrors>
      <div class="button-footer">
        <button
          type="submit"
          class="save-button"
          :disabled="d_saving || !d_annotation_form_is_valid"
          >Save</button
        >
        <button type="button" class="white-button" @click="d_edit_mode = false"
          >Cancel</button
        >
      </div>
    </annotation-form>

    <modal
      ref="delete_annotation_modal"
      size="large"
      click_outside_to_close
      v-if="d_delete_modal_is_open"
      @close="d_delete_modal_is_open = false"
      :aria_labelledby="`delete-annotation-modal-title-${modal_uid}`"
      :aria_describedby="`delete-annotation-modal-description-${modal_uid}`"
      :initial_focus="`#delete-annotation-modal-title-${modal_uid}`"
    >
      <h2
        :id="`delete-annotation-modal-title-${modal_uid}`"
        class="modal-header"
        tabindex="-1"
        >Confirm Delete</h2
      >
      <div :id="`delete-annotation-modal-description-${modal_uid}`">
        Are you sure you want to delete the annotation "<b>{{
          d_annotation.short_description
        }}</b
        >"? <br /><br />
        This will delete all associated results. <br />
        <b>THIS ACTION CANNOT BE UNDONE.</b>
      </div>

      <APIErrors ref="delete_annotation_errors"></APIErrors>
      <div class="modal-button-footer button-footer-right">
        <button
          type="button"
          class="delete-button red-button"
          @click="delete_annotation"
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
import { Annotation } from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import Modal from "@/components/modal.vue";
import MoveButtons from "@/components/MoveButtons.vue";
import AnnotationForm, {
  AnnotationFormData,
} from "@/components/project_admin/handgrading_settings/annotation_form.vue";
import {
  handle_api_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { deep_copy, format_datetime, generate_uid, safe_assign } from "@/utils";
import { PropType, Ref, ref, watch, defineComponent } from "vue";

export default defineComponent({
  name: "SingleAnnotation",
  components: {
    APIErrors,
    AnnotationForm,
    Modal,
    MoveButtons,
  },
  props: {
    annotation: {
      type: Object as PropType<Annotation>,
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
    const save_annotation_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const delete_annotation_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_annotation = ref(
      new Annotation({
        pk: 0,
        handgrading_rubric: 0,
        last_modified: "",
        short_description: "",
        long_description: "",
        deduction: 0,
        max_deduction: null,
      }),
    ) as Ref<Annotation>;

    const d_deleting = ref(false);

    const d_delete_modal_is_open = ref(false);

    const d_edit_mode = ref(false);

    const d_saving = ref(false);

    const d_annotation_form_is_valid = ref(false);

    const modal_uid = generate_uid();

    const created = () => {
      d_annotation.value = deep_copy(props.annotation, Annotation);
    };

    const on_annotation_changed = (
      new_val: Annotation,
      old_val: Annotation,
    ) => {
      d_annotation.value = deep_copy(new_val, Annotation);
    };

    const save = handle_api_errors_async(
      make_error_handler_func(save_annotation_errors),
    )(async (form_data: AnnotationFormData) => {
      try {
        d_saving.value = true;
        safe_assign(d_annotation.value, form_data);
        await d_annotation.value.save();
        d_edit_mode.value = false;
      } finally {
        d_saving.value = false;
      }
    });

    const delete_annotation = handle_api_errors_async(
      make_error_handler_func(delete_annotation_errors),
    )(async () => {
      try {
        d_deleting.value = true;
        await d_annotation.value.delete();
        d_delete_modal_is_open.value = false;
      } finally {
        d_deleting.value = false;
      }
    });

    created();

    watch(() => props.annotation, on_annotation_changed);

    return {
      d_annotation,
      d_deleting,
      d_delete_modal_is_open,
      d_edit_mode,
      d_saving,
      d_annotation_form_is_valid,
      format_datetime,
      modal_uid,
      on_annotation_changed,
      save,
      delete_annotation,
      save_annotation_errors,
      delete_annotation_errors,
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

.single-annotation {
  padding: 0.625rem 0.875rem;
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

  .edit-annotation-button,
  .delete-annotation-button {
    background: none;
    border: none;
    cursor: pointer;
    font-size: inherit;
    padding: 0 0.25rem;
  }

  .edit-icon {
    color: color.adjust($gray-blue-2, $lightness: -15%);
  }

  .edit-annotation-button:hover .edit-icon {
    color: color.adjust($gray-blue-2, $lightness: -8%);
  }

  .delete-icon {
    color: color.adjust($cherry, $lightness: 10%);
  }

  .delete-annotation-button:hover .delete-icon {
    color: color.adjust($cherry, $lightness: 17%);
  }
}

.deduction,
.long-description {
  font-size: 0.875rem;
}

.deduction {
  color: $navy-blue;
}

.long-description {
  padding-top: 0.25rem;
  white-space: pre-wrap;
}

.row {
  display: flex;
  justify-content: space-between;
  margin: 0.25rem 0;
}
</style>
