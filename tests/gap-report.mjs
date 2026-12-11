// 缺维度清单（v2）
//  - 「无」不算缺：多选维度里空数组 [] = 答案「无」（数据里明确写了无）
//  - 多变种家族折叠成一条：陶片(23) 算一项，玩家给一条答案就覆盖全族
//  - 顺手查「家族内数据是否一致」（物品的非版本维度本该完全一样）
// 用法：node tests/gap-report.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DATA, NAME_GROUP } from "./shared.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// 这些维度的「空数组」= 答案「无」，属于有数据
const WU_OK = new Set([
  "mobs.category",
  "items.craft",
  "items.itemDrop",
  "items.inventoryCategory",
  "blocks.blockDrop",
  "blocks.creativeCategory",
]);

// [字段, 界面维度名, 自定义"已填"判定]
const SPEC = {
  mobs: [
    ["health", "生命值", (r) => r.health != null || Array.isArray(r.healthRange)],
    ["behavior", "行为"],
    ["spawn", "生成方式"],
    ["category", "分类"],
    ["height", "高度", (r) => r.height != null || Array.isArray(r.heightRange)],
    ["firstVersion", "初始版本"],
  ],
  items: [
    ["renewable", "可再生性"],
    ["stackSize", "堆叠数量"],
    ["rarity", "稀有度"],
    ["obtain", "获得方式"],
    ["usage", "用途"],
    ["inventoryCategory", "库存类别"],
    ["craft", "合成方式"],
    ["itemDrop", "掉落方式"],
    ["firstVersion", "初始版本"],
  ],
  blocks: [
    ["renewable", "可再生性"],
    ["tool", "工具"],
    ["luminance", "发光性"],
    ["fullBlock", "完整方块"],
    ["blockDrop", "掉落物"],
    ["hardness", "硬度", (r) => r.hardness != null || Array.isArray(r.hardnessRange)],
    ["transparency", "透明性"],
    ["creativeCategory", "创造模式分类"],
    ["obtain", "获取方式"],
    ["firstVersion", "初始版本"],
  ],
};

const NAME = { mobs: "生物", items: "物品", blocks: "方块" };
const filled = (table, spec, r) => {
  const [key, , has] = spec;
  if (has) return has(r);
  const v = r[key];
  if (v == null) return false;
  if (!Array.isArray(v)) return true;
  if (v.length) return true;
  return WU_OK.has(`${table}.${key}`);
};

// 家族归属：按 NAME_GROUP 的先后顺序取第一个命中的（同一行只算一个家族）
const FAMILY = {};
for (const [fam, pred] of Object.entries(NAME_GROUP)) {
  FAMILY[fam] = pred;
}
const familyOf = (table, row) => {
  for (const [fam, pred] of Object.entries(FAMILY)) {
    try { if (pred(row)) return fam; } catch { /* 谓词只对某些表有效 */ }
  }
  return null;
};

const md = [
  "# 缺维度清单",
  "",
  "由 `node tests/gap-report.mjs` 生成。",
  "",
  "- **缺** = 这一格没有任何数据（界面填了这个维度，这些条目筛不掉、会保留标黄排在后面）。",
  "- 多选维度里空数组 `[]` 表示答案就是「无」，算**有数据**，不计入缺失。",
  "- 多变种家族折叠成一条（`陶片(23)` = 23 个变体算一项，给一条答案就覆盖全族）。",
  "",
];
let out = "";

for (const table of ["mobs", "items", "blocks"]) {
  const rows = DATA[table];
  const dims = SPEC[table];
  out += `\n=== ${NAME[table]}（${rows.length} 条）===\n`;
  md.push(`## ${NAME[table]}（${rows.length} 条）`, "", "| 维度 | 缺（条） | 折叠后 | 覆盖率 |", "|---|---|---|---|");

  const missByDim = new Map();
  for (const spec of dims) {
    const miss = rows.filter((r) => !filled(table, spec, r));
    missByDim.set(spec[1], miss);
    const pct = (((rows.length - miss.length) / rows.length) * 100).toFixed(1);
    // 折叠：家族只算一条
    const fam = new Map();
    let solo = 0;
    for (const r of miss) {
      const f = familyOf(table, r);
      if (f) fam.set(f, (fam.get(f) ?? 0) + 1);
      else solo++;
    }
    const folded = fam.size + solo;
    out += `  ${spec[1].padEnd(8)} 缺 ${String(miss.length).padStart(5)} / ${rows.length}　折叠后 ${String(folded).padStart(4)}　覆盖 ${pct}%\n`;
    md.push(`| ${spec[1]} | ${miss.length} | ${folded} | ${pct}% |`);
  }

  const bare = rows
    .map((r) => ({ r, m: dims.filter((d) => !filled(table, d, r)).map((d) => d[1]) }))
    .filter((x) => x.m.length)
    .sort((a, b) => b.m.length - a.m.length);

  out += `  缺 ≥1 维：${bare.length} 条\n`;
  const worst = bare.slice(0, 12);
  if (worst.length) out += `  缺得最多的：${worst.map((x) => `${x.r.name || x.r.id}(${x.m.length})`).join("、")}\n`;

  md.push("", `缺 ≥1 维：**${bare.length}** 条`, "");
  for (const spec of dims) {
    const label = spec[1];
    const miss = missByDim.get(label);
    if (!miss.length) continue;
    // 先按家族折叠，剩下的单独列
    const fam = new Map();
    const solo = [];
    for (const r of miss) {
      const f = familyOf(table, r);
      if (f) fam.set(f, (fam.get(f) ?? []).concat([r.name || r.id]));
      else solo.push(r.name || r.id);
    }
    const parts = [];
    for (const [f, names] of fam) {
      parts.push(names.length > 1 ? `${f}(${names.length})` : names[0]);
    }
    md.push(`### ${NAME[table]} · 缺「${label}」（${miss.length} 条 / 折叠后 ${parts.length + solo.length} 项）`, "",
      [...parts, ...solo].join("、"), "");
  }
  md.push("");
}

// ---------- 家族内数据是否一致（物品的非版本维度本该完全一样） ----------
out += "\n=== 家族内数据不一致（物品）===\n";
md.push("## 家族内数据不一致（物品）", "",
  "同一家族的所有变体，除「初始版本」外每一项都该一样；下面这些不一致 = 有人只填了部分变体。", "");
let bad = 0;
const byFam = new Map();
for (const row of DATA.items) {
  const f = familyOf("items", row);
  if (!f) continue;
  (byFam.get(f) ?? byFam.set(f, []).get(f)).push(row);
}
for (const [f, rows] of byFam) {
  if (rows.length < 2) continue;
  const keys = ["renewable", "stackSize", "rarity", "obtain", "usage", "inventoryCategory", "craft", "itemDrop"];
  const diffs = keys.filter((k) => new Set(rows.map((r) => JSON.stringify(r[k] ?? null))).size > 1);
  if (!diffs.length) continue;
  bad++;
  out += `  ${f}（${rows.length} 个变体）不一致：${diffs.join(" / ")}\n`;
  md.push(`- **${f}**（${rows.length} 个变体）不一致：${diffs.join(" / ")}`);
}
out += `  共 ${bad} 个家族不一致\n`;
md.push("", `共 ${bad} 个家族不一致`, "");

console.log(out);
mkdirSync(join(ROOT, "docs"), { recursive: true });
writeFileSync(join(ROOT, "docs", "缺维度清单.md"), md.join("\n"), "utf8");
console.log("完整清单已写到 docs/缺维度清单.md");