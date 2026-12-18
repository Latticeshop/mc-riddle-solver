// 数据自检：字段覆盖率、锚点真值断言、分布报告、待核实清单
// 用法：node tests/verify.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (f) => JSON.parse(readFileSync(join(ROOT, "data", f), "utf8"));

const versions = readJson("versions.json");
const mobs = readJson("mobs.json").rows;
const items = readJson("items.json").rows;
const blocks = readJson("blocks.json").rows;

const verId = new Map(versions.versions.map((v) => [v.k, v.id]));
let fail = 0;
const ok = (cond, msg) => {
  if (!cond) {
    fail++;
    console.log(`  ❌ ${msg}`);
  } else console.log(`  ✅ ${msg}`);
};

console.log("\n=== 1. 版本表 ===");
console.log(`  版本数 ${versions.count}，最新 ${versions.latest}`);
const kOf = (id) => versions.versions.find((v) => v.id === id)?.k;
// 主键唯一：三张表内部 id 不能重复（前端按 id 定位，外部引用会串行）
for (const [rows, label] of [[mobs, "生物"], [items, "物品"], [blocks, "方块"]]) {
  const ids = rows.map((r) => r.id);
  const dup = [...new Set(ids.filter((v, i) => ids.indexOf(v) !== i))];
  ok(dup.length === 0, `${label} id 唯一（重复 ${dup.length ? dup.join("、") : "无"}）`);
}
// 区间字段必须含住自己的单值：家族聚合的粗粒度区间会被套到取值不同的变体上
const rangeBad = [];
for (const [rows, key, rkey, label] of [
  [blocks, "hardness", "hardnessRange", "方块硬度"],
  [mobs, "height", "heightRange", "生物高度"],
]) {
  for (const r of rows) {
    const rg = r[rkey];
    if (!Array.isArray(rg) || rg.length !== 2) continue;
    const v = r[key];
    if (v == null) continue;
    if (v < rg[0] || v > rg[1]) rangeBad.push(`${label} ${r.name}：${v} ∉ ${rg.join("~")}`);
  }
}
ok(rangeBad.length === 0, `区间字段含住单值（异常 ${rangeBad.length} 条${rangeBad.length ? "：" + rangeBad.slice(0, 5).join("；") : ""}）`);
ok(versions.count > 150, "版本数量 > 150");
ok(kOf("1.21.9") < kOf("1.21.10"), "1.21.9 早于 1.21.10");
ok(kOf("1.21.10") < kOf("26.1"), "1.21.10 早于 26.1");
ok(kOf("26.1") < kOf("26.2"), "26.1 早于 26.2");
ok(kOf("Alpha v1.0.1") < kOf("Beta 1.0"), "Alpha 早于 Beta");
ok(kOf("Beta 1.8") < kOf("1.0.0"), "Beta 1.8 早于 1.0.0");
ok(versions.versions[0].id === "pre-alpha", "第一项是 pre-alpha");

console.log("\n=== 2. 方块 ===");
const b = (id) => blocks.find((x) => x.id === id);
ok(b("stone")?.hardness === 1.5, `石头硬度 1.5（实际 ${b("stone")?.hardness}）`);
ok(b("obsidian")?.hardness === 50, `黑曜石硬度 50（实际 ${b("obsidian")?.hardness}）`);
ok(b("bedrock")?.hardness === -1, `基岩硬度 -1（实际 ${b("bedrock")?.hardness}）`);
ok(b("stone")?.tool.includes("镐"), `石头工具含镐（实际 ${b("stone")?.tool}）`);
ok(b("glowstone")?.luminance === "yes", `萤石发光（实际 ${b("glowstone")?.luminance}）`);
ok(b("glass")?.transparency === "yes", `玻璃透明（实际 ${b("glass")?.transparency}）`);
ok(b("stone")?.fullBlock === "yes", `石头是完整方块（实际 ${b("stone")?.fullBlock}）`);
// 台阶有「双层」状态（完整立方体）→ 部分；楼梯任何状态都不是完整立方体 → 否
ok(b("oak_slab")?.fullBlock === "partial", `橡木台阶是「部分」完整方块（实际 ${b("oak_slab")?.fullBlock}）`);
ok(b("oak_stairs")?.fullBlock === "no", `橡木楼梯不是完整方块（实际 ${b("oak_stairs")?.fullBlock}）`);
ok(b("stone")?.firstVersion?.k === 0, `石头首现 pre-alpha（实际 ${b("stone")?.firstVersion?.id}）`);
ok(b("obsidian")?.creativeCategory?.length > 0, "黑曜石有创造分类");

// 悬挂式告示牌是独立家族，和普通告示牌不同：获取方式含考古、不含自然生成，首现 1.20
const hangingSigns = blocks.filter((x) => /_hanging_sign$/.test(x.id || ""));
const normalSigns = blocks.filter(
  (x) => /_(wall_)?sign$/.test(x.id || "") && !/_hanging_sign$/.test(x.id || "")
);
ok(hangingSigns.length === 26, `悬挂式告示牌 26 个变体（实际 ${hangingSigns.length}）`);
ok(
  hangingSigns.every((x) => x.obtain?.join() === "考古,合成,容器战利品"),
  "悬挂式告示牌获取方式 = 考古、合成、容器战利品（不含自然生成）"
);
ok(
  hangingSigns.filter((x) => !/^poplar_/.test(x.id)).every((x) => x.firstVersion?.id === "1.20"),
  "悬挂式告示牌（非杨木变体）首现 1.20"
);
ok(
  hangingSigns.filter((x) => /^poplar_/.test(x.id)).every((x) => x.firstVersion?.id === "26.3"),
  "杨木悬挂式告示牌保留官方首现 26.3"
);
ok(
  normalSigns.length === 26 &&
    normalSigns.every((x) => x.obtain?.includes("自然生成") && !x.obtain.includes("考古")),
  `普通告示牌 26 个变体仍是 合成、容器战利品、自然生成（没有考古）`
);
ok(b("oak_sign")?.firstVersion?.id === "pre-alpha", `橡木告示牌首现 pre-alpha（实际 ${b("oak_sign")?.firstVersion?.id}）`);

// 掉落物：blockDrop 是「自身 / 非自身」的集合（可以两者都有），blockDropList 只放具体掉落物名
const byName = (n) => blocks.find((x) => x.name === n);
const grass = byName("草方块");
ok(
  Array.isArray(grass?.blockDrop) && grass.blockDrop.includes("自身") && grass.blockDrop.includes("非自身"),
  `草方块掉落物同时含 自身+非自身（实际 ${JSON.stringify(grass?.blockDrop)}）`
);
ok(
  Array.isArray(grass?.blockDropList) && grass.blockDropList.join() === "泥土",
  `草方块具体掉落物 = 泥土（实际 ${JSON.stringify(grass?.blockDropList)}）`
);
ok(byName("玻璃")?.blockDropList?.length === 0, "玻璃的具体掉落物为空（只掉自身）");
ok(byName("胡萝卜")?.blockDrop?.join() === "非自身", `胡萝卜只掉非自身（实际 ${JSON.stringify(byName("胡萝卜")?.blockDrop)}）`);
ok(byName("胡萝卜")?.blockDropList?.join() === "胡萝卜", "胡萝卜具体掉落物 = 胡萝卜");
ok(byName("刷怪笼")?.blockDrop?.length === 0, "刷怪笼明确不掉落（blockDrop 为空数组，不是未知的 null）");
const dirtyList = blocks.filter((r) => Array.isArray(r.blockDropList) && r.blockDropList.some((x) => x === "自身" || x === "无"));
ok(dirtyList.length === 0, `全表具体掉落物里没有「自身/无」（异常 ${dirtyList.length} 条${dirtyList.length ? "：" + dirtyList.slice(0, 5).map((r) => r.name).join("、") : ""}）`);
const badBin = blocks.filter(
  (r) => Array.isArray(r.blockDropList) && r.blockDropList.length && !(Array.isArray(r.blockDrop) && r.blockDrop.includes("非自身"))
);
ok(badBin.length === 0, `有具体掉落物的行都带「非自身」标记（异常 ${badBin.length} 条）`);

console.log("\n=== 3. 物品 ===");
const it = (id) => items.find((x) => x.id === id);
ok(it("ender_pearl")?.stackSize === 16, `末影珍珠堆叠 16（实际 ${it("ender_pearl")?.stackSize}）`);
ok(it("diamond_sword")?.stackSize === 1, `钻石剑堆叠 1（实际 ${it("diamond_sword")?.stackSize}）`);
ok(it("diamond_sword")?.stackSize === 1 && it("ender_pearl")?.stackSize === 16, `非方块物品堆叠：钻石剑 1 / 末影珍珠 16`);
// 物品库已剔除可放置成方块的方块物品（石头、活塞…），这三题答案各自独立
ok(!it("stone") && !it("sticky_piston"), "物品库里没有方块物品（石头/粘性活塞已剔除）");
ok(it("diamond_sword")?.craft?.includes("工作台"), `钻石剑工作台合成（实际 ${it("diamond_sword")?.craft}）`);
ok(it("iron_ingot")?.craft?.some((x) => ["熔炉", "高炉"].includes(x)), `铁锭可熔炼/高炉（实际 ${it("iron_ingot")?.craft}）`);
ok(it("apple")?.renewable === "yes", `苹果可再生（实际 ${it("apple")?.renewable}）`);
ok(it("diamond")?.usage?.includes("信标"), `钻石可用于信标（实际 ${it("diamond")?.usage}）`);
ok(it("apple")?.firstVersion?.k != null,
  `苹果首现版本已解析（实际 ${it("apple")?.firstVersion?.id}）`);
ok(it("diamond_sword")?.firstVersion?.k != null, "钻石剑首现版本已解析");

console.log("\n=== 4. 生物 ===");
const mb = (n) => mobs.find((x) => x.name === n);
ok(mb("僵尸")?.health === 20, `僵尸生命值 20（实际 ${mb("僵尸")?.health}）`);
// 羊驼：以真实答案为准（第 7 批）——生命值 22、行为只有「中立」
ok(mb("羊驼")?.health === 22 && mb("羊驼")?.healthRange == null,
  `羊驼生命值 22（实际 ${mb("羊驼")?.health} / 范围 ${JSON.stringify(mb("羊驼")?.healthRange)}）`);
ok(mb("熊猫")?.health === 10 && Array.isArray(mb("熊猫")?.healthRange)
  && mb("熊猫").healthRange[0] === 10 && mb("熊猫").healthRange[1] === 20,
  `熊猫生命值是区间 10~20（实际 ${mb("熊猫")?.health} / 范围 ${JSON.stringify(mb("熊猫")?.healthRange)}）`);
ok(mb("羊驼")?.behavior?.length === 1 && mb("羊驼")?.behavior?.[0] === "中立",
  `羊驼只有中立（实际 ${JSON.stringify(mb("羊驼")?.behavior)}）`);
ok(mb("僵尸")?.behavior?.length === 1 && mb("僵尸")?.behavior?.[0] === "敌对",
  `僵尸只有敌对（实际 ${JSON.stringify(mb("僵尸")?.behavior)}）`);
ok(mb("末影龙")?.behavior?.includes("敌对"), "末影龙敌对");
ok(mb("村民")?.behavior?.includes("被动"), "村民被动");
ok(mb("僵尸")?.category?.includes("亡灵"), `僵尸分类含亡灵（实际 ${JSON.stringify(mb("僵尸")?.category)}）`);
ok(mb("僵尸")?.height === 1.95, `僵尸高度 1.95（实际 ${mb("僵尸")?.height}）`);
ok(mb("羊驼")?.height === 1.87, `羊驼高度 1.87（实际 ${mb("羊驼")?.height}）`);
ok(mb("苦力怕")?.firstVersion?.k != null, "苦力怕首现版本已解析");

console.log("\n=== 5. 词表一致性（与答案口径对齐） ===");
const allVals = (rows, key) => {
  const s = new Set();
  for (const r of rows) {
    const v = r[key];
    if (v == null) continue;
    for (const x of Array.isArray(v) ? v : [v]) s.add(x);
  }
  return s;
};
const legacy = ["食物与饮料", "红石相关方块", "箱子掉落", "烧炼", "工作台（无序）", "高炉", "烟熏炉"];
const leftovers = [];
for (const [rows, keys, label] of [
  [blocks, ["renewable", "tool", "creativeCategory", "obtain", "blockDrop", "blockDropList"], "方块"],
  [items, ["renewable", "inventoryCategory", "craft", "obtain", "usage", "itemDrop"], "物品"],
  [mobs, ["behavior", "spawn", "category"], "生物"],
]) {
  for (const key of keys) {
    for (const v of allVals(rows, key)) if (legacy.includes(v)) leftovers.push(`${label}.${key}=${v}`);
  }
}
ok(!leftovers.length, `旧口径已清（${leftovers.slice(0, 5).join("、") || "无残留"}）`);
ok(new Set(allVals(mobs, "spawn")).size >= 8, `生物生成方式词表 ${new Set(allVals(mobs, "spawn")).size} 种`);

// 名字即检索键：同一个名字对应两行不同的东西 = 前端分不清（蛋糕/花盆/炼药锅是同一物品的方块形态，放行）
const NAME_COLLIDE_OK = new Set(["蛋糕", "花盆", "炼药锅"]);
for (const [rows, label] of [
  [blocks, "方块"],
  [mobs, "生物"],
  [items, "物品"],
]) {
  const by = new Map();
  for (const r of rows) {
    if (!by.has(r.name)) by.set(r.name, new Set());
    by.get(r.name).add((r.enName || "").toLowerCase());
  }
  const bad = [...by].filter(([k, s]) => s.size > 1 && !NAME_COLLIDE_OK.has(k)).map(([k, s]) => `${k}(${s.size})`);
  ok(!bad.length, `${label}名唯一（同名不同物 ${bad.length} 组：${bad.slice(0, 6).join("、") || "无"}）`);
}

console.log("\n=== 6. 字段覆盖率 ===");
const cov = (rows, key, label, f) => {
  const n = rows.filter((r) => f(r[key])).length;
  console.log(`  ${label.padEnd(14)} ${String(n).padStart(5)} / ${rows.length}  (${((n / rows.length) * 100).toFixed(1)}%)`);
  return n / rows.length;
};
cov(mobs, "health", "生物生命值", (v) => v != null);
cov(mobs, "behavior", "生物行为", (v) => Array.isArray(v) && v.length);
cov(mobs, "spawn", "生物生成方式", (v) => Array.isArray(v) && v.length);
cov(mobs, "category", "生物分类", (v) => Array.isArray(v) && v.length);
cov(mobs, "height", "生物高度", (v) => v != null);
cov(mobs, "firstVersion", "生物首现版本", (v) => v?.k != null);
cov(items, "inventoryCategory", "物品库存类别", (v) => Array.isArray(v) && v.length);
cov(items, "obtain", "物品获得方式", (v) => Array.isArray(v) && v.length);
cov(items, "usage", "物品用途", (v) => Array.isArray(v) && v.length);
cov(items, "itemDrop", "物品掉落方式", (v) => Array.isArray(v) && v.length);
cov(items, "firstVersion", "物品首现版本", (v) => v?.k != null);
cov(blocks, "creativeCategory", "方块创造分类", (v) => Array.isArray(v) && v.length);
cov(blocks, "obtain", "方块获取方式", (v) => Array.isArray(v) && v.length);
cov(blocks, "blockDropList", "方块掉落清单", (v) => Array.isArray(v) && v.length);
cov(blocks, "firstVersion", "方块首现版本", (v) => v?.k != null);

console.log("\n=== 7. 分布报告 ===");
const dist = (rows, key, label) => {
  const m = {};
  for (const r of rows) {
    const v = r[key];
    for (const x of Array.isArray(v) ? v : [v ?? "(空)"]) m[x] = (m[x] ?? 0) + 1;
  }
  const s = Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join("  ");
  console.log(`  ${label}: ${s}`);
};
dist(mobs, "behavior", "生物行为");
dist(mobs, "spawn", "生物生成方式");
dist(mobs, "category", "生物分类");
dist(items, "stackSize", "物品堆叠");
dist(items, "rarity", "物品稀有度");
dist(items, "inventoryCategory", "物品库存类别");
dist(items, "craft", "物品合成方式");
dist(blocks, "creativeCategory", "方块创造分类");
dist(blocks, "tool", "方块工具");

console.log("\n=== 8. 待核实清单（前 20 条） ===");
const pending = [
  ...mobs.filter((m) => m.firstVersion?.k == null).map((m) => `生物 ${m.name}：首现版本缺失`),
  ...items.filter((m) => m.firstVersion?.k == null).slice(0, 10).map((m) => `物品 ${m.name}：首现版本缺失`),
  ...blocks.filter((m) => m.firstVersion?.k == null).slice(0, 10).map((m) => `方块 ${m.name}：首现版本缺失`),
];
const pendingCount =
  mobs.filter((m) => m.firstVersion?.k == null).length +
  items.filter((m) => m.firstVersion?.k == null).length +
  blocks.filter((m) => m.firstVersion?.k == null).length;
console.log(`  合计待补首现版本：${pendingCount} 条`);
for (const p of pending.slice(0, 20)) console.log("  · " + p);

console.log(fail ? `\n❌ ${fail} 项断言失败\n` : "\n✅ 全部断言通过\n");
process.exit(fail ? 1 : 0);
