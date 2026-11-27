// 派生方块（台阶/楼梯/墙/栅栏/门/活板门/按钮/压力板/地毯/玻璃板）从「基方块」继承维度，
// 只填空，不覆盖已有值（答案口径永远优先）。
// 依据：这些派生物的硬度/工具/可燃/堆叠数/创造分类与基方块一致（wiki 每个变体页面同值）。
// 「完整方块」按形状定：台阶=部分，其余派生=否；「透明性」沿用基方块。
// 用法：node tests/inherit-blocks.mjs [--dry]
import { readFileSync, writeFileSync } from "node:fs";

const DRY = process.argv.includes("--dry");
const P = "./data/blocks.json";
const d = JSON.parse(readFileSync(P, "utf8"));
const byId = new Map(d.rows.map((r) => [r.id, r]));

// 后缀 → 该形状的「完整方块」取值
const SHAPE = {
  _stairs: "no",
  _slab: "partial",
  _wall: "no",
  _fence_gate: "no",
  _fence: "no",
  _door: "no",
  _trapdoor: "no",
  _button: "no",
  _pressure_plate: "no",
  _carpet: "no",
  _pane: "no",
};
// 基方块名对不上时的补丁（材质名和方块 id 不同）
const BASE_FIX = {
  iron: "iron_block",
  quartz: "quartz_block",
  purpur: "purpur_block",
  light_weighted: "gold_block", // 测重压力板（金）
  heavy_weighted: "iron_block", // 测重压力板（铁）
  petrified_oak: "oak_planks",
};
const findBase = (id, suf) => {
  const head = id.slice(0, -suf.length);
  if (BASE_FIX[head] && byId.has(BASE_FIX[head])) return byId.get(BASE_FIX[head]);
  if (suf === "_carpet" && byId.has(`${head}_wool`)) return byId.get(`${head}_wool`);
  for (const cand of [head, `${head}_block`, `${head}_planks`, `${head}s`, `${head}_wool`, `${head}_terracotta`, `${head}_concrete`]) {
    if (byId.has(cand)) return byId.get(cand);
  }
  if (suf === "_pressure_plate" && head.endsWith("_weighted")) return byId.get(`${head.replace(/_weighted$/, "")}_block`) ?? null;
  return null;
};

const FIELDS = ["hardness", "hardnessRange", "tool", "luminance", "renewable", "stackSize", "creativeCategory", "material", "resistance"];
const changed = {};
const bump = (k) => (changed[k] = (changed[k] ?? 0) + 1);
let touchedRows = 0;
const samples = [];

for (const r of d.rows) {
  const suf = Object.keys(SHAPE).find((s) => r.id.endsWith(s));
  if (!suf) continue;
  const base = findBase(r.id, suf);
  if (!base) continue;
  let touched = false;
  const set = (f, v) => {
    if (r[f] != null || v == null) return;
    r[f] = v;
    bump(f);
    touched = true;
  };
  for (const f of FIELDS) set(f, base[f]);
  set("transparency", base.transparency);
  set("fullBlock", SHAPE[suf]);
  if (r.obtain == null) set("obtain", ["合成"]);
  if (touched) {
    r.valueSrc = `inherit: ${base.id}`;
    touchedRows++;
    if (samples.length < 10) samples.push(`${r.name} ← ${base.name}`);
  }
}

if (!DRY) writeFileSync(P, JSON.stringify(d, null, "\t") + "\n");
console.log(`[blocks] ${DRY ? "（预览）" : ""}从基方块继承：${touchedRows} 行`);
console.log("  字段：", JSON.stringify(changed));
console.log("  示例：", samples.join(" ｜ "));
const left = d.rows.filter((r) => r.hardness == null).length;
console.log(`  仍缺硬度的方块：${left} 条`);
