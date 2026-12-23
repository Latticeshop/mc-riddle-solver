// 把 data/*.json 内联进 src/app.html → 生成单文件应用 dist/mc-solver.html
// 用法：node build.mjs
import { readFileSync, writeFileSync, mkdirSync, statSync, cpSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const readJson = (f) => JSON.parse(readFileSync(join(ROOT, "data", f), "utf8"));

const versions = readJson("versions.json");
const mobs = readJson("mobs.json");
const items = readJson("items.json");
const blocks = readJson("blocks.json");
const sts = readJson("sts_cards.json");

const boot = {
  versions: versions.versions,
  devIndex: versions.devIndex,
  meta: {
    baseVersion: blocks.baseVersion ?? items.baseVersion ?? mobs.baseVersion,
    generatedAt: blocks.generatedAt,
    latestVersion: versions.latest,
    sources: blocks.sources,
  },
  mobs: mobs.rows,
  items: items.rows,
  blocks: blocks.rows,
  sts: sts.rows,
  stsMeta: sts.meta || {},
};

// </script> 安全转义
const payload = JSON.stringify(boot).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

let html = readFileSync(join(ROOT, "src", "app.html"), "utf8");
if (!html.includes("__MCS_DATA__")) throw new Error("src/app.html 里找不到 __MCS_DATA__ 占位符");
html = html.replace("__MCS_DATA__", () => payload);

mkdirSync(join(ROOT, "dist"), { recursive: true });
const out = join(ROOT, "dist", "mc-solver.html");
writeFileSync(out, html, "utf8");

// GitHub Pages 从 /docs 目录发布，同步写一份，省得每次手动复制
mkdirSync(join(ROOT, "docs"), { recursive: true });
writeFileSync(join(ROOT, "docs", "index.html"), html, "utf8");
// GitHub Pages 默认会过 Jekyll；空的 .nojekyll 让它原样发布
writeFileSync(join(ROOT, "docs", ".nojekyll"), "", "utf8");

// 截图识别用的静态资源（Tesseract.js 内核 + 中英文语言包）：
// 源码放在 ocr/，构建时同步到 docs/ocr（GitHub Pages 同源加载）和 dist/ocr（本地 serve.mjs 预览）。
const ocrSrc = join(ROOT, "ocr");
if (existsSync(ocrSrc)) {
  cpSync(ocrSrc, join(ROOT, "docs", "ocr"), { recursive: true });
  cpSync(ocrSrc, join(ROOT, "dist", "ocr"), { recursive: true });
}

const kb = (statSync(out).size / 1024).toFixed(0);
console.log(`✅ dist/mc-solver.html  ${kb} KB   （同时写入 docs/index.html，供 GitHub Pages）`);
console.log(`   生物 ${boot.mobs.length} / 物品 ${boot.items.length} / 方块 ${boot.blocks.length} / 版本 ${boot.versions.length}`);
console.log(`   杀戮尖塔猜卡线索 ${boot.sts.length} 条（${boot.stsMeta.dataVersion || "?"}） / 通用版本 ${boot.versions.length}`);
