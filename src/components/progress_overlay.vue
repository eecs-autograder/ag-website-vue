<template>
  <div class="progress-overlay" role="status">
    <i
      v-if="progress === null"
      class="fa fa-spinner fa-pulse"
      role="img"
      aria-label="Loading"
    ></i>
    <progress-bar v-else class="progress" :progress="progress"></progress-bar>
  </div>
</template>

<script lang="ts">
import ProgressBar from "@/components/progress_bar.vue";
import { PropType, defineComponent } from "vue";

export default defineComponent({
  name: "ProgressOverlay",
  components: {
    ProgressBar,
  },
  props: {
    progress: {
      type: Number as PropType<number | null>,
      default: null,
    },
  },
});
</script>

<style lang="scss" scoped>
.progress-overlay {
  z-index: 15;
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;

  cursor: default;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: rgba(0, 0, 0, 0.5);

  .fa-spinner {
    color: white;
    font-size: 3.125rem;
  }

  .progress {
    background-color: white;
    width: 75%;
    border: none;
  }
}
</style>
