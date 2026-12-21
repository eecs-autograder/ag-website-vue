import vue from "@vitejs/plugin-vue";
import path from "path";
import { defineConfig } from "vitest/config";

const DJANGO_URL = "http://django:8000";

export default defineConfig({
  resolve: {
    alias: {
      // IMPORTANT: Keep these up to date with the paths
      // in tsconfig.json.
      "@/tests": path.resolve(import.meta.dirname, "tests"),
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  plugins: [vue()],
  build: { sourcemap: true },
  css: {
    preprocessorOptions: {
      // TODO: Remove once we've migrated from @import to @use.
      scss: { silenceDeprecations: ["import"] },
    },
  },
  server: {
    // Listen on all interfaces so that the dev server is reachable from outside
    // of its Docker container.
    host: true,
    port: 8080,
    strictPort: true,
    allowedHosts: true,
    // Compile the app when the server starts, so that the first page load is fast.
    warmup: { clientFiles: ["./src/main.ts", "./src/app.vue"] },
    proxy: {
      "/api": DJANGO_URL,
      "/static": DJANGO_URL,
      "/__debug__/": DJANGO_URL,
    },
  },
  test: {
    include: ["tests/**/test_*.ts"],
    exclude: ["tests/e2e"],
    globals: true,
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    restoreMocks: true,
  },
});
