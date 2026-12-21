<template>
  <div id="button-demo">
    <div class="button-box">
      <Toggle v-model="buttons_disabled">
        <template #on>
          <div>
            <p> Disable Buttons </p>
          </div>
        </template>
        <template #off>
          <div>
            <p> Enable Buttons </p>
          </div>
        </template>
      </Toggle>
    </div>

    <div class="button-box">
      <button class="blue-button" :disabled="buttons_disabled"> Submit </button>
    </div>

    <div class="button-box">
      <button class="teal-button" :disabled="buttons_disabled">
        Create Group
      </button>
    </div>

    <div class="button-box">
      <button class="green-button" :disabled="buttons_disabled">
        Save Files
      </button>
    </div>

    <div class="button-box">
      <button class="red-button" :disabled="buttons_disabled">
        Delete
        <span class="trash-can fas fa-trash" aria-hidden="true"></span>
      </button>
    </div>

    <div class="button-box">
      <button class="gray-button" :disabled="buttons_disabled">
        Choose Files
      </button>
    </div>

    <div class="button-box">
      <button class="orange-button" :disabled="buttons_disabled">
        Cancel
      </button>
    </div>

    <div class="button-box">
      <button class="purple-button" :disabled="buttons_disabled"> Go! </button>
    </div>

    <div class="button-box">
      <button class="periwinkle-button" :disabled="buttons_disabled">
        Update
      </button>
    </div>

    <div class="button-box">
      <button class="light-gray-button" :disabled="buttons_disabled">
        Remove
      </button>
    </div>

    <div class="button-box">
      <button class="white-button" :disabled="buttons_disabled">
        Find File
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import Toggle from "@/components/toggle.vue";
import { ref, defineComponent } from "vue";

export default defineComponent({
  name: "ButtonDemo",
  components: {
    Toggle,
  },
  setup() {
    const buttons_disabled = ref(false);

    return {
      buttons_disabled,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;
@use "@/styles/button_styles.scss" as *;

.trash-can {
  margin: 0 0 0 5px;
}

#button-demo {
  padding: 0 20px;
}

.button-box {
  margin: 25px 0;
}
</style>
