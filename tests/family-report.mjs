// 盘点：每条「（多变种）」答案在数据里命中多少行
import { BATCHES, parseRows } from "./reference.mjs";
import { resolve, NAME_ALIAS } from "./shared.mjs";

const keyOf = (n) => NAME_ALIAS[n] ?? n;
const ans = { blocks: [], mobs: [], items: [] };
for (const b of BATCHES) {
  for (const r of parseRows(b.raw, b.cols, { batch: b.id })) {
    const list = ans[b.table];
    const i = list.findIndex((o) => keyOf(o.name) === keyOf(r.name));
    if (i < 0) list.push(r); else list[i] = r;
  }
}

const rows = [];
for (const table of ["blocks", "mobs", "items"]) {
  for (const a of ans[table]) {
    if (!a.variants) continue;
    const c = resolve(table, a.name);
    rows.push({ table, name: a.name, n: c.length, sample: c.slice(0, 3).map((r) => r.name).join("、") });
  }
}
rows.sort((x, y) => x.n - y.n);
console.log(`共 ${rows.length} 条（多变种）答案\n`);
for (const r of rows) {
  const flag = r.n === 0 ? "❌ 无数据" : r.n === 1 ? "· 仅 1 行" : "   ";
  console.log(`${flag}\t${r.table}\t${r.name}\t${r.n} 行\t${r.sample}`);
}
const zero = rows.filter((r) => r.n === 0);
const one = rows.filter((r) => r.n === 1);
console.log(`\n汇总：整族已覆盖 ${rows.filter((r) => r.n > 1).length} 条 · 单行 ${one.length} 条（${one.map((r) => r.name).join("、") || "无"}） · 无数据 ${zero.length} 条`);
