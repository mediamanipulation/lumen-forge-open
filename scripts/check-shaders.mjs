// Compiles every effect's fragment shader (plus the vertex shader) with
// glslangValidator, the Khronos reference compiler for GLSL ES 3.00.
// Usage: npm run check:shaders   (needs glslangValidator on PATH)
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = await build({
  stdin: {
    contents: `
      import { EFFECT_LIST } from "./src/effects/index.ts";
      import { buildFragment, VERT } from "./src/engine/glsl.ts";
      export const shaders = [["vertex", "vert", VERT], ...EFFECT_LIST.map(e => [e.id, "frag", buildFragment(e)])];
    `,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  format: "esm",
  platform: "node",
  write: false,
});
const { shaders } = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));

const dir = mkdtempSync(join(tmpdir(), "lumen-shaders-"));
let failed = 0;
for (const [name, stage, src] of shaders) {
  const file = join(dir, `${name}.${stage}`);
  writeFileSync(file, src);
  try {
    execFileSync("glslangValidator", [file], { stdio: "pipe" });
    console.log(`ok    ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${name}\n${e.stdout?.toString() ?? e.message}`);
  }
}
process.exit(failed ? 1 : 0);
