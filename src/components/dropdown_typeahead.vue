<template>
  <div class="dropdown-typeahead-container">
    <Dropdown
      ref="dropdown_component"
      :items="filtered_choices"
      @item_selected="$emit('item_selected', $event)"
    >
      <template #header>
        <input
          :class="typeahead_class"
          type="text"
          :placeholder="placeholder_text"
          :aria-label="aria_label"
          name="filtered_search"
          v-model="filter_text"
          @keydown="resume_search($event)"
        />
      </template>
      <template #default="{ item }">
        <slot v-bind:item="item">
          {{ item }}
        </slot>
      </template>
    </Dropdown>
    <div
      v-if="
        filtered_choices.length === 0 &&
        dropdown_component !== null &&
        dropdown_component.state.is_open
      "
      class="no-matching-results"
    >
      <div class="no-matching-results-row">
        <slot name="no_matching_results" v-bind:filter_text="filter_text">
          We couldn't find any results containing: '{{ filter_text }}'
        </slot>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */
import Dropdown from "@/components/dropdown.vue";
import { DropdownExposed } from "@/exposed_component_types/dropdown_exposed";
import { PropType, Ref, ref, computed, defineComponent } from "vue";

export default defineComponent({
  name: "DropdownTypeahead",
  components: {
    Dropdown,
  },
  props: {
    choices: {
      type: Array as PropType<any[]>,
      required: true,
    },
    placeholder_text: {
      type: String,
      required: true,
    },
    filter_fn: {
      type: Function as PropType<(item: any, filter: string) => boolean>,
      required: true,
    },
    typeahead_class: {
      type: String,
      default: "search-field",
    },
    aria_label: {
      type: String,
      default: "",
    },
  },
  emits: ["item_selected"],
  setup(props) {
    const dropdown_component = ref(null) as Ref<DropdownExposed | null>;

    const filter_text = ref<string>("");

    const filtered_choices = computed(() => {
      if (filter_text.value === "") {
        return props.choices;
      }
      return props.choices.filter((item) =>
        props.filter_fn(item, filter_text.value),
      );
    });

    const resume_search = (key: KeyboardEvent) => {
      const dropdown = dropdown_component.value as DropdownExposed | undefined;
      if (!dropdown?.state.is_open) {
        // don't want to automatically select what was previously selected
        if (key.code !== "Enter") {
          dropdown?.show();
        }
      }
    };

    const clear_filter_text = () => {
      filter_text.value = "";
    };

    return {
      filter_text,
      filtered_choices,
      resume_search,
      clear_filter_text,
      dropdown_component,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;
@use "@/styles/components/dropdown_styles.scss" as *;

.dropdown-typeahead-container {
  position: relative;
}

.search-field {
  background-color: white;
  border: 1px solid #ced4da;
  border-radius: 4px;
  box-sizing: border-box;
  color: #495057;
  font-size: 1rem;
  line-height: 1.5;
  margin: 0;
  padding: 0.375rem 0.75rem;
  width: 100%;
}

.search-field:hover {
  border: 1px solid $ocean-blue;
}

.search-field:focus {
  outline-color: $ocean-blue;
}

.no-matching-results {
  @extend %dropdown-content;
}

.no-matching-results-row {
  @extend %dropdown-row;
}
</style>
