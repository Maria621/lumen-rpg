import { build } from "esbuild";
import { copyFile, mkdir } from "node:fs/promises";
await mkdir("dist", { recursive: true });
await build({
  entryPoints: ["src/main.js"],
  outfile: "dist/game.js",
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
});
for (const file of ["index.html", "style.css"])
  await copyFile(file, "dist/" + file);
await copyFile("node_modules/three/LICENSE", "dist/THREE-LICENSE.txt");
