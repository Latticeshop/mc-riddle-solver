// 把 reference.mjs 里的真实答案写回 data/*.json（答案即权威数据，wiki 只作参考）
// 用法：node tests/apply-answers.mjs [--dry]
//  - 同名答案后批次覆盖前批次
//  - 合并条目（台阶/剑/鱼/木头…）写到所有候选行，保证按家族检索也能命中
//  - 区间型数值（硬度 0.8～3.5）连上下限一起存进 xxxRange，前端按「上下限包含」判定
import { readFileSync, writeFileSync } from "node:fs";
import { BATCHES, parseRows } from "./reference.mjs";
import { DATA, SPECS, splitList, normVal, normCol, parseRange, YESNO, versionOf, primary, resolve, NAME_ALIAS } from "./shared.mjs";

const dry = process.argv.includes("--dry");

// ---------- 汇总答案 ----------
// 同一件物品的不同叫法（岩浆桶 / 熔岩桶）先归一，后批才能真正覆盖前批
const keyOf = (name) => NAME_ALIAS[name] ?? name;
const answerRows = { blocks: [], mobs: [], items: [] };
for (const b of BATCHES) {
  for (const row of parseRows(b.raw, b.cols, { batch: b.id })) {
    const list = answerRows[b.table];
    const i = list.findIndex((o) => keyOf(o.name) === keyOf(row.name));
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
      return [{ field: spec.key, value: arr.filter((x) => x !== spec.emptyTok).map((x) => normCol(x, spec.alias)) }];
    }
    case "str":
      return [{ field: spec.key, value: ans }];
    case "num": {
      const r = parseRange(ans);
      if (!r) return [];
      const hi = Number.isFinite(r.hi) ? r.hi : r.lo;
      const out = [{ field: spec.key, value: r.lo }];
      if (spec.rangeField) {
        // 区间答案连同上下限一起存：玩家只能用「包含该区间」的上下限来猜，前端按包含判定
        out.push({ field: spec.rangeField, value: hi === r.lo ? null : [r.lo, hi] });
      } else if (hi !== r.lo) {
        return []; // 该维度没有区间字段可存 → 交给「跳过」提示
      }
      return out;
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
      // 答案形如「自身」「泥土、自身」「胡萝卜」「多种掉落物」「无」
      //  → blockDrop（自身 / 非自身，可同时为两者）+ blockDropList（具体掉落物，不含「自身」）
      const arr = splitList(ans);
      if (!arr.length || arr.includes("无")) {
        // 答案「无」= 明确不掉落任何东西 → 空数组（区别于「还没填」的 null）
        return [{ field: "blockDrop", value: [] }, { field: "blockDropList", value: [] }];
      }
      const hasSelf = arr.includes("自身");
      const multi = arr.includes("多种掉落物");
      const others = arr.filter((x) => x !== "自身" && x !== "多种掉落物" && x !== "无").map(normVal);
      const bin = [];
      if (hasSelf) bin.push("自身");
      if (others.length || multi) bin.push("非自身");
      return [
        { field: "blockDrop", value: bin.length ? bin : null },
        // 「多种掉落物」没穷举 → 具体清单留空
        { field: "blockDropList", value: multi ? [] : others },
      ];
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
  // 掉落方式里的「容器」是独立选项（不等于获得方式里的「容器战利品」）
  ["items", "itemDrop", "容器战利品", "容器"],
  ["items", "itemDrop", "箱子掉落", "容器"],
  ["items", "itemDrop", "容器掉落", "容器"],
];
// 早期「材质+类型」拼错的中文名 → 正确名（刷怪蛋被拼成了「X鸡蛋」）
const DATA_NAME_FIX = [
  ["items", "turtle_spawn_egg", "海龟鸡蛋", "海龟刷怪蛋"],
  ["items", "copper_golem_spawn_egg", "铜鸡蛋", "铜傀儡刷怪蛋"],
  ["items", "iron_golem_spawn_egg", "铁鸡蛋", "铁傀儡刷怪蛋"],
  // 方块表里的小麦作物行（id=wheat）曾被命名成「小麦种子」，与物品同名：
  // 它的正确答案是「小麦植株」（掉落 小麦、小麦种子）
  ["blocks", "wheat", "小麦种子", "小麦植株"],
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

let nameFixed = 0;
for (const [table, id, from, to] of DATA_NAME_FIX) {
  const r = DATA[table].find((x) => x.id === id);
  if (r && r.name === from) { r.name = to; nameFixed++; }
}
if (nameFixed) changed.items["名称修正"] = nameFixed;

// 刷怪蛋整族统一叫「<生物名>刷怪蛋」（生物名取自 mobs 表），否则 87 行全叫「刷怪蛋」
// 前端列表里没法区分，也不符合「相似选项命名一致」的要求。
const mobByEn = new Map();
for (const m of DATA.mobs) if (m.enName) mobByEn.set(m.enName.trim().toLowerCase(), m.name);
let eggRenamed = 0;
for (const r of DATA.items) {
  const m = /^(.*) Spawn Egg$/i.exec((r.enName || "").trim());
  if (!m) continue;
  const species = mobByEn.get(m[1].trim().toLowerCase());
  if (!species) continue;
  const want = `${species}刷怪蛋`;
  if (r.name !== want) { r.name = want; eggRenamed++; }
}
if (eggRenamed) changed.items["刷怪蛋命名"] = eggRenamed;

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
    const cands = resolve(table, row.name);
    // 「家族」= 数据里名字不同的多条（台阶/剑/鱼…）；同名多条只是状态变体（火把/炼药锅），照常写
    const family = new Set(cands.map((c) => c.name)).size > 1;
    // 「多变种」答案（刷怪蛋 87 行 / 旗帜图案 10 行 / 矛 7 行）：整组都写，
    // 但首现版本各变体本来就不同，只写代表行。
    const targets = row.variants && cands.length ? cands : [target];
    for (const col of Object.keys(spec)) {
      if (!(col in row) || !row[col]) continue;
      const kind = spec[col].kind;
      if (family && !UNIFORM.has(kind) && !row.variants) { skipped.push(`${table}/${row.name} · ${spec[col].label}（家族聚合，逐变体不写）`); continue; }
      const edits = plan(spec[col], row[col]);
      if (!edits.length && ["num", "health", "ver", "tri"].includes(kind)) {
        skipped.push(`${table}/${row.name} · ${spec[col].label}「${row[col]}」`);
        continue;
      }
      const scope = row.variants && kind === "ver" ? [target] : targets;
      // 多变种家族的「区间型数值」（台阶 0.8~3.5、砂岩 0.8~2）只是家族粗粒度范围，
      // 不能盖掉逐变体已有的精确值 → 只补空（空白的照样补上，前端按包含判定也能命中）
      const rangeFill = kind === "num" && spec[col].rangeField
        && edits.some((e) => e.field === spec[col].rangeField && Array.isArray(e.value));
      for (const { field, value } of edits) {
        for (const t2 of scope) {
          if (rangeFill && row.variants && t2[field] != null) continue;
          const before = JSON.stringify(t2[field] ?? null);
          const after = JSON.stringify(value ?? null);
          if (before === after) continue;
          if (samples.length < 120) samples.push(`${table}/${row.name}(${t2.id}) · ${field}：${before} → ${after}`);
          t2[field] = value;
          changed[table][field] = (changed[table][field] ?? 0) + 1;
        }
      }
    }
  }
}

// ---------- 掉落物一致性修正 ----------
// 「具体掉落物」里不该出现「自身」；只要清单里有非自身的东西，二元就必须同时含「非自身」。
// 这一步对全表的行生效（也修正历史从 wiki 带进来的写法）。
let dropsFixed = 0;
for (const r of DATA.blocks) {
  const before = JSON.stringify([r.blockDrop ?? null, r.blockDropList ?? null]);
  const list = Array.isArray(r.blockDropList) ? r.blockDropList.filter((x) => x !== "自身" && x !== "无") : null;
  if (list) r.blockDropList = list;
  if (Array.isArray(r.blockDrop)) {
    const s = new Set(r.blockDrop);
    if (list && list.length) s.add("非自身");
    r.blockDrop = ["自身", "非自身"].filter((v) => s.has(v));
  }
  if (JSON.stringify([r.blockDrop ?? null, r.blockDropList ?? null]) !== before) dropsFixed++;
}
if (dropsFixed) changed.blocks["掉落物二元修正"] = dropsFixed;

// ---------- 区间字段与单值自洽 ----------
// 家族聚合算出的区间会被写到「该维度本来不一样」的变体上（磨制黑石压力板 0.5 套上家族 1.5~2）。
// 单值是该变体的真实取值，区间只作家族粗粒度提示；两者冲突时丢掉区间，免得判定自相矛盾。
const RANGE_PAIRS = [
  ["blocks", "hardness", "hardnessRange"],
  ["mobs", "height", "heightRange"],
];
for (const [table, key, rkey] of RANGE_PAIRS) {
  let n = 0;
  for (const r of DATA[table]) {
    const rg = r[rkey];
    if (!Array.isArray(rg) || rg.length !== 2) continue;
    const v = r[key];
    if (v == null) continue;
    if (v < rg[0] || v > rg[1]) { r[rkey] = null; n++; }
  }
  if (n) changed[table][`${rkey}自洽修正`] = n;
}

// ---------- 杨木家族统一首现版本 ----------
// 白杨木（poplar）是 26.3 新增的整套木质方块，wiki 历史段抓到的是错映射
// （v1.0.6 / 20100607 / rd-20090515 这类）。按你的口径：杨木* 归家族、特性一样，
// 首现版本统一取官方版本 26.3。
const POPLAR_VER = versionOf("26.3");
if (POPLAR_VER) {
  for (const table of ["items", "blocks", "mobs"]) {
    let n = 0;
    for (const r of DATA[table]) {
      if (!/(^|_)poplar(_|$)/.test(r.id || "")) continue;
      if (r.firstVersion?.id === POPLAR_VER.id) continue;
      r.firstVersion = { ...POPLAR_VER, src: "官方版本（杨木家族统一）", confidence: "official" };
      n++;
    }
    if (n) changed[table]["杨木版本统一"] = (changed[table]["杨木版本统一"] ?? 0) + n;
  }
}

// ---------- 悬挂式告示牌家族统一首现版本 ----------
// 猜谜答案（多变种）给的是家族口径：悬挂式告示牌首现 1.20（普通告示牌是 pre-alpha）。
// wiki/minecraft-data 把 22w42a 等快照记成 1.19.3，和答案不符；答案触发的写回只改代表行，
// 这里把其余非杨木变体也统一成 1.20。杨木系列是 26.3 官方新增，保留上面的 26.3。
const HANGING_SIGN_VER = versionOf("1.20");
if (HANGING_SIGN_VER) {
  let n = 0;
  for (const r of DATA.blocks) {
    if (!/_hanging_sign$/.test(r.id || "") || /^poplar_/.test(r.id || "")) continue;
    if (r.firstVersion?.id === HANGING_SIGN_VER.id) continue;
    r.firstVersion = { ...HANGING_SIGN_VER, src: "reference 答案（悬挂式告示牌家族统一）" };
    n++;
  }
  if (n) changed.blocks["悬挂式告示牌首现版本统一"] = (changed.blocks["悬挂式告示牌首现版本统一"] ?? 0) + n;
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
