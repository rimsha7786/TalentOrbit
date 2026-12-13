import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// In development, any request starting with /api is forwarded to the Express server,
// so the browser only talks to one address and no CORS setup is needed.
// The backend address can be changed in client/.env (see .env.example).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        "/api": env.VITE_API_PROXY_TARGET || "http://localhost:4000",
      },
    },
  };
});
