// 从构建产物里抠出 matchNum / matchVer，直接在 node 里跑「开区间」用例
// 语义：区间是开区间（端点不算命中）；「数据本身是区间」的格子端点算在内：
// 查询包住数据整段命中，查询落在答案区间内也命中（如熊猫 10~20 查 12~15 命中）。
import { readFileSync } from "node:fs";

const html = readFileSync("./dist/mc-solver.html", "utf8");
const grab = (name, kind = "function") => {
  const i = html.indexOf((kind === "function" ? "function " : "const " + name + " = ") + name.replace(/^const /, ""));
  if (i < 0) throw new Error("产物里没找到 " + name);
  const end = html.indexOf("\n  }", i) + 4;
  return html.slice(i, end);
};
const matchNum = new Function(grab("matchNum") + "; return matchNum;")();
const matchVer = new Function(grab("matchVer") + "; return matchVer;")();
// matchMulti 用到 rowArray，一起抠出来注入
const raStart = html.indexOf("const rowArray = (row, d) =>");
const raEndMark = "return v;\n  };";
const raEnd = html.indexOf(raEndMark, raStart) + raEndMark.length;
const rowArray = new Function(html.slice(raStart, raEnd) + "\n  return rowArray;")();
const matchMulti = new Function("rowArray", grab("matchMulti") + "; return matchMulti;")(rowArray);

const versions = JSON.parse(readFileSync("./data/versions.json", "utf8"));
const kOf = (id) => versions.versions.find((v) => v.id === id)?.k;
const items = JSON.parse(readFileSync("./data/items.json", "utf8")).rows;
const blocks = JSON.parse(readFileSync("./data/blocks.json", "utf8")).rows;

let pass = 0, fail = 0;
const check = (name, got, want) => {
  if (got === want) pass++;
  else { fail++; console.log(`❌ ${name}：期望 ${want}，得到 ${got}`); }
};

const spec = { key: "hardness", rangeKey: "hardnessRange" };
const numCases = [
  // 单值数据：开区间，端点不算命中
  ["单值落在开区间内", { mode: "range", lo: 1, hi: 2 }, { hardness: 1.5 }, true],
  ["单值正好等于下限（排除）", { mode: "range", lo: 1.5, hi: 2 }, { hardness: 1.5 }, false],
  ["单值正好等于上限（排除）", { mode: "range", lo: 1, hi: 1.5 }, { hardness: 1.5 }, false],
  ["单值落在区间外", { mode: "range", lo: 2, hi: 3 }, { hardness: 1.5 }, false],
  ["只给下限、值更大", { mode: "range", lo: 1, hi: null }, { hardness: 1.5 }, true],
  ["只给下限、值正好等于（排除）", { mode: "range", lo: 1.5, hi: null }, { hardness: 1.5 }, false],
  ["只给上限、值更小", { mode: "range", lo: null, hi: 2 }, { hardness: 1.5 }, true],
  ["只给上限、值正好等于（排除）", { mode: "range", lo: null, hi: 1.5 }, { hardness: 1.5 }, false],
  // 区间数据：包含整段（旧口径）或查询区间落在答案区间内，端点算在内
  ["区间数据被包住", { mode: "range", lo: 0.5, hi: 4 }, { hardness: 1.5, hardnessRange: [0.8, 3.5] }, true],
  ["区间数据正好上下限相等（算命中）", { mode: "range", lo: 0.8, hi: 3.5 }, { hardness: 1.5, hardnessRange: [0.8, 3.5] }, true],
  ["查询区间落在答案区间内（算命中）", { mode: "range", lo: 1, hi: 3 }, { hardness: 1.5, hardnessRange: [0.8, 3.5] }, true],
  ["区间数据与查询部分重叠但不包含", { mode: "range", lo: 3, hi: 5 }, { hardness: 1.5, hardnessRange: [0.8, 3.5] }, false],
  // 精确值
  ["精确值命中单值", { mode: "exact", v: 1.5 }, { hardness: 1.5 }, true],
  ["精确值落在区间内", { mode: "exact", v: 2 }, { hardness: 1.5, hardnessRange: [0.8, 3.5] }, true],
  ["精确值落在区间外", { mode: "exact", v: 5 }, { hardness: 1.5, hardnessRange: [0.8, 3.5] }, false],
];
for (const [name, c, row, want] of numCases) check(name, matchNum(c, row, spec).ok, want);

// 熊猫生命值 10~20（healthRange）：精确值落入区间命中；查询区间落在答案区间内也命中
const healthSpec = { key: "health", rangeKey: "healthRange" };
for (const [name, c, row, want] of [
  ["熊猫生命值 10~20：精确值 12 命中", { mode: "exact", v: 12 }, { health: 10, healthRange: [10, 20] }, true],
  ["熊猫生命值 10~20：区间 12~15 命中", { mode: "range", lo: 12, hi: 15 }, { health: 10, healthRange: [10, 20] }, true],
  ["熊猫生命值 10~20：区间 15~25 不命中", { mode: "range", lo: 15, hi: 25 }, { health: 10, healthRange: [10, 20] }, false],
]) check(name, matchNum(c, row, healthSpec).ok, want);

// 缺失维度：保留，标记 missing
check("缺失维度标记", matchNum({ mode: "range", lo: 0, hi: 1 }, { hardness: null }, spec).missing, true);

// 版本开区间：用户报的场景 Beta 1.8 ~ 1.20 不应包含「首现正好 Beta 1.8」的条目
const lo = kOf("Beta 1.8"), hi = kOf("1.20");
const firstVer = (name) => items.find((r) => r.name === name)?.firstVersion;
check("下限/上限版本都能取到", Number.isFinite(lo) && Number.isFinite(hi), true);
const melon = firstVer("西瓜片"), beef = firstVer("生牛肉");
console.log(`  参考：西瓜片=${melon?.id}（k=${melon?.k}） 生牛肉=${beef?.id}（k=${beef?.k}） 区间=${lo}~${hi}`);
check("西瓜片不在 Beta 1.8~1.20 开区间内", matchVer({ mode: "range", lo, hi }, { firstVersion: melon }).ok, false);
check("生牛肉不在 Beta 1.8~1.20 开区间内", matchVer({ mode: "range", lo, hi }, { firstVersion: beef }).ok, false);
check("端点 Beta 1.8 本身不算命中", matchVer({ mode: "range", lo, hi }, { firstVersion: { k: lo } }).ok, false);
check("端点 1.20 本身不算命中", matchVer({ mode: "range", lo, hi }, { firstVersion: { k: hi } }).ok, false);
check("区间内的版本算命中", matchVer({ mode: "range", lo, hi }, { firstVersion: { k: lo + 1 } }).ok, true);
check("精确版本仍然相等即命中", matchVer({ mode: "exact", v: lo }, { firstVersion: { k: lo } }).ok, true);
check("版本缺失标记 missing", matchVer({ mode: "range", lo, hi }, { firstVersion: {} }).missing, true);

// 全表体检：区间外一条都不许漏进来（区间数据：数据整段在查询内，或查询落在答案区间内）
const inside = blocks.filter((r) => matchNum({ mode: "range", lo: 1, hi: 3 }, r, spec).ok);
const bad = inside.filter((r) => {
  if (!Array.isArray(r.hardnessRange)) return !(r.hardness > 1 && r.hardness < 3);
  const a = r.hardnessRange[0], b = r.hardnessRange[1];
  const containsData = a >= 1 - 1e-9 && b <= 3 + 1e-9;
  const insideData = 1 >= a - 1e-9 && 3 <= b + 1e-9;
  return !(containsData || insideData);
});
check(`方块硬度 1~3 开区间结果全合规（${inside.length} 条）`, bad.length, 0);

// 三态多选：排除（红标签）不许包含
const mSpec = { key: "behavior" };
const mobRow = (arr) => ({ behavior: arr });
check("只排除敌对：敌对生物不命中", matchMulti({ values: [], ex: ["敌对"] }, mobRow(["敌对"]), mSpec).ok, false);
check("只排除敌对：被动生物命中", matchMulti({ values: [], ex: ["敌对"] }, mobRow(["被动"]), mSpec).ok, true);
check("只排除敌对：被动+敌对不命中", matchMulti({ values: [], ex: ["敌对"] }, mobRow(["被动", "敌对"]), mSpec).ok, false);
check("选中被动且排除敌对：中立生物被排除项拦下", matchMulti({ values: ["被动"], ex: ["敌对"] }, mobRow(["中立"]), mSpec).ok, false);
check("选中被动且排除敌对：纯被动命中", matchMulti({ values: ["被动"], ex: ["敌对"] }, mobRow(["被动"]), mSpec).ok, true);
check("排除优先于包含（同一标签既选又排 → 排除）", matchMulti({ values: ["被动"], ex: ["被动"] }, mobRow(["被动"]), mSpec).ok, false);
check("全空=未填（skip）", matchMulti({ values: [], ex: [] }, mobRow(["被动"]), mSpec).skip, true);
check("数据缺失仍标 missing", matchMulti({ values: [], ex: ["敌对"] }, { behavior: null }, mSpec).missing, true);

console.log(fail === 0 ? `\n✅ 区间判定 ${pass}/${pass + fail} 用例通过` : `\n❌ ${fail} 项不符`);
process.exit(fail === 0 ? 0 : 1);
