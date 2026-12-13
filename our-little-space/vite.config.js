import { defineConfig } from "vite";

// Konfigurasi Vite. Peringatan "use client" dari library animasi disembunyikan
// karena tidak berpengaruh untuk website ini.
export default defineConfig({
  build: {
    rollupOptions: {
      onwarn(warning, warn) {
        if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
        warn(warning);
      },
    },
  },
});
