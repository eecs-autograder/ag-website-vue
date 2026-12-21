<template>
  <div class="outermost-dropdown-container">
    <div class="dropdown-container" @keydown="move_highlighted($event)">
      <div ref="header_container" class="header-container">
        <slot name="header"> </slot>
      </div>

      <div
        class="dropdown-content"
        :style="[
          { display: state.is_open ? 'block' : 'none' },
          { height: dropdown_height },
          { overflowY: dropdown_height !== 'auto' ? 'scroll' : 'visible' },
        ]"
      >
        <div
          :class="[
            'dropdown-row',
            { highlight: index === state.highlighted_index },
          ]"
          v-for="(item, index) of state.items"
          :key="index"
          @mousedown="$event.preventDefault()"
          @click.stop="choose_item_from_dropdown_menu(item, index)"
        >
          <slot v-bind:item="item">{{ item }}</slot>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" generic="ItemType">
import { reactive, computed, watch, onMounted, ref } from "vue";

// Props
type PropTypes = {
  items: ItemType[];
  initial_highlighted_index?: number;
  dropdown_height?: string;
};

const props = withDefaults(defineProps<PropTypes>(), {
  initial_highlighted_index: 0,
  dropdown_height: "auto",
});

// Emits
const emit = defineEmits<{
  item_selected: [item: ItemType];
}>();

const header_container = ref<HTMLElement | null>(null);

// Reactive state object
interface State {
  highlighted_index: number;
  items: ItemType[];
  is_open: boolean;
}

// The type annotation prevents reactive() from wrapping ItemType in UnwrapRef.
const state: State = reactive<State>({
  highlighted_index: 0,
  items: [],
  is_open: false,
}) as State;

// Computed properties
const current_highlighted_index = computed(() => {
  return state.highlighted_index;
});

// Watch for items prop changes
watch(
  () => props.items,
  (new_val: ItemType[]) => {
    state.items = new_val;
    if (
      state.highlighted_index >= state.items.length &&
      state.items.length > 0
    ) {
      state.highlighted_index = state.items.length - 1;
    }
  },
  { deep: 1 },
);

// Methods
const show = () => {
  state.is_open = true;
};

const hide = () => {
  state.is_open = false;
};

const choose_item_from_dropdown_menu = (
  item_selected: ItemType,
  index: number,
) => {
  state.highlighted_index = index;
  emit("item_selected", item_selected);
  hide();
};

const move_highlighted = (event: KeyboardEvent) => {
  if (event.code === "Enter" && state.is_open && state.items.length > 0) {
    event.preventDefault();
    event.stopPropagation();
    choose_item_from_dropdown_menu(
      state.items[state.highlighted_index],
      state.highlighted_index,
    );
  } else if (event.code === "ArrowDown") {
    event.preventDefault();
    event.stopPropagation();

    show();

    if (state.highlighted_index < state.items.length - 1) {
      state.highlighted_index += 1;
    }
  } else if (event.code === "ArrowUp") {
    event.preventDefault();
    event.stopPropagation();

    show();

    if (state.highlighted_index > 0) {
      state.highlighted_index -= 1;
    }
  } else if (event.code === "Escape") {
    hide();
  }
};

// Lifecycle - equivalent to created()
state.items = props.items;
state.highlighted_index = props.initial_highlighted_index;

// Lifecycle - equivalent to mounted()
onMounted(() => {
  // Blur events don't bubble, so we need the slot's root element.
  const header_slot_content = header_container.value?.firstElementChild;
  if (!header_slot_content) {
    throw Error('Missing required slot: "header"');
  }

  header_slot_content.addEventListener("blur", () => {
    hide();
  });

  header_slot_content.addEventListener("click", () => {
    state.is_open = !state.is_open;
  });
});

// Expose state and methods for external access (tests, parent components)
defineExpose({
  state,
  current_highlighted_index,
  show,
  hide,
});
</script>

<style scoped lang="scss">
@use "@/styles/colors.scss" as *;
@use "@/styles/components/dropdown_styles.scss" as *;

.dropdown-container {
  display: block;
  position: relative;
}

.dropdown-content {
  @extend %dropdown-content;
}

.dropdown-row {
  @extend %dropdown-row;
  cursor: pointer;
}

.dropdown-row:first-child {
  border-top: none;
}

.dropdown-row:hover {
  background-color: $pebble-light;
}

.highlight:hover {
  background-color: $pebble-dark;
}

.highlight {
  background-color: $pebble-dark;
}
</style>
