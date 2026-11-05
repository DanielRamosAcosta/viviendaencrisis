import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/server.ts"],
  format: ["esm"],
  target: "node24",
  platform: "node",
  outDir: "dist",
  clean: true,
  sourcemap: true,
  // bundle workspace packages (source-only TS), keep npm deps external
  noExternal: [/^@viviendaencrisis\//],
});
