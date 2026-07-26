import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@opspulse/prisma-client": path.resolve(__dirname, "./node_modules/@opspulse/prisma-client"),
    },
  },
});
