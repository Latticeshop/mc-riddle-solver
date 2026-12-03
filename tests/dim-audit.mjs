// 审计：data/*.json 里出现的多选值，是否都能在 src/app.html 的 DIMS.opts 里选到
// 用法：node tests/dim-audit.mjs [--verbose]
import { readFileSync } from "node:fs";

const html = readFileSync("src/app.html", "utf8");
const start = html.indexOf("const DIMS = {");
if (start < 0) throw new Error("没找到 DIMS");
let depth = 0, end = -1;
for (let i = html.indexOf("{", start); i < html.length; i++) {
  const c = html[i];
  if (c === "{") depth++;
  else if (c === "}") { depth--; if (depth === 0) { end = i + 1; break; } }
}
const src = html.slice(start + "const DIMS = ".length, end);
const DIMS = new Function("return " + src + ";")();

const DATA = {
  mobs: JSON.parse(readFileSync("data/mobs.json", "utf8")).rows,
  items: JSON.parse(readFileSync("data/items.json", "utf8")).rows,
  blocks: JSON.parse(readFileSync("data/blocks.json", "utf8")).rows,
};

const verbose = process.argv.includes("--verbose");
let problems = 0;
for (const tab of Object.keys(DIMS)) {
  console.log(`\n=== ${tab} ===`);
  for (const d of DIMS[tab]) {
    if (d.type !== "multi" || !d.opts) continue;
    const opts = new Set(d.opts);
    const seen = new Map();
    for (const row of DATA[tab] || []) {
      const v = row[d.key];
      if (!Array.isArray(v)) continue;
      for (const x of v) {
        if (x == null || x === "") continue;
        const label = d.map ? (d.map[x] ?? x) : String(x);
        if (!opts.has(label)) seen.set(label, (seen.get(label) ?? 0) + 1);
      }
    }
    if (!seen.size) { if (verbose) console.log(`  ok ${d.label}（${d.opts.length} 个选项）`); continue; }
    problems += seen.size;
    console.log(`  X ${d.label}：缺 ${seen.size} 个 → ${[...seen].map(([k, v]) => `${k}(${v})`).join("、")}`);
  }
}
console.log(problems ? `\n共 ${problems} 个词缺界面选项` : "\n所有数据值都能在界面里选到");
