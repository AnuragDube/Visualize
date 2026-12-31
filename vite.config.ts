import { defineConfig, loadEnv, type Connect } from "vite";
import handler from "./api/ask.js";
function register(server: {
  middlewares: Connect.Server;
  config: { mode: string };
}) {
  const env = loadEnv(
    server.config?.mode ?? "development",
    process.cwd(),
    "GROQ_",
  );
  for (const name of ["GROQ_API_KEY", "GROQ_MODEL"])
    if (env[name]) process.env[name] = env[name];
  server.middlewares.use("/api/ask", handler);
}
export default defineConfig({
  base: "./",
  publicDir: "public",
  plugins: [
    {
      name: "local-groq",
      configureServer: register,
      configurePreviewServer: register,
    },
    {
      name: "sample",
      apply: "build",
      async buildStart() {
        const { readFileSync } = await import("node:fs");
        if (this.meta.watchMode === false)
          this.emitFile({
            type: "asset",
            fileName: "filings.json",
            source: readFileSync("filings.json"),
          });
      },
    },
  ],
});
