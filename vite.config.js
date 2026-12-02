import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const { PORT = "3000" } = loadEnv(mode, process.cwd(), "PORT");

  return {
    server: {
      proxy: {
        "/api": `http://localhost:${PORT}`,
      },
    },
  };
});
