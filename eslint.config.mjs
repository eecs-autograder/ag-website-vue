import {
  configureVueProject,
  defineConfigWithVueTs,
  vueTsConfigs,
} from "@vue/eslint-config-typescript";
import pluginVue from "eslint-plugin-vue";
import { globalIgnores } from "eslint/config";

configureVueProject({ rootDir: import.meta.dirname });

export default defineConfigWithVueTs(
  globalIgnores(["dist/", "ag-client-typescript/", "e2e_test_stack/"]),
  pluginVue.configs["flat/essential"],
  vueTsConfigs.recommendedTypeChecked,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": "off",
      // False positives: eslint cannot see types that come from .vue files.
      "@typescript-eslint/no-unnecessary-type-assertion": "off",
      "@typescript-eslint/no-unsafe-enum-comparison": "off",
      "@typescript-eslint/no-redundant-type-constituents": "off",
      // TODO: re-enable once the legacy single-word components (modal, toggle,
      // tooltip, ...) are renamed.
      "vue/multi-word-component-names": "off",
      // Vue 3 renders <template> without a directive as an invisible element.
      "vue/no-lone-template": "error",
    },
  },
);
