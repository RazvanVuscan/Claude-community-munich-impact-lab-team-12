import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tests run the domain and the seed data in Node. Screens are checked in the browser.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
