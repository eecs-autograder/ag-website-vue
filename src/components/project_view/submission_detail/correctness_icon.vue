<template>
  <div id="correctness-icon">
    <div
      v-if="correctness_level === CorrectnessLevel.all_correct"
      class="correctness-level all-correct"
    >
      <i class="fas fa-check" role="img" aria-label="Correct"></i>
    </div>
    <div
      v-else-if="correctness_level === CorrectnessLevel.some_correct"
      class="correctness-level some-correct"
    >
      <i class="fas fa-times" role="img" aria-label="Partially correct"></i>
    </div>
    <div
      v-else-if="correctness_level === CorrectnessLevel.none_correct"
      class="correctness-level none-correct"
    >
      <i class="fas fa-times" role="img" aria-label="Incorrect"></i>
    </div>
    <div
      v-else-if="correctness_level === CorrectnessLevel.info_only"
      class="correctness-level info-only"
    >
    </div>
    <div v-else class="correctness-level not-available"> </div>
  </div>
</template>

<script lang="ts">
import { CorrectnessLevel } from "@/components/project_view/submission_detail/correctness";
import { defineComponent } from "vue";

export default defineComponent({
  name: "CorrectnessIcon",
  props: {
    correctness_level: {
      type: String,
      required: true,
    },
  },
  setup() {
    return {
      CorrectnessLevel,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;

#correctness-icon {
  padding: 0 5px;
  display: inline-block;
}

.correctness-level {
  display: inline-block;
}
</style>
