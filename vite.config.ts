import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  publicDir: "public",
  plugins: [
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
