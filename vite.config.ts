import { defineConfig } from "vite";

// Keep the renderer cacheable across changes to the story, interface and model.
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith("/three.core.js")) return "three-core";
          if (id.endsWith("/three.module.js")) return "three-renderer";
        },
      },
    },
  },
});
