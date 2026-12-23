// 把 tests/sts-reference.mjs 里用户发布的「猜塔卡牌」真实回题写回 data/sts_cards.json。
// 用法：node tests/sts-apply.mjs [--dry]
// 只更新/补充 状态词、其他效果 两个稀疏字段；必要时把原先按已知线索合并的 (+) 拆成基础/升级两条档案。
// 同名跨代的线索在题库里是一张“并集档案”：费用/类型/稀有度/归属/词条/版本都可能一格多值。
// 幂等：重复运行同一批回题不会重复拆行或改坏数据。
import { readFileSync, writeFileSync } from "node:fs";
import { STS_BATCHES, STS_REFERENCE } from "./sts-reference.mjs";

const DRY = process.argv.includes("--dry");
const FILE = "data/sts_cards.json";
const data = JSON.parse(readFileSync(FILE, "utf8"));
const rows = data.rows;
const OWNER_ORDER = ["铁甲战士", "静默猎手", "故障机器人", "观者", "储君", "亡灵契约师", "愚者", "事件", "衍生", "无色", "状态", "诅咒"];
const TYPE_ORDER = ["攻击", "技能", "能力", "诅咒", "状态", "任务"];
const RARITY_ORDER = ["初始", "普通", "稀有", "罕见", "先古", "事件", "特殊", "衍生", "诅咒", "状态", "任务"];
const KW_ORDER = ["无", "不能打出", "固有", "永恒", "虚无", "消耗", "保留", "奇巧"];
const STATUS_ORDER = ["无", "力量", "失去力量", "虚弱", "敏捷", "易伤", "中毒", "荆棘", "多层护甲", "无实体", "仪式", "失去集中", "集中", "人工制品", "金属化", "壁垒", "活力"];
const OTHER_ORDER = ["无", "可以丢弃卡牌", "可以抽牌", "可以复制卡牌", "可以打出卡牌", "可以添加重放", "可以升级卡牌", "可以增加伤害", "可以移动卡牌", "多人专属", "铸剑", "可以减少卡牌费用", "可以增加卡牌", "召唤", "可以获得能量", "可以切换姿态", "可以生成充能球", "可以保留格挡", "可以保留卡牌", "可以消耗卡牌", "多段攻击", "群攻", "与失去生命有关", "可以增加格挡", "可以获得格挡", "与受到伤害有关", "会减少能量获取"];
const STATE_RANK = { base: 0, plus: 1, merged: 2 };
const costSortKey = c => {
  if (/^\d+$/.test(c)) return [0, Number(c), 0, ""];
  const m = String(c).match(/^(\d+|X)能量\+(\d+|X)辉星$/);
  if (m) return [1, m[1] === "X" ? 999 : Number(m[1]), m[2] === "X" ? 999 : Number(m[2]), c];
  if (c === "X") return [2, 0, 0, ""];
  if (c === "不能打出") return [3, 0, 0, ""];
  return [9, 0, 0, c];
};
const cmpCost = (a, b) => { const x = costSortKey(a), y = costSortKey(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || String(x[3]).localeCompare(String(y[3])); };
const canon = (arr, order, keepOrder = false, cmp = null) => {
  const s = new Set(arr || []);
  const known = order.filter(x => s.has(x));
  const rest = [...s].filter(x => !order.includes(x));
  if (!keepOrder) rest.sort(cmp || ((a, b) => a.localeCompare(b, "zh-Hans-CN")));
  return [...known, ...rest];
};
const sameSet = (a, b) => { const x = [...new Set(a || [])].sort(), y = [...new Set(b || [])].sort(); return x.length === y.length && x.every((v, i) => v === y[i]); };
const subsetOf = (a, b) => [...new Set(a || [])].every(x => (b || []).includes(x));
const markState = m => m === "merged" ? "merged" : m === "plus" ? "plus" : "base";
const suffix = s => s === "plus" ? "+" : s === "merged" ? "(+)" : "";
const clone = x => JSON.parse(JSON.stringify(x));
let nextId = Math.max(...rows.map(r => Number(String(r.id).replace(/\D+/g, "")) || 0)) + 1;
const statsLog = { updated: 0, unchanged: 0, split: 0, staleMerged: 0, unmatched: 0 };

// 带版本列的回题（混合玩法）按各字段的完整集合精确匹配；
// 无版本列的回题（仅能看到一代或未展示版本）按可见字段的子集匹配并集档案。
function fieldsMatch(row, ref, ignoreState = false) {
  const stateOk = ignoreState || row.upgradeState === markState(ref.mark) || (ref.mark === "base" && row.upgradeState === "merged");
  if (row.baseName !== ref.baseName || !stateOk) return false;
  const strict = ref.versions != null;
  const test = (rowVals, refVals) => strict ? sameSet(rowVals, refVals) : subsetOf(refVals, rowVals);
  return test(row.owners, ref.owners) && test(row.costs, ref.costs) && test(row.types, ref.types) &&
    test(row.rarities, ref.rarities) && test(row.keywords, ref.selfKw) &&
    (!strict || sameSet(row.versions, ref.versions));
}
const matches = (row, ref) => fieldsMatch(row, ref, false);
const sameExceptState = (row, ref) => fieldsMatch(row, ref, true);

function applyTags(row, ref) {
  const st = canon(ref.status, STATUS_ORDER, true);
  const ot = canon(ref.other, OTHER_ORDER, true);
  const changed = !sameSet(row.status, st) || !sameSet(row.other, ot);
  row.status = st; row.other = ot;
  return changed;
}
function splitMerged(row, ref) {
  const base = clone(row), plus = clone(row);
  base.id = "sts_" + String(nextId++).padStart(4, "0");
  plus.id = "sts_" + String(nextId++).padStart(4, "0");
  base.upgradeState = "base"; base.name = base.baseName; base.status = null; base.other = null;
  plus.upgradeState = "plus"; plus.name = plus.baseName + "+"; plus.status = null; plus.other = null;
  // 来源标记只是审计信息；新拆出来的升级版暂无回题数据，保持未知（null）等待补充。
  base.sourceIds = (base.sourceIds || []).map(x => x + ":split-base");
  plus.sourceIds = (plus.sourceIds || []).map(x => x + ":split-plus");
  const i = rows.indexOf(row);
  rows.splice(i, 1, base, plus);
  applyTags(base, ref);
  return base;
}

for (const ref of STS_REFERENCE) {
  let hits = rows.filter(r => matches(r, ref));
  if (!hits.length) {
    // 早先的回题把这张牌合并成 (+)，后来的回题把它拆成基础/升级两条；旧的 (+) 回题视为已被取代。
    if (ref.mark === "merged" && rows.some(r => r.upgradeState === "base" && sameExceptState(r, ref)) &&
        rows.some(r => r.upgradeState === "plus" && sameExceptState(r, ref))) {
      statsLog.staleMerged++;
      continue;
    }
    statsLog.unmatched++;
    console.log(`⚠ 未匹配：${ref.batch} ${ref.card}（${ref.owners.join("+")} / ${ref.cost} / ${ref.type} / ${ref.rarity} / ${ref.selfKw.join("+") || "无"}）`);
    continue;
  }
  if (ref.mark === "base") {
    // 已知线索本来相同、但真实回题显示基础名后没有 (+)，说明升级后某些标签变了：拆档。
    for (const row of [...hits]) {
      if (row.upgradeState === "merged" && rows.includes(row)) {
        splitMerged(row, ref);
        statsLog.split++;
      }
    }
    hits = rows.filter(r => matches(r, ref));
  }
  for (const row of hits) {
    if (applyTags(row, ref)) statsLog.updated++; else statsLog.unchanged++;
  }
}

// 重新排序并编号，使输出稳定、便于 diff。
rows.sort((a, b) => a.baseName.localeCompare(b.baseName, "zh-Hans-CN") || STATE_RANK[a.upgradeState] - STATE_RANK[b.upgradeState] ||
  JSON.stringify([a.costs, a.types, a.rarities, a.owners, a.versions, a.keywords, a.status, a.other]).localeCompare(JSON.stringify([b.costs, b.types, b.rarities, b.owners, b.versions, b.keywords, b.status, b.other])));
rows.forEach((r, i) => {
  r.id = "sts_" + String(i + 1).padStart(4, "0");
  r.owners = canon(r.owners, OWNER_ORDER, true);
  r.versions = canon(r.versions, ["1代", "2代"], true);
  r.costs = canon(r.costs, [], false, cmpCost);
  r.types = canon(r.types, TYPE_ORDER, true);
  r.rarities = canon(r.rarities, RARITY_ORDER, true);
  r.keywords = canon(r.keywords, KW_ORDER, true);
  if (r.status != null) r.status = canon(r.status, STATUS_ORDER, true);
  if (r.other != null) r.other = canon(r.other, OTHER_ORDER, true);
  r.name = r.baseName + suffix(r.upgradeState);
});

const allCosts = [...new Set(rows.flatMap(r => r.costs))];
const stats = {
  total: rows.length,
  byVersion: rows.reduce((m, r) => { for (const v of r.versions) m[v] = (m[v] || 0) + 1; return m; }, {}),
  byState: rows.reduce((m, r) => { m[r.upgradeState] = (m[r.upgradeState] || 0) + 1; return m; }, {}),
  withStatus: rows.filter(r => r.status != null).length,
  withOther: rows.filter(r => r.other != null).length,
  byCost: allCosts.sort(cmpCost).reduce((m, c) => { m[c] = rows.filter(r => r.costs.includes(c)).length; return m; }, {}),
  owners: canon(rows.flatMap(r => r.owners), OWNER_ORDER, true),
  types: canon(rows.flatMap(r => r.types), TYPE_ORDER, true),
  rarities: canon(rows.flatMap(r => r.rarities), RARITY_ORDER, true),
  keywordOpts: canon(rows.flatMap(r => r.keywords.length ? r.keywords : ["无"]), KW_ORDER, true),
  statusOpts: canon(rows.flatMap(r => r.status == null ? [] : (r.status.length ? r.status : ["无"])), STATUS_ORDER, true),
  otherOpts: canon(rows.flatMap(r => r.other == null ? [] : (r.other.length ? r.other : ["无"])), OTHER_ORDER, true),
};
data.meta.stats = stats;
data.meta.updatedAt = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(new Date());
data.meta.batches = STS_BATCHES.map(b => b.id);
console.log(`${DRY ? "（预览）" : ""}回题 ${STS_REFERENCE.length} 行：更新 ${statsLog.updated} 行，未变 ${statsLog.unchanged} 行，拆档 ${statsLog.split} 组，旧合并题已被拆档取代 ${statsLog.staleMerged} 行，未匹配 ${statsLog.unmatched} 行`);
console.log(`题库 ${stats.total} 条；含状态词 ${stats.withStatus} / 含其他效果 ${stats.withOther}；状态词选项 ${stats.statusOpts.join("、")}；其他效果选项 ${stats.otherOpts.length} 个`);
if (!DRY) { writeFileSync(FILE, JSON.stringify(data, null, 2) + "\n"); console.log("已写回 " + FILE); }
else if (statsLog.split || statsLog.updated) console.log("去掉 --dry 运行即可写回。");
