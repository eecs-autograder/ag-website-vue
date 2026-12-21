<template>
  <div class="batch-select">
    <button
      class="button white-button batch-select-button"
      @click="show_batch_select_modal"
      aria-label="Open batch select"
    >
      Batch Select
    </button>
    <div @click.stop>
      <modal
        v-if="d_show_batch_select_modal"
        @close="d_show_batch_select_modal = false"
        size="large"
        click_outside_to_close
        :aria_label="aria_label"
      >
        <div class="modal-header">
          Select Items ({{ d_selected_items.length }} out of
          {{ choices.length }} items selected)
        </div>
        <input
          class="input batch-search-field"
          type="text"
          aria-label="Filter"
          placeholder="Enter a name"
          v-model="d_batch_search_query"
        />
        <div>
          <ul
            class="batch-select-card-grid"
            ref="listbox_element"
            role="listbox"
            aria-multiselectable="true"
            aria-orientation="horizontal"
            :aria-activedescendant="active_option_id"
            aria-label="Select Files"
            @keydown.left.prevent.stop="focus_prev"
            @keydown.right.prevent.stop="focus_next"
            @keydown.up.prevent.stop="focus_prev"
            @keydown.down.prevent.stop="focus_next"
            tabindex="0"
            @focus="focus_enter()"
            @blur="d_current_focus_index = null"
            @keydown.space.prevent.stop="toggle_focused_element"
          >
            <li
              class="batch-select-card"
              v-for="(item, index) of batch_filtered_items"
              :key="item.pk"
              :id="option_id(index)"
              :class="{
                selected: item_is_selected(item),
                'active-descendant': d_current_focus_index === index,
              }"
              :aria-selected="item_is_selected(item) ? 'true' : 'false'"
              @click="batch_toggle_select(item)"
              ref="batch_select_option"
              role="option"
            >
              <slot v-bind:item="item"></slot>
            </li>
          </ul>
        </div>
        <div class="button-footer-right modal-button-footer">
          <button class="modal-confirm-button" @click="confirm_selection">
            Confirm
          </button>
          <button
            class="modal-cancel-button"
            @click="d_show_batch_select_modal = false"
          >
            Cancel
          </button>
        </div>
      </modal>
    </div>
  </div>
</template>

<script lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */
import _ from "lodash";
import Modal from "@/components/modal.vue";
import { assert_not_null, generate_uid } from "@/utils";

// types for function props
import {
  PropType,
  Ref,
  ref,
  computed,
  nextTick,
  watch,
  defineComponent,
} from "vue";

type Comparator = (lhs: any, rhs: any) => boolean;

type Filter = (item: any, filter_text: string) => boolean;

export default defineComponent({
  name: "BatchSelect",
  components: {
    Modal,
  },
  props: {
    choices: {
      type: Array as PropType<any[]>,
      required: true,
    },
    modelValue: {
      type: Array as PropType<any[]>,
      required: true,
    },
    are_items_equal: {
      type: Function as PropType<Comparator>,
      required: true,
    },
    filter_fn: {
      type: Function as PropType<Filter>,
      required: true,
    },
    aria_label: {
      type: String,
      required: true,
    },
  },
  emits: ["update:modelValue"],
  setup(props, { emit }) {
    const listbox_element = ref(null) as Ref<HTMLElement | null>;

    const d_show_batch_select_modal = ref(false);

    const d_batch_search_query = ref<string>("");

    const d_selected_items = ref([]) as Ref<unknown[]>;

    const d_current_focus_index = ref<number | null>(null);

    const batch_filtered_items = computed(() => {
      return _.isEmpty(d_batch_search_query.value)
        ? props.choices
        : _.filter(props.choices, (item) =>
            props.filter_fn(item, d_batch_search_query.value),
          );
    });

    const component_uid = computed(() => {
      return generate_uid();
    });

    const active_option_id = computed(() => {
      if (
        d_current_focus_index.value === null ||
        d_current_focus_index.value >= batch_filtered_items.value.length
      ) {
        return undefined;
      }
      return option_id(d_current_focus_index.value);
    });

    const created = () => {
      d_selected_items.value = props.modelValue.slice();
    };

    const show_batch_select_modal = async () => {
      d_show_batch_select_modal.value = true;
      await nextTick();
      (<HTMLElement>listbox_element.value).focus();
    };

    const on_value_change = (new_value: unknown[], old_value: unknown[]) => {
      d_selected_items.value = props.modelValue.slice();
    };

    const focus_enter = () => {
      if (batch_filtered_items.value.length === 0) {
        return;
      }
      const first_selected_index = batch_filtered_items.value.findIndex(
        (item) => item_is_selected(item),
      );
      focus_index(first_selected_index === -1 ? 0 : first_selected_index);
    };

    const focus_prev = () => {
      assert_not_null(d_current_focus_index.value);
      focus_index(Math.max(0, d_current_focus_index.value - 1));
    };

    const focus_next = () => {
      assert_not_null(d_current_focus_index.value);
      focus_index(
        Math.min(
          batch_filtered_items.value.length - 1,
          d_current_focus_index.value + 1,
        ),
      );
    };

    const focus_index = (index: number) => {
      d_current_focus_index.value = index;
    };

    const toggle_focused_element = () => {
      if (d_current_focus_index.value !== null) {
        batch_toggle_select(
          batch_filtered_items.value[d_current_focus_index.value],
        );
      }
    };

    const batch_toggle_select = (item: unknown) => {
      if (
        _.some(d_selected_items.value, (el) => props.are_items_equal(el, item))
      ) {
        d_selected_items.value = _.filter(
          d_selected_items.value,
          (el) => !props.are_items_equal(el, item),
        );
      } else {
        d_selected_items.value.push(item);
      }
    };

    const item_is_selected = (item: unknown) => {
      return d_selected_items.value.some((el) =>
        props.are_items_equal(el, item),
      );
    };

    const option_id = (index: number) => {
      return `batch-option-${component_uid.value}-${index}`;
    };

    const confirm_selection = () => {
      emit("update:modelValue", d_selected_items.value);
      d_show_batch_select_modal.value = false;
    };

    created();

    watch(() => props.modelValue, on_value_change, {
      deep: true,
    });

    return {
      d_show_batch_select_modal,
      d_batch_search_query,
      d_selected_items,
      d_current_focus_index,
      batch_filtered_items,
      component_uid,
      active_option_id,
      show_batch_select_modal,
      on_value_change,
      focus_enter,
      focus_prev,
      focus_next,
      focus_index,
      toggle_focused_element,
      batch_toggle_select,
      item_is_selected,
      option_id,
      confirm_selection,
      listbox_element,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;
@use "@/styles/button_styles.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/modal.scss" as *;

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.batch-select-button {
  margin-left: 1em;
  height: 100%;
}

.batch-search-field {
  margin-bottom: 1em;
  width: 100%;
}

.batch-select-card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  grid-gap: 0.5em;
  align-items: stretch;
  list-style-type: none;
  outline: none;

  .batch-select-card {
    display: block;
    padding: 1em;
    border-radius: 3px;
    background-color: $gray-blue-1;
    opacity: 0.5;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;

    &.selected {
      opacity: 1;
    }
  }
}

.active-descendant {
  outline-style: auto;
}

/* ---------------- MODAL ---------------- */

.modal-confirm-button {
  @extend .blue-button;
}

.modal-cancel-button {
  @extend .white-button;
}
</style>
