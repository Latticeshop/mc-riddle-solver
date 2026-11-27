// 把 reference.mjs 里的真实答案写回 data/*.json（答案即权威数据，wiki 只作参考）
// 用法：node tests/apply-answers.mjs [--dry]
//  - 同名答案后批次覆盖前批次
//  - 合并条目（台阶/剑/鱼/木头…）写到所有候选行，保证按家族检索也能命中
//  - 区间型数值（硬度 0.8～3.5）无法存单个值 → 跳过并提示
import { readFileSync, writeFileSync } from "node:fs";
import { BATCHES, parseRows } from "./reference.mjs";
import { DATA, SPECS, splitList, normVal, parseRange, YESNO, versionOf, primary, resolve } from "./shared.mjs";

const dry = process.argv.includes("--dry");

// ---------- 汇总答案 ----------
const answerRows = { blocks: [], mobs: [], items: [] };
for (const b of BATCHES) {
  for (const row of parseRows(b.raw, b.cols, { batch: b.id })) {
    const list = answerRows[b.table];
    const i = list.findIndex((o) => o.name === row.name);
    if (i < 0) list.push(row); else list[i] = row;
  }
}

/** 答案单元格 → [{field, value}]（一个单元格可能写多个字段，如掉落物） */
function plan(spec, answer) {
  const ans = String(answer ?? "").trim();
  if (!ans) return [];
  switch (spec.kind) {
    case "tri": {
      const v = YESNO[ans];
      return v ? [{ field: spec.key, value: v }] : [];
    }
    case "set": {
      const arr = splitList(ans).filter((x) => x && x !== "多种掉落物");
      return [{ field: spec.key, value: arr.filter((x) => x !== spec.emptyTok).map(normVal) }];
    }
    case "str":
      return [{ field: spec.key, value: ans }];
    case "num": {
      const r = parseRange(ans);
      if (!r) return [];
      if (r.hi !== r.lo && Number.isFinite(r.hi)) return []; // 区间答案存不了单值
      return [{ field: spec.key, value: r.lo }];
    }
    case "health": {
      const r = parseRange(ans);
      if (!r) return [];
      const hi = Number.isFinite(r.hi) ? r.hi : r.lo;
      return [
        { field: "health", value: r.lo },
        { field: "healthRange", value: hi === r.lo ? null : [r.lo, hi] },
      ];
    }
    case "drops": {
      const arr = splitList(ans);
      if (!arr.length || arr.includes("无")) {
        return [{ field: "blockDrop", value: null }, { field: "blockDropList", value: [] }];
      }
      const out = [{ field: "blockDrop", value: arr.includes("自身") ? ["自身"] : ["非自身"] }];
      // 「多种掉落物」没穷举 → 只写二元，具体清单留空
      if (!arr.includes("多种掉落物")) out.push({ field: "blockDropList", value: [...new Set(arr.map(normVal))] });
      return out;
    }
    case "ver": {
      const v = versionOf(ans);
      return v ? [{ field: "firstVersion", value: v }] : [];
    }
    default:
      return [];
  }
}

// ---------- 词表归一并写回 ----------
// 数据里的历史写法统一成答案口径（前端选项、校对口径都以此为准）
const DATA_VOCAB = [
  ["items", "craft", "工作台（无序）", "工作台"],
  ["items", "craft", "工作台(无序)", "工作台"],
  ["items", "craft", "高炉", "熔炉"],
  ["items", "craft", "烟熏炉", "熔炉"],
];
// ---------- 写回 ----------
// 集合型维度（分类/获取方式/合成方式/掉落…）对家族是通用的，可以写到代表行；
// 三态/数值/版本这类逐变体本来就不一样的维度，聚合答案（台阶/剑/鱼…）不写，
// 以免把「树脂砖台阶」的首现版本改成 pre-alpha。
const UNIFORM = new Set(["set", "str", "drops"]);
const changed = { blocks: {}, mobs: {}, items: {} };
const samples = [];
const skipped = [];

for (const [table, field, from, to] of DATA_VOCAB) {
  let n = 0;
  for (const r of DATA[table]) {
    if (!Array.isArray(r[field])) continue;
    if (!r[field].includes(from)) continue;
    r[field] = [...new Set(r[field].map((x) => (x === from ? to : x)))];
    n++;
  }
  if (n) changed[table][`${field}词表归一`] = n;
}

// 每张表各自的「有专属答案」条目名，泛化答案（花/台阶/剑…）写到别的行上
const own = {};
for (const table of ["blocks", "mobs", "items"]) own[table] = new Set(answerRows[table].map((r) => r.name));

for (const table of ["blocks", "mobs", "items"]) {
  const spec = SPECS[table];
  for (const row of answerRows[table]) {
    const avoid = new Set(own[table]);
    avoid.delete(row.name); // 自己的行当然可以写，排除的是「别人也有专属答案」的行
    const target = primary(table, row.name, row, avoid);
    if (!target) { skipped.push(`${table}/${row.name}（数据里没有）`); continue; }
    // 「家族」= 数据里名字不同的多条（台阶/剑/鱼…）；同名多条只是状态变体（火把/炼药锅），照常写
    const family = new Set(resolve(table, row.name).map((c) => c.name)).size > 1;
    for (const col of Object.keys(spec)) {
      if (!(col in row) || !row[col]) continue;
      const kind = spec[col].kind;
      if (family && !UNIFORM.has(kind)) { skipped.push(`${table}/${row.name} · ${spec[col].label}（家族聚合，逐变体不写）`); continue; }
      const edits = plan(spec[col], row[col]);
      if (!edits.length && ["num", "health", "ver", "tri"].includes(kind)) {
        skipped.push(`${table}/${row.name} · ${spec[col].label}「${row[col]}」`);
        continue;
      }
      for (const { field, value } of edits) {
        const before = JSON.stringify(target[field] ?? null);
        const after = JSON.stringify(value ?? null);
        if (before === after) continue;
        if (samples.length < 120) samples.push(`${table}/${row.name}(${target.id}) · ${field}：${before} → ${after}`);
        target[field] = value;
        changed[table][field] = (changed[table][field] ?? 0) + 1;
      }
    }
  }
}

// 写盘：保留原文件顶层结构，只替换 rows（与原文件一致：tab 缩进、无尾换行）
for (const table of ["blocks", "mobs", "items"]) {
  const n = Object.values(changed[table]).reduce((a, b) => a + b, 0);
  if (!n || dry) continue;
  const file = new URL(`../data/${table}.json`, import.meta.url);
  const original = JSON.parse(readFileSync(file, "utf8"));
  original.rows = DATA[table];
  writeFileSync(file, JSON.stringify(original, null, "\t"), "utf8");
}

// ---------- 报告 ----------
for (const table of ["blocks", "mobs", "items"]) {
  const entries = Object.entries(changed[table]).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((a, [, v]) => a + v, 0);
  console.log(`[${table}] 改动 ${total} 处${entries.length ? "：" + entries.map(([k, v]) => `${k} ${v}`).join(" · ") : ""}`);
}
if (skipped.length) console.log(`\n跳过 ${skipped.length} 处（无法用单值表示）：\n  ${skipped.join("\n  ")}`);
if (dry) {
  console.log(`\n--dry 预览（未写盘），前 ${samples.length} 处改动：\n  ${samples.join("\n  ")}`);
} else {
  console.log(`\n已写回 data/*.json。下一步：node tests/calibrate.mjs 复查 → node build.mjs 重建 dist`);
}