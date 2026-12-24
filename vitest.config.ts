import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@/generated": `${import.meta.dirname}/generated`, "@": `${import.meta.dirname}/src` } },
});
