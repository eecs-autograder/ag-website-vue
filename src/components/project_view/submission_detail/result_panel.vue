<template>
  <tbody class="panel" ref="result_panel">
    <tr
      :class="[
        `${panel_correctness}-panel-header`,
        { 'panel-header-open': d_is_open },
        { 'panel-header-closed': !d_is_open },
        { pinned: d_is_open && !is_command && d_body_is_below_header },
      ]"
      ref="header"
      @click="toggle_d_is_open"
    >
      <th scope="row" class="name">
        <button
          type="button"
          class="toggle-button"
          :disabled="!can_open"
          :aria-controls="panel_body_uid"
          :aria-expanded="d_is_open"
          >{{ name }}</button
        >
      </th>
      <td class="correctness">
        <correctness-icon :correctness_level="correctness_level">
        </correctness-icon>
      </td>
      <td :class="['points', { 'command-points': is_command }]">
        <span v-if="points_possible !== 0" class="display-points">
          {{ points_awarded }}/{{ points_possible }}
        </span>
      </td>
    </tr>

    <!-- Outer v-show so that aria-controls has something to reference. -->
    <!-- Inner v-if so that the inner component doesn't send requests until
         the panel is open. -->
    <tr v-show="d_is_open" :id="panel_body_uid" ref="body">
      <td
        colspan="3"
        :headers="`${name} details`"
        :class="[
          `${panel_correctness}-panel-body`,
          { 'multiple-command-panel-body': is_multi_command_case },
        ]"
      >
        <div v-if="d_is_open">
          <slot></slot>
        </div>
      </td>
    </tr>
  </tbody>
</template>

<script lang="ts">
import { CorrectnessLevel } from "@/components/project_view/submission_detail/correctness";
import CorrectnessIcon from "@/components/project_view/submission_detail/correctness_icon.vue";
import { generate_uid } from "@/utils";
import {
  PropType,
  Ref,
  ref,
  computed,
  onMounted,
  onBeforeUnmount,
  nextTick,
  watch,
  defineComponent,
} from "vue";

export default defineComponent({
  name: "ResultPanel",
  components: {
    CorrectnessIcon,
  },
  props: {
    name: {
      type: String,
      required: true,
    },
    correctness_level: {
      type: String as PropType<CorrectnessLevel>,
      required: true,
    },
    points_awarded: {
      type: Number,
      default: 0,
    },
    points_possible: {
      type: Number,
      default: 0,
    },
    open_initially: {
      type: Boolean,
      default: false,
    },
    is_command: {
      type: Boolean,
      default: false,
    },
    is_multi_command_case: {
      type: Boolean,
      default: false,
    },
  },
  setup(props) {
    const header = ref(null) as Ref<HTMLElement | null>;

    const body = ref(null) as Ref<HTMLElement | null>;

    const result_panel = ref(null) as Ref<HTMLElement | null>;

    const d_is_open = ref(false);

    const d_body_is_below_header = ref(true);

    const d_body_observer = ref(null) as Ref<IntersectionObserver | null>;

    const panel_correctness = computed(() => {
      if (props.correctness_level === CorrectnessLevel.not_available) {
        return CorrectnessLevel.not_available;
      } else if (props.correctness_level === CorrectnessLevel.all_correct) {
        return CorrectnessLevel.all_correct;
      } else if (props.correctness_level === CorrectnessLevel.none_correct) {
        return CorrectnessLevel.none_correct;
      } else if (props.correctness_level === CorrectnessLevel.info_only) {
        return CorrectnessLevel.info_only;
      }
      return CorrectnessLevel.some_correct;
    });

    const panel_body_uid = computed(() => {
      return `result-panel-${generate_uid()}`;
    });

    const can_open = computed(() => {
      return props.correctness_level !== CorrectnessLevel.not_available;
    });

    const created = () => {
      d_is_open.value = props.open_initially;
    };

    onMounted(() => {
      update_body_observer();
    });

    onBeforeUnmount(() => {
      d_body_observer.value?.disconnect();
    });

    const on_is_open_changed = () => {
      update_body_observer();
    };

    const update_body_observer = () => {
      d_body_observer.value?.disconnect();
      d_body_observer.value = null;
      if (!d_is_open.value || props.is_command) {
        return;
      }
      const header_height = (<HTMLElement>header.value).offsetHeight;
      d_body_observer.value = new IntersectionObserver(
        ([entry]) => {
          d_body_is_below_header.value = entry.isIntersecting;
        },
        {
          rootMargin: `-${header_height}px 0px 0px 0px`,
        },
      );
      d_body_observer.value.observe(<HTMLElement>body.value);
    };

    const toggle_d_is_open = () => {
      const top = (<HTMLElement>result_panel.value).getBoundingClientRect().top;
      if (can_open.value) {
        d_is_open.value = !d_is_open.value;
      }
      // This prevents any open panels below this one from being pushed
      // into the top of the viewport due to the size change of the parent.
      // istanbul ignore next
      if (!d_is_open.value && top < 0) {
        void nextTick(() => {
          (<HTMLElement>result_panel.value).scrollIntoView();
        });
      }
    };

    created();

    watch(() => d_is_open.value, on_is_open_changed);

    return {
      d_is_open,
      d_body_is_below_header,
      d_body_observer,
      panel_correctness,
      panel_body_uid,
      can_open,
      on_is_open_changed,
      update_body_observer,
      toggle_d_is_open,
      header,
      body,
      result_panel,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/colors.scss" as *;

$border-radius-value: 3px;

@mixin panel_header(
  $background-color: $white-gray,
  $border-color: $white-gray,
  $is_not_available: false
) {
  font-weight: bold;

  > th,
  > td {
    background-color: $background-color;
    border-top: 1px solid $border-color;
    border-bottom: 1px solid $border-color;
  }

  > :first-child {
    border-left: 1px solid $border-color;
  }

  > :last-child {
    border-right: 1px solid $border-color;
  }

  @if $is_not_available {
    cursor: default;
  } @else {
    cursor: pointer;
    &:hover > th,
    &:hover > td {
      background-color: color.adjust($background-color, $lightness: -5%);
      border-color: color.adjust($background-color, $lightness: -10%);
    }
  }
}

@mixin panel_body($border-color: $white-gray) {
  background-color: white;
  border: 1px solid $border-color;
  border-top: none;
  border-radius: 0 0 $border-radius-value $border-radius-value;
  padding: 7px 10px;
}

// Table rows can't have margins, so this stands in for the gap between panels.
.panel::after {
  content: "";
  display: table-row;
  height: 8px;
}

.pinned {
  z-index: 2;
  position: sticky;
  top: 0;
}

.panel-header-open {
  > :first-child {
    border-top-left-radius: $border-radius-value;
  }
  > :last-child {
    border-top-right-radius: $border-radius-value;
  }
}

.panel-header-closed {
  > :first-child {
    border-radius: $border-radius-value 0 0 $border-radius-value;
  }
  > :last-child {
    border-radius: 0 $border-radius-value $border-radius-value 0;
  }
}

.toggle-button {
  background: none;
  border: none;
  padding: 0;
  cursor: inherit;
  font-family: inherit;
  font-size: inherit;
  font-weight: inherit;
  color: inherit;
  text-align: left;
  width: 100%;
  overflow-wrap: anywhere;
  user-select: text;

  &:focus-visible {
    outline: none;
  }
}

tr:has(> th > .toggle-button:focus-visible) {
  outline-style: auto;
}

.name,
.correctness,
.points {
  padding: 7px 10px;
  text-align: left;
}

.command-points {
  font-weight: normal;
}

.display-points {
  padding: 0 5px;
}

.multiple-command-panel-body {
  padding: 20px 20px 15px 20px !important;
  background: linear-gradient(
    30deg,
    color.adjust(white, $lightness: -1%),
    color.adjust(white, $lightness: -2%)
  ) !important;
}

/* ---------------- Not Available Panel ---------------- */

$not-available-color: color.adjust($white-gray, $lightness: -5%);

.not-available-panel-header {
  @include panel_header(
    $not-available-color,
    color.adjust($not-available-color, $lightness: -5%),
    true
  );
  color: $stormy-gray-dark;
}

/* ---------------- None Correct Panel ---------------- */

$none-correct-color: color.adjust($warning-red, $lightness: 20%);

.none-correct-panel-header {
  @include panel_header(
    $none-correct-color,
    color.adjust($none-correct-color, $lightness: -5%)
  );
}

.none-correct-panel-body {
  @include panel_body($none-correct-color);
}

/* ---------------- Some Correct Panel ---------------- */

$some-correct-color: color.adjust($orange, $lightness: 5%);

.some-correct-panel-header {
  @include panel_header(
    $some-correct-color,
    color.adjust($some-correct-color, $lightness: -5%)
  );
}

.some-correct-panel-body {
  @include panel_body($some-correct-color);
}

/* ---------------- All Correct Panel ---------------- */

$all-correct-color: color.adjust($light-blue, $lightness: -2%);

.all-correct-panel-header {
  @include panel_header(
    $all-correct-color,
    color.adjust($all-correct-color, $lightness: -5%)
  );
}

.all-correct-panel-body {
  @include panel_body($all-correct-color);
}

/* ---------------- Info Only Panel ---------------- */

$info-only-color: color.adjust($all-correct-color, $saturation: -50%);

.info-only-panel-header {
  @include panel_header(
    $info-only-color,
    color.adjust($info-only-color, $lightness: -5%)
  );
}

.info-only-panel-body {
  @include panel_body($info-only-color);
}
</style>
