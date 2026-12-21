<template>
  <div
    class="ag-test-command panel level-2"
    :class="{
      active:
        active_ag_test_command !== null &&
        active_ag_test_command.pk === ag_test_command.pk,
    }"
  >
    <button
      type="button"
      class="panel-toggle"
      @click="$emit('update_active_item', ag_test_command)"
    >
      <div class="text">{{ ag_test_command.name }}</div>
    </button>
    <div class="icons">
      <i class="icon handle fas fa-arrows-alt" aria-hidden="true"></i>
      <MoveButtons
        :index="index"
        :count="command_count"
        @move_up="$emit('move_up')"
        @move_down="$emit('move_down')"
      />
    </div>
  </div>
</template>

<script lang="ts">
import { AGTestCommand } from "ag-client-typescript";
import MoveButtons from "@/components/MoveButtons.vue";
import { PropType, defineComponent } from "vue";

export default defineComponent({
  name: "AGTestCommandPanel",
  components: {
    MoveButtons,
  },
  props: {
    ag_test_command: {
      type: Object as PropType<AGTestCommand>,
      required: true,
    },
    active_ag_test_command: {
      type: Object as PropType<AGTestCommand | null>,
      default: null,
    },
    index: {
      type: Number,
      required: true,
    },
    command_count: {
      type: Number,
      required: true,
    },
  },
  emits: ["update_active_item", "move_up", "move_down"],
});
</script>

<style lang="scss" scoped>
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/list_panels.scss" as *;
@use "./ag_tests.scss" as *;

@include list-panels($indentation: $panel-indentation);

* {
  box-sizing: border-box;
}

.panel-toggle {
  background: none;
  border: none;
  padding: 0;
  flex: 1;
  min-width: 0;
  text-align: left;
  cursor: pointer;
  color: inherit;
  font-size: inherit;
  font-family: inherit;
  display: flex;
  align-items: center;
}

.handle {
  cursor: grabbing;
}
</style>
