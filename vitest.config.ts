import { join } from "node:path"
import { defineConfig } from "vitest/config"
import unimport from "unimport/unplugin"
import { projectDir } from "./shared/dir"

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    server: {
      deps: { inline: ["vite-plugin-with-nitro"] },
    },
    include: ["server/**/*.test.ts", "shared/**/*.test.ts", "src/**/*.test.ts", "test/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@shared": join(projectDir, "shared"),
      "#": join(projectDir, "server"),
      "virtual:pwa-register": join(projectDir, "test/fixtures/pwa-register.ts"),
      "#newsnow-site": join(projectDir, "test/fixtures/agent-config.ts"),
    },
  },
  plugins: [
    // https://github.com/unjs/nitro/blob/v2/src/core/config/resolvers/imports.ts
    unimport.vite({
      imports: [],
      presets: [
        {
          package: "h3",
          ignore: [/^[A-Z]/, r => r === "use"],
        },
      ],
      dirs: ["server/utils", "shared"],
      // dts: false,
    }),
  ],
})
