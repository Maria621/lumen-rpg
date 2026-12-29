import { build } from "esbuild";
import { copyFile, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { basename } from "node:path";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
const { metafile } = await build({
  entryPoints: { game: "src/main.js", style: "style.css" },
  outdir: "dist",
  entryNames: "[name]-[hash]",
  bundle: true,
  metafile: true,
  minify: true,
  format: "esm",
  target: "es2022",
});

let page = await readFile("index.html", "utf8");
for (const output of Object.keys(metafile.outputs)) {
  const filename = basename(output);
  const legacy = filename.startsWith("game-") ? "game.js" : "style.css";
  page = page.replace('"' + legacy + '"', '"' + filename + '"');
  // Keep the first release's URLs available to cached HTML.
  await copyFile(output, "dist/" + legacy);
}
await writeFile("dist/index.html", page);
await copyFile("node_modules/three/LICENSE", "dist/THREE-LICENSE.txt");
await copyFile(
  "node_modules/@supabase/supabase-js/LICENSE",
  "dist/SUPABASE-LICENSE.txt",
);
