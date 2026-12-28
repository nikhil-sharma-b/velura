import { defineConfig } from "vite"
import { readFile } from "node:fs/promises"

export default defineConfig({
  // The studio's own imports are written `@/…`, as tsconfig maps them.
  resolve: { tsconfigPaths: true },
  plugins: [
    {
      // The app's own addresses, for the test of what goes between them.
      name: "app-harness",
      configureServer(server) {
        server.middlewares.use((request, _response, next) => {
          const [path] = (request.url ?? "").split("?")
          if (/^\/(signin|library|d\/[^/]+)?$/.test(path!))
            request.url = "/tests/harness/app.html"
          next()
        })
      },
    },
    {
      name: "wgsl-source",
      async load(id) {
        if (id.endsWith(".wgsl"))
          return `export default ${JSON.stringify(await readFile(id, "utf8"))}`
      },
    },
  ],
})
