<template>
  <div id="superuser-dashboard">
    <sandbox-images></sandbox-images>
  </div>
</template>

<script lang="ts">
import { GlobalData } from "@/app.vue";
import SandboxImages from "@/components/sandbox_images/sandbox_images.vue";
import { use_title } from "@/composables/use_title";
import { inject, defineComponent } from "vue";

export default defineComponent({
  name: "SuperuserDashboardView",
  components: {
    SandboxImages,
  },
  setup() {
    use_title(() => "Superuser Dashboard | Autograder.io");
    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const created = () => {
      return d_globals.set_current_course(null);
    };

    created();

    return {
      d_globals,
    };
  },
});
</script>
