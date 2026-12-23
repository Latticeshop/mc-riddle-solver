// 杀戮尖塔猜谜解析器：数据完整性 + 同名跨代并集档案 + 线索比较/费用近似/版本黄色 +
// 三态选项（含「无」）+ 彩格自动勾/叉选 + 7/8 列识图推演 的离线自检。
// 用法：node tests/sts-check.mjs
import { readFileSync } from "node:fs";
import { STS_REFERENCE } from "./sts-reference.mjs";

let pass = 0, fail = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass++; else { fail++; console.log(`❌ ${name}：期望 ${JSON.stringify(want)}，得到 ${JSON.stringify(got)}`); }
};
const ok = (name, cond, detail = "") => { if (cond) pass++; else { fail++; console.log(`❌ ${name}${detail ? "：" + detail : ""}`); } };
const sorted = a => [...(a || [])].sort();
const sameSet = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const subsetOf = (a, b) => (a || []).every(x => (b || []).includes(x));

// ---------- 1. 数据自检 ----------
const data = JSON.parse(readFileSync("data/sts_cards.json", "utf8"));
const rows = data.rows;
const meta = data.meta, stats = meta.stats;
ok("总条数与统计一致（并集档案 1040 条）", rows.length === stats.total && rows.length >= 1040, `${rows.length}`);
ok("一代/二代线索数不少于当前快照", stats.byVersion["1代"] >= 432 && stats.byVersion["2代"] >= 829, JSON.stringify(stats.byVersion));
ok("不含疯狂科学及其组合", !rows.some(r => /疯狂科学|MAD_SCIENCE/i.test(r.name + " " + r.sourceIds.join(" "))));
ok("id 与显示名唯一（同名跨代已并成一张档案）", new Set(rows.map(r => r.id)).size === rows.length && new Set(rows.map(r => r.name)).size === rows.length);
ok("状态词/其他效果只来自实际回题（稀疏，当前 67/67）", rows.filter(r => r.status != null).length === stats.withStatus && rows.filter(r => r.other != null).length === stats.withOther && stats.withStatus >= 67 && stats.withOther >= 67, `${stats.withStatus}/${stats.withOther}`);
ok("归属有「状态」「事件」「衍生」，稀有度有「状态」「事件」", stats.owners.includes("状态") && stats.owners.includes("事件") && stats.owners.includes("衍生") && stats.rarities.includes("状态") && stats.rarities.includes("事件"));
ok("自身词条/状态词/其他效果有「无」", stats.keywordOpts.includes("无") && stats.statusOpts.includes("无") && stats.otherOpts.includes("无"));
ok("新状态词已收录", ["力量", "失去力量", "虚弱", "敏捷", "中毒", "易伤", "活力", "失去集中", "集中"].every(x => stats.statusOpts.includes(x)), JSON.stringify(stats.statusOpts));
ok("新效果标签已收录", ["可以丢弃卡牌", "可以添加重放", "可以保留格挡", "可以保留卡牌", "可以消耗卡牌", "可以增加卡牌", "可以增加格挡", "多段攻击", "群攻", "可以减少卡牌费用", "可以增加伤害", "与受到伤害有关", "铸剑", "与失去生命有关", "可以升级卡牌", "可以复制卡牌", "会减少能量获取"].every(x => stats.otherOpts.includes(x)), JSON.stringify(stats.otherOpts));
ok("关键字仍用「不能打出」且含「奇巧」", stats.keywordOpts.includes("不能打出") && stats.keywordOpts.includes("奇巧") && !stats.keywordOpts.includes("不能被打出"));
ok("费用包含辉星组合", stats.byCost["1能量+2辉星"] >= 1 && stats.byCost["0能量+X辉星"] === 1);
for (const r of rows) {
  if (!r.baseName || !Array.isArray(r.owners) || !r.owners.length || !Array.isArray(r.versions) || !r.versions.length) { fail++; console.log("❌ 行字段缺失", r.id); break; }
  if (!["base", "plus", "merged"].includes(r.upgradeState)) { fail++; console.log("❌ upgradeState", r.id); break; }
  const suffix = r.upgradeState === "plus" ? "+" : r.upgradeState === "merged" ? "(+)" : "";
  if (r.name !== r.baseName + suffix) { fail++; console.log("❌ 名称标记", r.id, r.name); break; }
  for (const k of ["costs", "types", "rarities"]) if (!Array.isArray(r[k]) || !r[k].length) { fail++; console.log("❌ 多值字段", r.id, k); break; }
  if (r.costs.length !== (r.costSpecs || []).length) { fail++; console.log("❌ costSpecs 长度", r.id); break; }
  if (r.status != null && (!Array.isArray(r.status) || r.status.some(x => !stats.statusOpts.includes(x)))) { fail++; console.log("❌ status 越界", r.id); break; }
  if (r.other != null && (!Array.isArray(r.other) || r.other.some(x => !stats.otherOpts.includes(x)))) { fail++; console.log("❌ other 越界", r.id); break; }
}
const one = name => rows.filter(r => r.name === name);
const only = name => { const a = one(name); if (a.length !== 1) throw new Error(`期望唯一档案 ${name}，实际 ${a.length}`); return a[0]; };

// 同名跨代并集档案（本次修复重点）
const plan = only("计划妥当");
ok("计划妥当：费用 1/2、稀有度 稀有/罕见、版本两代、其他效果可保留卡牌", sameSet(plan.costs, ["1", "2"]) && sameSet(plan.rarities, ["稀有", "罕见"]) && sameSet(plan.types, ["能力"]) && sameSet(plan.owners, ["静默猎手"]) && sameSet(plan.keywords, []) && sameSet(plan.status, []) && sameSet(plan.versions, ["1代", "2代"]) && sameSet(plan.other, ["可以保留卡牌"]) && plan.upgradeState === "base");
const planPlus = only("计划妥当+");
ok("计划妥当+：升级费用 1，其余并集保持", sameSet(planPlus.costs, ["1"]) && sameSet(planPlus.rarities, ["稀有", "罕见"]) && sameSet(planPlus.versions, ["1代", "2代"]) && planPlus.upgradeState === "plus");
const reflex = only("本能反应(+)");
ok("本能反应(+)：跨代并成一条，费用 3/不能打出、词条 不能打出/奇巧", reflex.upgradeState === "merged" && sameSet(reflex.costs, ["3", "不能打出"]) && sameSet(reflex.rarities, ["罕见"]) && sameSet(reflex.types, ["技能"]) && sameSet(reflex.keywords, ["不能打出", "奇巧"]) && sameSet(reflex.versions, ["1代", "2代"]) && sameSet(reflex.other, ["可以抽牌"]) && sameSet(reflex.status, []));
ok("重锤(+)：跨代并成一条，稀有度 稀有/罕见", only("重锤(+)").upgradeState === "merged" && sameSet(only("重锤(+)").rarities, ["稀有", "罕见"]) && sameSet(only("重锤(+)").versions, ["1代", "2代"]));
ok("晕眩：一代无色/普通与二代状态/状态并成一条", only("晕眩").upgradeState === "base" && sameSet(only("晕眩").owners, ["无色", "状态"]) && sameSet(only("晕眩").rarities, ["普通", "状态"]) && sameSet(only("晕眩").keywords, ["不能打出", "虚无"]) && sameSet(only("晕眩").versions, ["1代", "2代"]));
ok("凋萎：状态归属/稀有度，且按回题拆成基础与升级", (() => { const b = only("凋萎"), u = only("凋萎+"); return b.upgradeState === "base" && sameSet(b.owners, ["状态"]) && sameSet(b.types, ["状态"]) && sameSet(b.rarities, ["状态"]) && sameSet(b.versions, ["2代"]) && sameSet(b.keywords, ["不能打出"]) && sameSet(b.status, []) && sameSet(b.other, ["与受到伤害有关"]) && u.upgradeState === "plus" && u.status == null && u.other == null; })());
ok("刀刃陷阱(+) 被真实回题拆开：基础有其他效果，升级待补", only("刀刃陷阱").upgradeState === "base" && sameSet(only("刀刃陷阱").other, ["可以打出卡牌"]) && only("刀刃陷阱+").upgradeState === "plus" && only("刀刃陷阱+").other == null);
ok("冰寒：基础有消耗；升级并集为固有/消耗", sameSet(only("冰寒").keywords, ["消耗"]) && sameSet(only("冰寒+").keywords, ["固有", "消耗"]));
ok("打击(+) 合并七角色两代", sameSet(only("打击(+)").owners, ["亡灵契约师", "储君", "愚者", "故障机器人", "观者", "铁甲战士", "静默猎手"]) && sameSet(only("打击(+)").versions, ["1代", "2代"]) && sameSet(only("打击(+)").other, []));
ok("恶魔形态(+) 合并两代", sameSet(only("恶魔形态(+)").versions, ["1代", "2代"]) && sameSet(only("恶魔形态(+)").status, ["力量"]));
ok("呀! 基础/升级因费用拆开", sameSet(only("呀!").costs, ["1"]) && sameSet(only("呀!+").costs, ["0"]));
ok("愚行 自身词条", sameSet(only("愚行").keywords, ["不能打出", "固有", "永恒", "虚无"]) && sameSet(only("愚行").status, []));
// 新批次
ok("痛殴(+) 三条效果与二代版本", only("痛殴(+)").upgradeState === "merged" && sameSet(only("痛殴(+)").other, ["可以增加伤害", "可以消耗卡牌", "多段攻击"]) && sameSet(only("痛殴(+)").versions, ["2代"]));
ok("暗淡蓝点(+) / 爆发(+) / 必备工具 / 余像", sameSet(only("暗淡蓝点(+)").other, ["可以抽牌"]) && sameSet(only("暗淡蓝点(+)").versions, ["2代"]) && sameSet(only("爆发(+)").other, ["可以打出卡牌", "可以添加重放"]) && sameSet(only("必备工具").other, ["可以丢弃卡牌", "可以抽牌"]) && sameSet(only("必备工具").costs, ["1"]) && sameSet(only("余像").other, ["可以获得格挡"]) && sameSet(only("余像").keywords, []));
ok("灵动步法(+)/毒雾(+)/致命毒药(+)/催化剂(+) 状态词", sameSet(only("灵动步法(+)").status, ["敏捷"]) && sameSet(only("毒雾(+)").status, ["中毒"]) && sameSet(only("毒雾(+)").other, ["群攻"]) && sameSet(only("致命毒药(+)").status, ["中毒"]) && sameSet(only("催化剂(+)").status, ["中毒"]) && sameSet(only("催化剂(+)").versions, ["1代"]));
ok("精准/后空翻/斗篷与匕首/闪躲翻滚/残影/重振精神/燃烧契约", sameSet(only("精准(+)").other, ["可以增加伤害"]) && sameSet(only("后空翻(+)").other, ["可以抽牌", "可以获得格挡"]) && sameSet(only("斗篷与匕首(+)").other, ["可以增加卡牌", "可以获得格挡"]) && sameSet(only("闪躲翻滚(+)").other, ["可以获得格挡"]) && sameSet(only("残影(+)").other, ["可以保留格挡", "可以获得格挡"]) && sameSet(only("重振精神(+)").other, ["可以消耗卡牌", "可以获得格挡"]) && sameSet(only("燃烧契约(+)").other, ["可以抽牌", "可以消耗卡牌"]));
ok("白噪声/发现 基础带消耗、其他效果入档", sameSet(only("白噪声").costs, ["1"]) && sameSet(only("白噪声").keywords, ["消耗"]) && sameSet(only("白噪声").other, ["可以减少卡牌费用", "可以增加卡牌"]) && sameSet(only("发现").keywords, ["消耗"]) && sameSet(only("发现+").keywords, []) && sameSet(only("发现").other, ["可以减少卡牌费用", "可以增加卡牌"]));
// 最新一批（均为二代）
ok("呀!/暗淡蓝点(+) 新回题", only("呀!").upgradeState === "base" && sameSet(only("呀!").other, ["可以获得能量"]) && sameSet(only("呀!").versions, ["2代"]) && only("暗淡蓝点(+)").upgradeState === "merged" && sameSet(only("暗淡蓝点(+)").other, ["可以抽牌"]) && sameSet(only("暗淡蓝点(+)").versions, ["2代"]));
ok("孢子心灵：诅咒 / 消耗 / 无状态 / 2代", only("孢子心灵").upgradeState === "base" && sameSet(only("孢子心灵").owners, ["诅咒"]) && sameSet(only("孢子心灵").costs, ["1"]) && sameSet(only("孢子心灵").types, ["诅咒"]) && sameSet(only("孢子心灵").rarities, ["诅咒"]) && sameSet(only("孢子心灵").keywords, ["消耗"]) && sameSet(only("孢子心灵").status, []) && sameSet(only("孢子心灵").other, []) && sameSet(only("孢子心灵").versions, ["2代"]));
ok("暗影步/暗影之盾(+) 新效果", sameSet(only("暗影步").other, ["可以丢弃卡牌", "可以增加伤害"]) && sameSet(only("暗影步").versions, ["2代"]) && only("暗影之盾(+)").upgradeState === "merged" && sameSet(only("暗影之盾(+)").costs, ["2"]) && sameSet(only("暗影之盾(+)").other, ["可以生成充能球", "可以获得格挡"]) && sameSet(only("暗影之盾(+)").versions, ["2代"]));
ok("巩固：并集归属含铁甲战士/事件，新效果来自二代事件牌", sameSet(only("巩固").owners, ["铁甲战士", "事件"]) && sameSet(only("巩固").rarities, ["罕见", "事件"]) && sameSet(only("巩固").versions, ["1代", "2代"]) && sameSet(only("巩固").other, ["可以增加格挡", "可以获得格挡"]));
// 新一批一代数据
ok("抢占先机(+)/暴怒/暴雪(+) 新效果", sameSet(only("抢占先机(+)").other, ["可以获得能量"]) && sameSet(only("抢占先机(+)").status, []) && sameSet(only("暴怒").other, ["可以切换姿态"]) && sameSet(only("暴雪(+)").other, ["群攻"]) && sameSet(only("暴雪(+)").versions, ["1代"]));
ok("暴走(+)/飞身踢(+) 新效果与状态词", sameSet(only("暴走(+)").other, ["可以增加伤害"]) && sameSet(only("飞身踢(+)").status, ["易伤"]) && sameSet(only("飞身踢(+)").other, ["可以抽牌", "可以获得能量"]) && sameSet(only("飞身踢(+)").versions, ["1代"]));
// 最新一批（I）
ok("如水(+)/冰川(+)/超频(+) 新效果", sameSet(only("如水(+)").other, ["可以获得格挡"]) && sameSet(only("如水(+)").versions, ["1代"]) && sameSet(only("冰川(+)").other, ["可以生成充能球", "可以获得格挡"]) && sameSet(only("超频(+)").other, ["可以抽牌", "可以增加卡牌"]));
ok("摆手(+)/锤子时间/地狱狂徒 新效果", sameSet(only("摆手(+)").status, ["虚弱"]) && sameSet(only("摆手(+)").other, ["群攻"]) && sameSet(only("锤子时间").other, ["多人专属", "铸剑"]) && sameSet(only("地狱狂徒").other, ["可以打出卡牌"]));
ok("绯红披风(+)/好勇斗狠/坚定不移 新效果", sameSet(only("绯红披风(+)").other, ["与失去生命有关", "可以获得格挡"]) && sameSet(only("好勇斗狠").other, ["可以升级卡牌", "可以移动卡牌"]) && sameSet(only("坚定不移").other, ["可以增加格挡"]));
ok("类星体(+)/粒子墙(+) 辉星费用「0 (2辉星)」已归一", sameSet(only("类星体(+)").costs, ["0能量+2辉星"]) && sameSet(only("类星体(+)").other, ["可以增加卡牌"]) && sameSet(only("粒子墙(+)").costs, ["0能量+2辉星"]) && sameSet(only("粒子墙(+)").other, ["可以移动卡牌", "可以获得格挡"]));
ok("地形改造(+)/富足/幻景/活跃气氛(+) 新状态与效果", sameSet(only("地形改造(+)").status, ["活力"]) && sameSet(only("地形改造(+)").other, []) && sameSet(only("富足").owners, ["事件"]) && sameSet(only("富足").rarities, ["先古"]) && sameSet(only("富足").keywords, ["消耗"]) && sameSet(only("富足").other, ["可以减少卡牌费用", "可以增加卡牌"]) && sameSet(only("幻景").other, ["可以打出卡牌"]) && sameSet(only("活跃气氛(+)").other, ["可以增加卡牌"]));
ok("模仿学习(+) 三条效果", sameSet(only("模仿学习(+)").other, ["可以复制卡牌", "可以打出卡牌", "多人专属"]) && sameSet(only("模仿学习(+)").keywords, ["消耗"]));
// 真实截图对应数据（批次 J）：修正衰朽并补齐状态/效果
ok("衰朽：归属衍生、费用不能打出、状态/稀有度状态、词条不能打出、其他效果会减少能量获取", only("衰朽").upgradeState === "base" && sameSet(only("衰朽").owners, ["衍生"]) && sameSet(only("衰朽").costs, ["不能打出"]) && sameSet(only("衰朽").types, ["状态"]) && sameSet(only("衰朽").rarities, ["状态"]) && sameSet(only("衰朽").keywords, ["不能打出"]) && sameSet(only("衰朽").status, []) && sameSet(only("衰朽").versions, ["2代"]) && sameSet(only("衰朽").other, ["会减少能量获取"]));
ok("聚变/冰寒/超能光束(+) 真实截图数据已补齐", sameSet(only("聚变").costs, ["1", "2"]) && sameSet(only("聚变").status, []) && sameSet(only("聚变").other, ["可以生成充能球"]) && sameSet(only("冰寒").other, ["可以生成充能球"]) && sameSet(only("超能光束(+)").status, ["失去集中", "集中"]) && sameSet(only("超能光束(+)").other, ["群攻"]) && sameSet(only("超能光束(+)").versions, ["1代", "2代"]));

// 所有已发布回题都能落到最终并集档案（无版本列的回题按可见字段子集匹配）
function resolveReference(ref) {
  const coreMatch = (row, ignoreState = false) => {
    const stateOk = ignoreState || row.upgradeState === ref.mark || (ref.mark === "base" && row.upgradeState === "merged");
    if (!stateOk || row.baseName !== ref.baseName) return false;
    const strict = ref.versions != null;
    const field = (rowVals, refVals) => strict ? sameSet(rowVals, refVals) : subsetOf(refVals, rowVals);
    return field(row.owners, ref.owners) && field(row.costs, ref.costs) && field(row.types, ref.types) &&
      field(row.rarities, ref.rarities) && field(row.keywords, ref.selfKw) &&
      (!strict || sameSet(row.versions, ref.versions)) && sameSet(row.status, ref.status) && sameSet(row.other, ref.other);
  };
  let hits = rows.filter(r => coreMatch(r));
  if (hits.length) return true;
  // 后续回题把旧 (+) 拆成 基础/升级；旧合并题视为被取代。
  return ref.mark === "merged" && rows.some(r => r.upgradeState === "base" && coreMatch(r, true)) && rows.some(r => r.upgradeState === "plus" && coreMatch(r, true));
}
for (const ref of STS_REFERENCE) ok(`回题 ${ref.batch} ${ref.card} 对得上题库`, resolveReference(ref));

// ---------- 2. 抽出纯逻辑 ----------
const html = readFileSync("src/app.html", "utf8");
const slice = (a, b) => {
  const start = html.indexOf(a), end = html.indexOf(b, start);
  if (start < 0 || end < 0) throw new Error("找不到逻辑标记 " + a);
  return html.slice(start, end);
};
const core = new Function(slice("// __STS_LOGIC_START__", "// __STS_LOGIC_END__") +
  "; return {stsValues, stsKnown, stsCostCompare, stsDimColor, stsObservedConsistent, stsCondMatch, stsFilterRows};")();
const inferSrc = slice("// __STS_INFER_START__", "// __STS_INFER_END__");
const stsInferFromGuesses = new Function("STS", "stsObservedConsistent", inferSrc + "; return stsInferFromGuesses;")(rows, core.stsObservedConsistent);
const autoSrc = slice("// __STS_AUTO_START__", "// __STS_AUTO_END__");

// 构造测试用维度表（与界面同口径）
const costOpts = [...new Set(rows.flatMap(r => r.costs))].sort((a, b) => {
  const key = c => /^\d+$/.test(c) ? [0, Number(c), 0] : /^(\d+)能量\+(\d+)辉星$/.test(c) ? [1, Number(c.match(/^(\d+)/)[1]), Number(c.match(/\+(\d+)/)[1])] : c === "X" ? [2, 0, 0] : c === "不能打出" ? [3, 0, 0] : [4, 0, 0];
  const x = key(a), y = key(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
});
const dimByKey = {
  owner: { key: "owner", label: "归属", opts: [...new Set(rows.flatMap(r => r.owners))] }, cost: { key: "cost", label: "费用", opts: costOpts },
  type: { key: "type", label: "类型", opts: [...new Set(rows.flatMap(r => r.types))] },
  rarity: { key: "rarity", label: "稀有度", opts: [...new Set(rows.flatMap(r => r.rarities))] },
  keywords: { key: "keywords", label: "自身词条", opts: [...new Set(rows.flatMap(r => r.keywords.length ? r.keywords : ["无"]))] },
  status: { key: "status", label: "状态词", opts: [...new Set(rows.flatMap(r => r.status == null ? [] : (r.status.length ? r.status : ["无" ])))] },
  version: { key: "version", label: "版本", opts: ["1代", "2代"] },
  other: { key: "other", label: "其他效果", opts: [...new Set(rows.flatMap(r => r.other == null ? [] : (r.other.length ? r.other : ["无"])))] },
};
const costSignatures = [...new Map(rows.map(r => [r.costs.join("|"), { costs: r.costs, costSpecs: r.costSpecs }])).values()];
const costByLabel = new Map();
for (const sig of costSignatures) sig.costs.forEach((label, i) => {
  if (!costByLabel.has(label)) costByLabel.set(label, { costSpecs: [sig.costSpecs[i]] });
});
const valueSignatures = {};
for (const key of ["owner", "type", "rarity", "keywords", "status", "other"]) {
  const m = new Map();
  for (const r of rows) {
    const vals = core.stsValues(r, key);
    if (vals == null) continue;
    const sig = [...new Set(vals.map(String))].sort();
    m.set(sig.join("|"), sig);
  }
  valueSignatures[key] = [...m.values()];
}
const stsBuildOcrConditionsRaw = new Function("STS_BY_COST", "STS_DIM_BY_KEY", "stsValues", "stsKnown", "stsCostCompare", "stsDimColor",
  autoSrc + "; return stsBuildOcrConditions;")(costByLabel, dimByKey, core.stsValues, core.stsKnown, core.stsCostCompare, core.stsDimColor);
const stsBuildOcrConditions = (guesses, dimKeys, sigs = costSignatures, byLabel = costByLabel) =>
  stsBuildOcrConditionsRaw(guesses, dimKeys, sigs, byLabel, valueSignatures);
const cleanOcrText = s => String(s || "").replace(/\r/g, "").replace(/\n+/g, " ").replace(/[ \t\u3000]+/g, " ").trim();
const textFns = new Function("STS_DIM_BY_KEY", "levenshtein", "cleanOcrText",
  slice("// __STS_TEXT_START__", "// __STS_TEXT_END__") + "; return {stsMapOneOcrToken, mapStsCellText};")(dimByKey, (a, b) => {
    if (a === b) return 0;
    const m = a.length, n = b.length, prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      let diag = prev[0]; prev[0] = i;
      for (let j = 1; j <= n; j++) { const old = prev[j]; prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1)); diag = old; }
    }
    return prev[n];
  }, cleanOcrText);

const C = (e, s = null) => ({ energy: String(e), star: s });
const costCases = [
  ["普通同费绿", C(1), C(1), "green"], ["普通 1 与 2 差 1 黄", C(1), C(2), "yellow"], ["普通 1 与 0 差 1 黄", C(1), C(0), "yellow"],
  ["普通 1 与 3 差 2 红", C(1), C(3), "red"], ["X 与普通数字红", C("X"), C(2), "red"], ["X 与 X 绿", C("X"), C("X"), "green"],
  ["不能打出与 X 红", C("不能打出"), C("X"), "red"], ["不能打出与不能打出绿", C("不能打出"), C("不能打出"), "green"],
  ["耗辉星同能量黄", C(1, 2), C(1, 3), "yellow"], ["耗辉星同辉星黄", C(1, 2), C(2, 2), "yellow"], ["耗辉星两项都不同红", C(1, 2), C(2, 3), "red"],
  ["耗辉星两项都同绿", C(1, 2), C(1, 2), "green"], ["耗辉星时普通差 1 不算近似红", C(1, 2), C(2, 1), "red"],
  ["一牌耗辉星只对能量黄", C(1, 2), C(1), "yellow"], ["一牌耗辉星两项都不同红", C(1, 2), C(2), "red"],
  ["X 辉星同能量黄", C(0, "X"), C(0, 1), "yellow"], ["零能量辉星同辉星黄", C(0, 1), C(1, 1), "yellow"],
];
for (const [name, g, t, want] of costCases) check(name, core.stsCostCompare(g, t), want);
check("普通费用与耗辉星卡普通差1红", core.stsCostCompare(C(0), C(1, 1)), "red");
const multiA = { costSpecs: [C(1), C(3)] }, multiB = { costSpecs: [C(1), C(2)] }, multiC = { costSpecs: [C(2), C(6)] };
check("多费用部分完全相同判黄", core.stsCostCompare(multiA, multiB), "yellow");
check("多费用与单费用有一组相同判黄", core.stsCostCompare(multiA, { costSpecs: [C(1)] }), "yellow");
check("多费用有一组近似判黄", core.stsCostCompare(multiA, multiC), "yellow");
check("多费用各组完全相同判绿", core.stsCostCompare(multiA, { costSpecs: [C(3), C(1)] }), "green");
check("多费用有一组普通差 1 仍判黄", core.stsCostCompare(multiA, { costSpecs: [C(2), C(6)] }), "yellow"); // 3与2差1 => 仍有近似，黄
check("多费用各组都完全不同判红", core.stsCostCompare({ costSpecs: [C(4), C(8)] }, { costSpecs: [C(2), C(6)] }), "red");

// 集合类颜色（费用之外）
check("集合两边都空绿", core.stsDimColor({ keywords: [] }, { keywords: [] }, "keywords"), "green");
check("集合空与非空红", core.stsDimColor({ keywords: [] }, { keywords: ["消耗"] }, "keywords"), "red");
check("集合部分重合黄", core.stsDimColor({ owners: ["铁甲战士"] }, { owners: ["铁甲战士", "观者"] }, "owner"), "yellow");
check("集合完全相同绿（顺序无关）", core.stsDimColor({ owners: ["铁甲战士", "观者"] }, { owners: ["观者", "铁甲战士"] }, "owner"), "green");
check("集合无交集红", core.stsDimColor({ owners: ["铁甲战士"] }, { owners: ["无色"] }, "owner"), "red");
check("稀有度并集部分重合黄", core.stsDimColor({ rarities: ["稀有"] }, { rarities: ["稀有", "罕见"] }, "rarity"), "yellow");
// 版本：只有「单代↔两代」两种情况是黄
const V = (...v) => ({ versions: v });
for (const [name, g, t, want] of [
  ["版本单代相同绿", V("1代"), V("1代"), "green"], ["版本单代不同红", V("1代"), V("2代"), "red"],
  ["猜一代、答案两代黄", V("1代"), V("1代", "2代"), "yellow"], ["猜二代、答案两代黄", V("2代"), V("1代", "2代"), "yellow"],
  ["猜两代、答案一代黄", V("1代", "2代"), V("1代"), "yellow"], ["猜两代、答案二代黄", V("1代", "2代"), V("2代"), "yellow"],
  ["两代对两代绿", V("1代", "2代"), V("1代", "2代"), "green"],
]) check(name, core.stsDimColor(g, t, "version"), want);

// 识图规则：版本黄色现在参与；非费用/非版本黄色仍忽略；缺失保留并标缺。
const g1 = { owners: ["铁甲战士"], cost: C(1), versions: ["1代"], status: ["力量"] };
check("黄格非费用非版本忽略", core.stsObservedConsistent(g1, { owners: ["无色"], versions: ["2代"], status: null }, "owner", "yellow"), { ok: true, ignored: true });
check("版本黄：猜一代答案两代通过", core.stsObservedConsistent(V("1代"), V("1代", "2代"), "version", "yellow"), { ok: true });
check("版本黄：猜两代答案一代通过", core.stsObservedConsistent(V("1代", "2代"), V("1代"), "version", "yellow"), { ok: true });
check("版本黄：猜两代答案两代不应为黄", core.stsObservedConsistent(V("1代", "2代"), V("1代", "2代"), "version", "yellow"), { ok: false });
check("版本红：部分重合不算红", core.stsObservedConsistent(V("1代"), V("1代", "2代"), "version", "red"), { ok: false });
check("版本红：完全不同通过", core.stsObservedConsistent(V("1代"), V("2代"), "version", "red"), { ok: true });
check("红格必须完全不相同（部分重合不算红）", core.stsObservedConsistent({ versions: ["1代"] }, { versions: ["1代", "2代"] }, "version", "red"), { ok: false });
check("红格无交集通过", core.stsObservedConsistent({ owners: ["铁甲战士"] }, { owners: ["无色"] }, "owner", "red"), { ok: true });
check("目标缺失时保留并标缺", core.stsObservedConsistent(g1, { cost: C(1), status: null }, "status", "green"), { ok: true, missing: true });
check("费用黄色要求费用预测也为黄", core.stsObservedConsistent(C(1), C(2), "cost", "yellow"), { ok: true });
check("费用黄色拒绝差 2", core.stsObservedConsistent(C(1), C(3), "cost", "yellow"), { ok: false });
check("费用绿色要求完全同费", core.stsObservedConsistent(C(1), C(2), "cost", "green"), { ok: false });

// 手动三态选项：全维度多选取「全含」，红=排除，缺失保留，支持 allowed 精确集合与「无」。
const sample = { owners: ["铁甲战士"], costs: ["1"], types: ["攻击"], rarities: ["普通"], keywords: ["消耗", "保留"], status: null, other: [] };
const dOwner = dimByKey.owner, dCost = dimByKey.cost, dType = dimByKey.type, dRarity = dimByKey.rarity, dKw = dimByKey.keywords, dStatus = dimByKey.status, dVersion = dimByKey.version, dOther = dimByKey.other;
check("归属多选取同时包含", core.stsCondMatch({ values: ["铁甲战士", "观者"], ex: [] }, sample, dOwner), { ok: false, matched: 1, extra: 0 });
check("归属选中即命中", core.stsCondMatch({ values: ["铁甲战士"], ex: [] }, sample, dOwner), { ok: true, matched: 1, extra: 0 });
check("费用多选取全含：只选1命中", core.stsCondMatch({ values: ["1"], ex: [] }, sample, dCost), { ok: true, matched: 1, extra: 0 });
check("费用多选取全含：同时选1和2不命中单费用", core.stsCondMatch({ values: ["1", "2"], ex: [] }, sample, dCost), { ok: false, matched: 1, extra: 0 });
check("费用并集档案选1和2命中", core.stsCondMatch({ values: ["1", "2"], ex: [] }, { ...sample, costs: ["1", "2"] }, dCost), { ok: true, matched: 2, extra: 0 });
check("稀有度并集档案选稀有和罕见命中", core.stsCondMatch({ values: ["稀有", "罕见"], ex: [] }, { ...sample, rarities: ["稀有", "罕见"] }, dRarity), { ok: true, matched: 2, extra: 0 });
check("类型多选取全含", core.stsCondMatch({ values: ["攻击", "技能"], ex: [] }, sample, dType), { ok: false, matched: 1, extra: 0 });
check("词条多选取全含", core.stsCondMatch({ values: ["消耗", "保留"], ex: [] }, sample, dKw), { ok: true, matched: 2, extra: 0 });
check("词条多选取必须全含", core.stsCondMatch({ values: ["消耗", "固有"], ex: [] }, sample, dKw), { ok: false, matched: 1, extra: 1 });
check("红标签优先排除", core.stsCondMatch({ values: ["消耗"], ex: ["消耗"] }, sample, dKw), { ok: false, excluded: true });
check("状态词缺失保留标缺", core.stsCondMatch({ values: ["力量"], ex: [] }, sample, dStatus), { ok: false, missing: true });
check("明确无（空集）不是缺失", core.stsCondMatch({ values: ["召唤"], ex: [] }, sample, dOther), { ok: false, matched: 0, extra: 1 });
check("其他效果勾选「无」命中明确无", core.stsCondMatch({ values: ["无"], ex: [] }, sample, dOther), { ok: true, matched: 1, extra: 0 });
check("自身词条勾选「无」只命中空词条", core.stsCondMatch({ values: ["无"], ex: [] }, { ...sample, keywords: [] }, dKw), { ok: true, matched: 1, extra: 0 });
check("自身词条勾选「无」排除有词条", core.stsCondMatch({ values: ["无"], ex: [] }, sample, dKw), { ok: false, matched: 0, extra: 2 });
check("状态词勾选「无」命中明确无", core.stsCondMatch({ values: ["无"], ex: [] }, { ...sample, status: [] }, dStatus), { ok: true, matched: 1, extra: 0 });
check("状态词叉选「无」排除明确无", core.stsCondMatch({ values: [], ex: ["无"] }, { ...sample, status: [] }, dStatus), { ok: false, excluded: true });
check("状态词叉选「无」保留有状态词", core.stsCondMatch({ values: [], ex: ["无"] }, { ...sample, status: ["力量"] }, dStatus), { ok: true });
check("状态词勾选「力量」不命中明确无", core.stsCondMatch({ values: ["力量"], ex: [] }, { ...sample, status: [] }, dStatus), { ok: false, matched: 0, extra: 1 });
check("未选条件跳过", core.stsCondMatch({ values: [], ex: [] }, sample, dOwner), { ok: true, skip: true });
// allowed 精确集合（OCR 的费用/版本用）
check("allowed 费用精确匹配多值档案", core.stsCondMatch({ values: ["1", "2"], ex: [], allowed: [["1", "2"]] }, { ...sample, costs: ["1", "2"] }, dCost), { ok: true, matched: 2, extra: 0 });
check("allowed 多值档案拒绝只含一项", core.stsCondMatch({ values: ["1", "2"], ex: [], allowed: [["1", "2"]] }, sample, dCost), { ok: false, matched: 0, extra: 0 });
check("allowed 版本二选一接受一代", core.stsCondMatch({ values: ["1代", "2代"], ex: [], allowed: [["1代"], ["2代"]] }, V("1代"), dVersion), { ok: true, matched: 1, extra: 0 });
check("allowed 版本二选一拒绝两代", core.stsCondMatch({ values: ["1代", "2代"], ex: [], allowed: [["1代"], ["2代"]] }, V("1代", "2代"), dVersion), { ok: false, matched: 0, extra: 0 });
check("allowed 空集表示无可行项", core.stsCondMatch({ values: [], ex: ["1代", "2代"], allowed: [] }, V("1代"), dVersion), { ok: false, matched: 0, extra: 0 });

// ---------- 3. 识图推演（真实数据）与自动勾/叉选 ----------
const qOf = name => only(name);
const keys8 = ["owner", "cost", "type", "rarity", "keywords", "status", "version", "other"];
const keys7 = keys8.filter(k => k !== "version");
const target = qOf("祭品(+)");
const mkColors = (g, t, keys) => Object.fromEntries(keys.map(k => [k, !core.stsKnown(g, k) || !core.stsKnown(t, k) ? "green" : core.stsDimColor(g, t, k)]));
const guessRow = (name, t = target, keys = keys8) => ({ questions: [qOf(name)], colors: mkColors(qOf(name), t, keys) });
const guesses3 = [guessRow("恶魔形态(+)"), guessRow("发掘+"), guessRow("打击(+)")];
const inf8 = stsInferFromGuesses(guesses3, keys8);
ok("8列识图命中隐藏目标", inf8.hits.some(h => h.row.name === "祭品(+)"), JSON.stringify(inf8.hits.map(h => h.row.name)));
check("目标缺失状态/其他效果被标缺", [...inf8.hits.find(h => h.row.name === "祭品(+)").gap].sort(), ["other", "status"]);
const inf7 = stsInferFromGuesses(guesses3, keys7);
ok("7列无版本时命中目标", inf7.hits.some(h => h.row.name === "祭品(+)" && h.row.versions.length === 2));
ok("7列按卡牌识别版本：发掘+只有1代", inf7.hits.some(h => h.row.name === "发掘+" && sameSet(h.row.versions, ["1代"])));

// 自动填：彩格 → 三态选项 → 普通分析（与 MC 一致）
const manualHits = conds => rows.filter(r => Object.entries(conds).every(([k, c]) => { const res = core.stsCondMatch(c, r, dimByKey[k]); return res.ok || res.missing; }));
const chipView = c => ({ values: c.values, ex: c.ex });
const auto8 = stsBuildOcrConditions(guesses3, keys8, costSignatures);
check("自动填：归属绿格勾铁甲战士，非费用/非版本黄格忽略", chipView(auto8.conds.owner), { values: ["铁甲战士"], ex: [] });
ok("自动填：类型绿格勾技能、红格叉能力/攻击", sameSet(auto8.conds.type.values, ["技能"]) && sameSet(auto8.conds.type.ex, ["能力", "攻击"]), JSON.stringify(auto8.conds.type));
ok("自动填：稀有度绿格勾稀有、红格叉初始", sameSet(auto8.conds.rarity.values, ["稀有"]) && sameSet(auto8.conds.rarity.ex, ["初始"]), JSON.stringify(auto8.conds.rarity));
ok("自动填：词条红格「无」叉选无，绿格勾消耗", sameSet(auto8.conds.keywords.values, ["消耗"]) && sameSet(auto8.conds.keywords.ex, ["无"]), JSON.stringify(auto8.conds.keywords));
check("自动填：版本绿格精确只允许两代都有", auto8.conds.version.allowed, [["1代", "2代"]]);
ok("自动填：费用只勾图上绿/黄档位(0/1)、只叉红格档位(3)，其余不叉；精确筛选仍由 allowed 得出 0",
  sameSet(auto8.conds.cost.values, ["0", "1"]) && sameSet(auto8.conds.cost.ex, ["3"]) &&
  auto8.conds.cost.allowed.length === 1 && auto8.conds.cost.allowed[0].join("|") === "0", JSON.stringify(auto8.conds.cost));
ok("自动填：费用黄/红规则有提示", auto8.notes.some(x => x.includes("费用黄色")) && auto8.notes.some(x => x.includes("费用红色")));
const autoHits8 = manualHits(auto8.conds);
ok("自动填后走普通分析：隐藏目标仍命中并标缺失", autoHits8.some(r => r.name === "祭品(+)") && autoHits8.length === 1, autoHits8.map(r => r.name).join(","));
const guesses7 = guesses3.map(g => ({ ...g, colors: Object.fromEntries(keys7.map(k => [k, g.colors[k]])) }));
const auto7 = stsBuildOcrConditions(guesses7, keys7, costSignatures);
ok("7列无版本：不生成版本选项条件", auto7.conds.version === undefined);
const autoHits7 = manualHits(auto7.conds);
ok("7列自动填后普通分析：候选带各自版本", autoHits7.some(r => r.name === "祭品(+)" && r.versions.length === 2) && autoHits7.some(r => r.name === "发掘+" && sameSet(r.versions, ["1代"])), autoHits7.map(r => r.name).join(","));

// 版本黄色两种情况的自动填（直接传入只有版本颜色的猜牌行）
const autoVer = (query, color) => stsBuildOcrConditions([{ questions: [query], colors: { version: color } }], ["version"], costSignatures);
const vSingle = autoVer(qOf("催化剂(+)"), "yellow"); // 猜一代
const vBoth = autoVer(qOf("计划妥当"), "yellow");   // 猜两代
check("版本黄：猜一代 → 只允许答案两代都有", vSingle.conds.version.allowed, [["1代", "2代"]]);
check("版本黄：猜两代 → 只允许答案是一代或二代之一", vBoth.conds.version.allowed, [["1代"], ["2代"]]);
ok("版本黄：猜一代的自动条件只命中两代档案", manualHits(vSingle.conds).every(r => r.versions.length === 2) && manualHits(vSingle.conds).length >= 1);
ok("版本黄：猜两代的自动条件只命中单代档案、不命中两代档案", (() => { const h = manualHits(vBoth.conds); return h.length >= 1 && h.every(r => r.versions.length === 1); })(), "hits=" + manualHits(vBoth.conds).length);
check("版本绿：猜两代 → 只允许答案两代都有", autoVer(qOf("计划妥当"), "green").conds.version.allowed, [["1代", "2代"]]);
check("版本红：猜一代 → 只允许答案二代", autoVer(qOf("催化剂(+)"), "red").conds.version.allowed, [["2代"]]);
ok("版本黄有提示文案", vBoth.notes.some(x => x.includes("版本黄色")));

// 用户真实截图的四行（修正后数据）：版本绿格不再误叉；费用只勾图上显示的绿/黄档位、只叉红格确认的不能打出
const screenNames = ["衰朽", "冰寒", "聚变", "超能光束(+)"];
const screenColors = [
  { owner: "red", cost: "red", type: "red", rarity: "red", keywords: "red", status: "green", version: "yellow", other: "red" },
  { owner: "green", cost: "yellow", type: "red", rarity: "red", keywords: "red", status: "green", version: "green", other: "red" },
  { owner: "green", cost: "yellow", type: "red", rarity: "red", keywords: "red", status: "green", version: "green", other: "red" },
  { owner: "green", cost: "yellow", type: "green", rarity: "red", keywords: "green", status: "red", version: "green", other: "red" },
];
const screenGuesses = screenNames.map((n, i) => ({ text: n, questions: [qOf(n)], colors: screenColors[i] }));
const autoScreen = stsBuildOcrConditions(screenGuesses, keys8, costSignatures, costByLabel);
ok("真实截图费用：只勾图上绿/黄档位 0、1、2，只叉红格确认的「不能打出」，不叉 2 等其余档位",
  sameSet(autoScreen.conds.cost.values, ["0", "1", "2"]) && sameSet(autoScreen.conds.cost.ex, ["不能打出"]), JSON.stringify(autoScreen.conds.cost));
const screenAllowedCost = autoScreen.conds.cost.allowed.map(sig => [...sig].sort().join("+")).sort();
ok("真实截图费用：精确允许集合为 1 / 0+1 / 0+3，不误排除可行解", sameSet(screenAllowedCost, ["1", "0+1", "0+3"]), JSON.stringify(screenAllowedCost));
ok("真实截图版本：绿色两代不再被叉，精确只允许两代都有", sameSet(autoScreen.conds.version.values, ["1代", "2代"]) && autoScreen.conds.version.ex.length === 0 && JSON.stringify(autoScreen.conds.version.allowed) === JSON.stringify([["1代", "2代"]]), JSON.stringify(autoScreen.conds.version));
const screenHits = manualHits(autoScreen.conds).map(r => r.name).sort();
check("真实截图识别后精确筛出 5 个候选（不把多归属的打击/弹回误算成绿色命中）", screenHits, ["弹幕齐射(+)", "扫荡射线(+)", "寒流(+)", "球状闪电(+)", "编译冲击(+)"].sort());

// 用户报错场景：答案是「计划妥当」，用多张静默猎手牌识图后仍应能分析出来
const planTarget = qOf("计划妥当");
const planGuesses = ["必备工具", "灵动步法(+)", "余像"].map(n => guessRow(n, planTarget));
console.log("计划妥当 识图颜色：", planGuesses.map((g, i) => ["必备工具", "灵动步法(+)", "余像"][i] + "=" + JSON.stringify(g.colors)).join(" "));
const planAuto = stsBuildOcrConditions(planGuesses, keys8, costSignatures);
const planHits = manualHits(planAuto.conds);
ok("计划妥当复现：识图自动填后普通分析能命中答案", planHits.some(r => r.name === "计划妥当"), "hits=" + planHits.map(r => r.name).slice(0, 20).join(","));
ok("计划妥当复现：费用条件允许 {1,2} 并集", Array.isArray(planAuto.conds.cost.allowed) && planAuto.conds.cost.allowed.some(sig => sameSet(sig, ["1", "2"])), JSON.stringify(planAuto.conds.cost));
ok("计划妥当复现：稀有度全是黄格时忽略、不误叉", planAuto.conds.rarity === undefined);
// 费用绿色对多值：计划妥当费用 {1,2} 绿，应只接受并集 {1,2}
const planGreenCost = stsBuildOcrConditions([{ questions: [planTarget], colors: { cost: "green" } }], ["cost"], costSignatures);
check("多费用绿：计划妥当费用并集精确允许", planGreenCost.conds.cost.allowed, [["1", "2"]]);
ok("多费用绿：只接受费用并集 {1,2}", manualHits(planGreenCost.conds).every(r => sameSet(r.costs, ["1", "2"])) && manualHits(planGreenCost.conds).some(r => r.name === "计划妥当"));
// 费用黄色对多值：猜 {1,2} 黄 → 只接受部分相同/接近，不包含 {1,2} 本身
const planYellowCost = stsBuildOcrConditions([{ questions: [planTarget], colors: { cost: "yellow" } }], ["cost"], costSignatures);
ok("多费用黄：允许部分重合的档案、拒绝完全相同 {1,2}", !planYellowCost.conds.cost.allowed.some(sig => sameSet(sig, ["1", "2"])) && manualHits(planYellowCost.conds).every(r => !sameSet(r.costs, ["1", "2"])));

// 明确「无」值：绿色空词条/空状态词 → 勾选「无」；红色「无」 → 叉选「无」。
const autoEmpty = stsBuildOcrConditions([{ questions: [qOf("打击(+)")], colors: { keywords: "green", status: "green", other: "green" } }], ["keywords", "status", "other"], costSignatures);
check("自动填：绿色空自身词条 → 勾选「无」", chipView(autoEmpty.conds.keywords), { values: ["无"], ex: [] });
check("自动填：绿色空状态词 → 勾选「无」", chipView(autoEmpty.conds.status), { values: ["无"], ex: [] });
check("自动填：绿色空其他效果 → 勾选「无」", chipView(autoEmpty.conds.other), { values: ["无"], ex: [] });
const autoEmptyRed = stsBuildOcrConditions([{ questions: [qOf("打击(+)")], colors: { keywords: "red", status: "red", other: "red" } }], ["keywords", "status", "other"], costSignatures);
check("自动填：红色空自身词条 → 叉选「无」", chipView(autoEmptyRed.conds.keywords), { values: [], ex: ["无"] });
check("自动填：红色空状态词 → 叉选「无」", chipView(autoEmptyRed.conds.status), { values: [], ex: ["无"] });

// ---------- 4. 猜牌名识别失败兜底：彩格文字 OCR → 选项 → 照常分析 ----------
const mapped = (raw, key) => textFns.mapStsCellText(raw, key).values;
check("彩格文字：归属 愚者", mapped("愚者", "owner"), ["愚者"]);
check("彩格文字：费用数字 1", mapped("1", "cost"), ["1"]);
check("彩格文字：费用 l 误读纠正为 1", mapped("l", "cost"), ["1"]);
check("彩格文字：费用组合（含空格）1能量+2辉星", mapped("1能量 + 2辉星", "cost"), ["1能量+2辉星"]);
check("彩格文字：类型 能力", mapped("能力", "type"), ["能力"]);
check("彩格文字：稀有度 稀有 / 罕见", mapped("稀有", "rarity"), ["稀有"]); check("彩格文字：罕见", mapped("罕见", "rarity"), ["罕见"]);
check("彩格文字：自身词条 无", mapped("无", "keywords"), ["无"]);
check("彩格文字：不能被打出别名→不能打出", mapped("不能被打出", "keywords"), ["不能打出"]);
check("彩格文字：状态词 无", mapped("无", "status"), ["无"]);
check("彩格文字：其他效果 可以获得能量", mapped("可以获得能量", "other"), ["可以获得能量"]);
check("彩格文字：其他效果 可以抽牌", mapped("可以抽牌", "other"), ["可以抽牌"]);
check("彩格文字：版本 1代 2代", mapped("1代 2代", "version"), ["1代", "2代"]);
check("彩格文字：版本 2代", mapped("2代", "version"), ["2代"]);
const fallbackRow = (name, values, colors = null, dimKeys = keys7) => ({
  text: name, questions: [],
  colors: Object.fromEntries(dimKeys.map(k => [k, colors?.[k] || "green"])),
  texts: Object.fromEntries(dimKeys.map(k => [k, { raw: values[k]?.join(" ") || "", values: values[k] || [], unknown: [] }])),
});
const yaFallback = fallbackRow("吓 !", { owner: ["愚者"], cost: ["1"], type: ["能力"], rarity: ["稀有"], keywords: ["无"], status: ["无"], other: ["可以获得能量"] });
const autoYa = stsBuildOcrConditions([yaFallback], keys7, costSignatures, costByLabel);
const hitsYa = manualHits(autoYa.conds);
ok("名字「吓 !」未识别：按彩格文字仍命中 呀!", hitsYa.some(r => r.name === "呀!"), hitsYa.map(r => r.name).slice(0, 20).join(","));
ok("名字未识别兜底：自动勾选归属愚者/费用1/能力/稀有/无/可以获得能量", sameSet(autoYa.conds.owner.values, ["愚者"]) && autoYa.conds.cost.allowed.some(s => s.join("|") === "1") && sameSet(autoYa.conds.type.values, ["能力"]) && sameSet(autoYa.conds.rarity.values, ["稀有"]) && sameSet(autoYa.conds.keywords.values, ["无"]) && sameSet(autoYa.conds.status.values, ["无"]) && sameSet(autoYa.conds.other.values, ["可以获得能量"]));
const dimFallback = fallbackRow("障 淡 蓝 点 (+)", { owner: ["储君"], cost: ["1"], type: ["能力"], rarity: ["罕见"], keywords: ["无"], status: ["无"], other: ["可以抽牌"] });
const autoDim = stsBuildOcrConditions([dimFallback], keys7, costSignatures, costByLabel);
const hitsDim = manualHits(autoDim.conds);
ok("名字「障 淡 蓝 点 (+)」未识别：按彩格文字仍命中 暗淡蓝点(+)", hitsDim.some(r => r.name === "暗淡蓝点(+)"), hitsDim.map(r => r.name).slice(0, 20).join(","));
// 名字未识别 + 带版本列：彩格文字里的版本也照常按黄/绿/红规则识别
const fvYellow = fallbackRow("???", { owner: ["静默猎手"], cost: ["1"], type: ["能力"], rarity: ["稀有"], keywords: ["无"], status: ["无"], version: ["1代"], other: ["可以保留卡牌"] }, { version: "yellow" }, keys8);
const autoFv = stsBuildOcrConditions([fvYellow], keys8, costSignatures, costByLabel);
check("名字未识别兜底：版本格文字「1代」+黄色 → 只允许答案两代都有", autoFv.conds.version.allowed, [["1代", "2代"]]);
// 名字未识别 + 绿/红混用：红格确实排除
const mixedFallback = fallbackRow("???", { owner: ["愚者"], cost: ["1"], type: ["能力"], rarity: ["稀有"], keywords: ["无"], status: ["无"], other: ["可以保留卡牌"] }, { owner: "red", type: "green", other: "green" }, keys7);
const autoMix = stsBuildOcrConditions([mixedFallback], keys7, costSignatures, costByLabel);
ok("名字未识别兜底：红格归属愚者被叉选", sameSet(autoMix.conds.owner.ex, ["愚者"]) && autoMix.conds.owner.values.length === 0, JSON.stringify(autoMix.conds.owner));
// 名字认出来了，但档案的「状态词/其他效果」还没收录：只要彩格文字识别命中，也照样勾/叉选，不能跳过。
const knownNameSparse = {
  questions: [qOf("发掘+")], // 状态词/其他效果仍为 null
  colors: { status: "green", other: "red" },
  texts: { status: { raw: "力量", values: ["力量"] }, other: { raw: "可以抽牌", values: ["可以抽牌"] } },
};
const autoSparse = stsBuildOcrConditions([knownNameSparse], ["status", "other"], costSignatures, costByLabel);
check("名字已识别但状态词未收录：按彩格文字勾选力量", chipView(autoSparse.conds.status), { values: ["力量"], ex: [] });
check("名字已识别但其他效果未收录：按彩格文字叉选可以抽牌", chipView(autoSparse.conds.other), { values: [], ex: ["可以抽牌"] });
ok("稀疏字段按彩格文字命中后不再列为跳过", !autoSparse.warnings.some(w => w.includes("尚未收录")), JSON.stringify(autoSparse.warnings));
ok("稀疏字段条件保留未知行并标缺（未知会在普通分析里排最后）", (() => {
  const known = rows.find(r => r.name === "恶魔形态(+)"); // status=力量, other=[]，应零缺失命中
  const unknown = qOf("祭品(+)"); // status=null, other=null，应保留但标 2 格缺失
  const a = core.stsCondMatch(autoSparse.conds.status, known, dimByKey.status), b = core.stsCondMatch(autoSparse.conds.other, known, dimByKey.other);
  const c = core.stsCondMatch(autoSparse.conds.status, unknown, dimByKey.status), d = core.stsCondMatch(autoSparse.conds.other, unknown, dimByKey.other);
  return a.ok && !a.missing && b.ok && !b.missing && c.missing && d.missing;
})());

// ---------- 5. 未知维度不排除、按未知维度数从少到多排序（与 MC 同口径） ----------
const nullStatusCount = rows.filter(r => r.status == null).length;
const strengthFilter = core.stsFilterRows(rows, [dimByKey.status], { status: { values: ["力量"], ex: [] } });
const strengthKnown = strengthFilter.hits.filter(h => h.gap.length === 0);
const strengthUnknown = strengthFilter.hits.filter(h => h.gap.length === 1);
ok("状态词筛选：已知命中 + 全部未知状态词行都保留", strengthKnown.some(h => h.row.name === "恶魔形态(+)") && strengthUnknown.length === nullStatusCount && strengthFilter.hits.length === strengthKnown.length + nullStatusCount, `known=${strengthKnown.length} unknown=${strengthUnknown.length} expectNull=${nullStatusCount}`);
ok("状态词筛选：未知行排在所有已知命中之后，且标 1 格缺失", strengthFilter.hits.slice(0, strengthKnown.length).every(h => h.gap.length === 0) && strengthFilter.hits.slice(strengthKnown.length).every(h => h.gap.length === 1) && strengthFilter.gapRows === nullStatusCount && strengthFilter.gapCells === nullStatusCount);
ok("状态词筛选：祭品(+) 虽然状态词未知也留在候选里", strengthFilter.hits.some(h => h.row.name === "祭品(+)" && h.gap.length === 1));
// 完全没有任何已知命中时：未知行仍然全部保留，不会返回空结果
const noKnownMatch = core.stsFilterRows(rows, [dimByKey.status], { status: { values: ["不存在"], ex: [] } });
ok("完全没匹配到已知值时：仍保留所有未知状态词行，结果不为空", noKnownMatch.hits.length === nullStatusCount && noKnownMatch.hits.length > 0 && noKnownMatch.hits.every(h => h.gap.length === 1), `hits=${noKnownMatch.hits.length}`);
// 两个稀疏维度同时筛选：已知条件一项都不满足时，二维都未知的行仍保留并标缺 2 格
const sparseTwo = core.stsFilterRows(rows, [dimByKey.status, dimByKey.other], { status: { values: ["力量"], ex: [] }, other: { values: ["可以获得格挡"], ex: [] } });
const gapCounts = sparseTwo.hits.map(h => h.gap.length);
ok("多稀疏维度筛选：已知条件一项都没命中时，二维未知的行仍保留并标缺 2 格", gapCounts.length > 0 && gapCounts.every(n => n === 2), JSON.stringify([...new Set(gapCounts)]));
// 构造同时有 缺0/缺1/缺2 的行，验证「未知维度越多越靠后」的通用排序
const mkSparseRow = (name, status, other) => ({ name, owners: ["测试"], versions: ["1代"], costs: ["1"], costSpecs: [{ energy: "1", star: null }], types: ["技能"], rarities: ["普通"], keywords: [], status, other });
const syntheticRows = [
  mkSparseRow("缺0", ["力量"], ["可以获得格挡"]),
  mkSparseRow("缺1-其他未知", ["力量"], null),
  mkSparseRow("缺1-状态未知", null, ["可以获得格挡"]),
  mkSparseRow("缺2", null, null),
  mkSparseRow("已知但不匹配", ["敏捷"], ["可以获得格挡"]),
];
const sparseOrder = core.stsFilterRows(syntheticRows, [dimByKey.status, dimByKey.other], { status: { values: ["力量"], ex: [] }, other: { values: ["可以获得格挡"], ex: [] } });
check("未知维度排序：缺0 → 缺1 → 缺2，已知不匹配的排除", sparseOrder.hits.map(h => h.row.name + ":" + h.gap.length), ["缺0:0", "缺1-其他未知:1", "缺1-状态未知:1", "缺2:2"]);
check("未知维度统计：缺行数/缺格数正确", { gapRows: sparseOrder.gapRows, gapCells: sparseOrder.gapCells, total: sparseOrder.total }, { gapRows: 3, gapCells: 4, total: 5 });
ok("多稀疏维度筛选：祭品(+) 两维都未知被压到最后并标缺 2 格", sparseTwo.hits.some(h => h.row.name === "祭品(+)" && h.gap.length === 2) && sparseTwo.hits.slice(-1)[0].gap.length === 2);
ok("缺失统计与结果一致", sparseTwo.gapRows === sparseTwo.hits.filter(h => h.gap.length > 0).length && sparseTwo.gapCells === gapCounts.reduce((a, b) => a + b, 0) && sparseTwo.total === rows.length);

console.log(fail ? `\n❌ StS 自检 ${pass} 通过 / ${fail} 失败` : `\n✅ StS 自检 ${pass}/${pass} 全部通过：并集档案、费用近似、版本黄、集合颜色、「无」选项、自动勾/叉选、7/8 列识图、名字失败按彩格兜底`);
process.exit(fail ? 1 : 0);
