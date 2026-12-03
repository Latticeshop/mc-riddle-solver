// 用 reference.mjs 的真实答案校准 data/*.json：逐维度比对，给出「一致 / 不符 / 待补」三类结果
// 用法：node tests/calibrate.mjs [--verbose]
//
// 设计要点：
//  1) 11 个批次全部参与（列定义见 reference.mjs 的 BATCHES，避免列错位）
//  2) 同名答案后批次覆盖前批次（后批次视为修正），差异记入「答案冲突」供人工确认
//  3) 数据为 null / 空数组 = 还没填 → 记「待补」，不算不符
//  4) 合并条目（台阶/剑/鱼/木头…）任一候选行对得上即算对；比较实现见 shared.mjs
import { BATCHES, parseRows } from "./reference.mjs";
import { SPECS, compare, resolve, NAME_ALIAS } from "./shared.mjs";

const verbose = process.argv.includes("--verbose");
/** 答案名归一：同一件物品的不同叫法（岩浆桶 → 熔岩桶）要算同一条，后批才能覆盖前批 */
const keyOf = (name) => NAME_ALIAS[name] ?? name;

// ---------- 汇总答案（后批次覆盖前批次） ----------
const answerRows = { blocks: [], mobs: [], items: [] };
const conflicts = [];
for (const b of BATCHES) {
  for (const row of parseRows(b.raw, b.cols, { batch: b.id })) {
    const list = answerRows[b.table];
    const i = list.findIndex((o) => keyOf(o.name) === keyOf(row.name));
    if (i < 0) { list.push(row); continue; }
    const old = list[i];
    const diff = Object.keys(row).filter((k) => k !== "batch" && row[k] !== old[k]);
    if (diff.length) conflicts.push({ table: b.table, name: row.name, from: old.batch, to: b.id, cols: diff });
    list[i] = row;
  }
}

// ---------- 逐表比对 ----------
const stat = {};
for (const table of ["blocks", "mobs", "items"]) {
  stat[table] = { rows: answerRows[table].length, ok: 0, bad: 0, todo: 0, soft: 0, granularity: 0, badByField: {}, todoByField: {}, badList: [], softList: [], granularityList: [], missing: [] };
  for (const row of answerRows[table]) {
    const cands = resolve(table, row.name);
    const s = stat[table];
    if (!cands.length) { s.missing.push(row.name); continue; }
    for (const col of Object.keys(SPECS[table])) {
      if (!(col in row)) continue; // 该批次没有这一列
      const spec = SPECS[table][col];
      const r = compare(cands, spec, row[col]);
      // 合并条目 + 逐变体维度（三态/数值/版本）：答案按家族给、数据按变体存，天然对不上，单独归类
      const family = new Set(cands.map((c) => c.name)).size > 1;
      if (r.st === "bad" && family && ["tri", "num", "health", "ver"].includes(spec.kind)) {
        s.granularity++;
        s.granularityList.push({ name: row.name, field: spec.label, ref: row[col], mine: r.mine });
        continue;
      }
      s[r.st]++;
      if (r.st === "bad") {
        s.badByField[spec.label] = (s.badByField[spec.label] ?? 0) + 1;
        s.badList.push({ name: row.name, field: spec.label, ref: row[col], mine: r.mine, note: r.note });
      } else if (r.st === "todo") {
        s.todoByField[spec.label] = (s.todoByField[spec.label] ?? 0) + 1;
      } else if (r.st === "soft") {
        s.softList.push({ name: row.name, field: spec.label, ref: row[col], mine: r.mine });
      }
    }
  }
}

// ---------- 输出 ----------
const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : "-");
console.log(`\n=== 校准：真实答案 ${BATCHES.length} 批 vs data/*.json ===`);
for (const table of ["blocks", "mobs", "items"]) {
  const s = stat[table];
  const total = s.ok + s.bad + s.todo;
  console.log(`\n[${table}] 答案 ${s.rows} 条 · 比对 ${total} 项 → 一致 ${s.ok} · 不符 ${s.bad} · 待补 ${s.todo} · 补丁号 ${s.soft} · 家族粒度 ${s.granularity}（一致率 ${pct(s.ok, s.ok + s.bad)}）`);
  if (s.missing.length) console.log(`   ⚠ 数据里找不到：${s.missing.join("、")}`);
  if (verbose && s.granularityList.length) {
    for (const m of s.granularityList) console.log(`   ≈ ${m.name} · ${m.field}：答案「${m.ref}」我这边「${m.mine}」（家族聚合 vs 逐变体，无法一一对应）`);
  }
  const bads = Object.entries(s.badByField).sort((a, b) => b[1] - a[1]);
  if (bads.length) console.log(`   不符维度：${bads.map(([k, v]) => `${k} ${v}`).join(" · ")}`);
  const todos = Object.entries(s.todoByField).sort((a, b) => b[1] - a[1]);
  if (todos.length) console.log(`   待补维度：${todos.map(([k, v]) => `${k} ${v}`).join(" · ")}`);
  const show = verbose ? s.badList : s.badList.slice(0, 12);
  for (const m of show) console.log(`   ✗ ${m.name} · ${m.field}：答案「${m.ref}」我这边「${m.mine}」${m.note ? `（${m.note}）` : ""}`);
  if (!verbose && s.badList.length > show.length) console.log(`   …… 其余 ${s.badList.length - show.length} 项用 --verbose 查看`);
  if (verbose && s.softList.length) for (const m of s.softList) console.log(`   ~ ${m.name} · ${m.field}：答案「${m.ref}」我这边「${m.mine}」（补丁号差异）`);
}

if (conflicts.length) {
  console.log(`\n答案冲突 ${conflicts.length} 处（已按后批次为准，请确认哪个是最终口径）：`);
  for (const c of conflicts) console.log(`   ${c.table}/${c.name}：${c.from} → ${c.to}（${c.cols.join("、")}）`);
}

const agg = ["blocks", "mobs", "items"].reduce((a, t) => ({
  ok: a.ok + stat[t].ok, bad: a.bad + stat[t].bad, todo: a.todo + stat[t].todo, soft: a.soft + stat[t].soft,
}), { ok: 0, bad: 0, todo: 0, soft: 0 });
console.log(`\n合计：一致 ${agg.ok} · 不符 ${agg.bad} · 待补 ${agg.todo} · 补丁号 ${agg.soft}（一致率 ${pct(agg.ok, agg.ok + agg.bad)}）\n`);