// 猜塔卡牌真实回题（用户发布）。TSV 原样分列；同一格内用空格分隔多个取值。
// 第一批带「版本」列；第二批的表格没有版本列，所以 version 为 null。
// 无版本列的行按其余线索匹配；同一线索档同时存在于两代时，两代记录都会得到补充。
export const STS_BATCHES = [
  {
    id: "2026-12-24-a",
    note: "混合玩法回题，9 列（含版本）",
    cols: ["card", "owner", "cost", "type", "rarity", "selfKw", "status", "version", "other"],
    raw: [
      "恶魔形态(+)\t铁甲战士\t3\t能力\t稀有\t无\t力量\t1代 2代\t无",
      "猛虎下山\t观者\t1\t能力\t罕见\t无\t无\t1代\t可以抽牌",
      "刀刃陷阱\t静默猎手\t2\t技能\t稀有\t无\t无\t2代\t可以打出卡牌",
      "自动护盾(+)\t故障机器人\t1\t技能\t罕见\t无\t无\t1代\t可以获得格挡",
      "魔球(+)\t无色\t1\t攻击\t罕见\t无\t无\t2代\t可以增加伤害 可以移动卡牌 多人专属",
      "打击(+)\t亡灵契约师 储君 愚者 故障机器人 观者 铁甲战士 静默猎手\t1\t攻击\t初始\t无\t无\t1代 2代\t无",
      "死者苏生(+)\t亡灵契约师\t3\t技能\t稀有\t消耗\t无\t2代\t召唤",
      "愚行\t诅咒\t不能打出\t诅咒\t诅咒\t不能打出 固有 永恒 虚无\t无\t2代\t无",
      "双重打击(+)\t铁甲战士\t1\t攻击\t普通\t无\t无\t1代 2代\t多段攻击",
      "旋风斩(+)\t铁甲战士\tX\t攻击\t罕见\t无\t无\t1代 2代\t多段攻击 群攻",
      "呀!\t愚者\t1\t能力\t稀有\t无\t无\t2代\t可以获得能量",
    ].join("\n"),
  },
  {
    id: "2026-12-24-b",
    note: "无版本列的识图线索（7 维），8 列",
    cols: ["card", "owner", "cost", "type", "rarity", "selfKw", "status", "other"],
    raw: [
      "暴怒\t观者\t2\t攻击\t初始\t无\t无\t可以切换姿态",
      "重锤(+)\t铁甲战士\t3\t攻击\t稀有\t无\t无\t无",
      "冰寒\t故障机器人\t0\t技能\t罕见\t消耗\t无\t可以生成充能球",
      "萎靡(+)\t静默猎手\tX\t技能\t稀有\t消耗\t力量 失去力量 虚弱\t无",
      "受伤\t诅咒\t不能打出\t诅咒\t诅咒\t不能打出\t无\t无",
      "晕眩\t无色\t不能打出\t状态\t普通\t不能打出 虚无\t无\t无",
    ].join("\n"),
  },
  {
    id: "2026-12-24-c",
    note: "新一批回题：状态卡归属/稀有度为「状态」；含「无」线索值",
    cols: ["card", "owner", "cost", "type", "rarity", "selfKw", "status", "version", "other"],
    raw: [
      "凋萎\t状态\t不能打出\t状态\t状态\t不能打出\t无\t2代\t与受到伤害有关",
      "打击(+)\t亡灵契约师 储君 愚者 故障机器人 观者 铁甲战士 静默猎手\t1\t攻击\t初始\t无\t无\t1代 2代\t无",
      "白噪声\t故障机器人\t1\t技能\t罕见\t消耗\t无\t1代 2代\t可以减少卡牌费用 可以增加卡牌",
      "残影(+)\t静默猎手\t1\t技能\t罕见\t无\t无\t1代 2代\t可以保留格挡 可以获得格挡",
      "发现\t无色\t1\t技能\t罕见\t消耗\t无\t1代 2代\t可以减少卡牌费用 可以增加卡牌",
      "重振精神(+)\t铁甲战士\t1\t技能\t罕见\t无\t无\t1代 2代\t可以消耗卡牌 可以获得格挡",
      "燃烧契约(+)\t铁甲战士\t1\t技能\t罕见\t无\t无\t1代 2代\t可以抽牌 可以消耗卡牌",
    ].join("\n"),
  },
  {
    id: "2026-12-24-d",
    note: "新一批：群攻/重放/姿态/状态词与同名跨代合并线索",
    cols: ["card", "owner", "cost", "type", "rarity", "selfKw", "status", "version", "other"],
    raw: [
      "痛殴(+)\t铁甲战士\t1\t攻击\t稀有\t无\t无\t2代\t可以增加伤害 可以消耗卡牌 多段攻击",
      "暗淡蓝点(+)\t储君\t1\t能力\t罕见\t无\t无\t2代\t可以抽牌",
      "爆发(+)\t静默猎手\t1\t技能\t稀有\t无\t无\t1代 2代\t可以打出卡牌 可以添加重放",
      "必备工具\t静默猎手\t1\t能力\t稀有\t无\t无\t1代 2代\t可以丢弃卡牌 可以抽牌",
      "余像\t静默猎手\t1\t能力\t稀有\t无\t无\t1代 2代\t可以获得格挡",
      "灵动步法(+)\t静默猎手\t1\t能力\t罕见\t无\t敏捷\t1代 2代\t无",
      "精准(+)\t静默猎手\t1\t能力\t罕见\t无\t无\t1代 2代\t可以增加伤害",
      "毒雾(+)\t静默猎手\t1\t能力\t罕见\t无\t中毒\t1代 2代\t群攻",
    ].join("\n"),
  },
  {
    id: "2026-12-24-e",
    note: "新一批：静默猎手常见技能与状态词",
    cols: ["card", "owner", "cost", "type", "rarity", "selfKw", "status", "version", "other"],
    raw: [
      "残影(+)\t静默猎手\t1\t技能\t罕见\t无\t无\t1代 2代\t可以保留格挡 可以获得格挡",
      "爆发(+)\t静默猎手\t1\t技能\t稀有\t无\t无\t1代 2代\t可以打出卡牌 可以添加重放",
      "后空翻(+)\t静默猎手\t1\t技能\t普通\t无\t无\t1代 2代\t可以抽牌 可以获得格挡",
      "斗篷与匕首(+)\t静默猎手\t1\t技能\t普通\t无\t无\t1代 2代\t可以增加卡牌 可以获得格挡",
      "闪躲翻滚(+)\t静默猎手\t1\t技能\t普通\t无\t无\t1代 2代\t可以获得格挡",
      "致命毒药(+)\t静默猎手\t1\t技能\t普通\t无\t中毒\t1代 2代\t无",
    ].join("\n"),
  },
  {
    id: "2026-12-24-f",
    note: "同名跨代合并线索：费用/稀有度/自身词条可能一格多值（计划妥当、本能反应）",
    cols: ["card", "owner", "cost", "type", "rarity", "selfKw", "status", "version", "other"],
    raw: [
      "计划妥当\t静默猎手\t1 2\t能力\t稀有 罕见\t无\t无\t1代 2代\t可以保留卡牌",
      "本能反应(+)\t静默猎手\t3 不能打出\t技能\t罕见\t不能打出 奇巧\t无\t1代 2代\t可以抽牌",
      "催化剂(+)\t静默猎手\t1\t技能\t罕见\t消耗\t中毒\t1代\t无",
    ].join("\n"),
  },
  {
    id: "2026-12-24-g",
    note: "新一批：无版本列；含事件牌（归属=事件）、诅咒、新效果标签",
    cols: ["card", "owner", "cost", "type", "rarity", "selfKw", "status", "other"],
    raw: [
      "呀！\t愚者\t1\t能力\t稀有\t无\t无\t可以获得能量",
      "暗淡蓝点(+)\t储君\t1\t能力\t罕见\t无\t无\t可以抽牌",
      "孢子心灵\t诅咒\t1\t诅咒\t诅咒\t消耗\t无\t无",
      "暗影步\t静默猎手\t1\t技能\t稀有\t无\t无\t可以丢弃卡牌 可以增加伤害",
      "暗影之盾(+)\t故障机器人\t2\t技能\t罕见\t无\t无\t可以生成充能球 可以获得格挡",
      "巩固\t事件\t2\t技能\t事件\t无\t无\t可以增加格挡 可以获得格挡",
    ].join("\n"),
  },
  {
    id: "2026-12-24-h",
    note: "新一批一代数据（无版本列）",
    cols: ["card", "owner", "cost", "type", "rarity", "selfKw", "status", "other"],
    raw: [
      "抢占先机(+)\t静默猎手\t1\t技能\t普通\t无\t无\t可以获得能量",
      "暴怒\t观者\t2\t攻击\t初始\t无\t无\t可以切换姿态",
      "暴雪(+)\t故障机器人\t1\t攻击\t罕见\t无\t无\t群攻",
      "暴走(+)\t铁甲战士\t1\t攻击\t罕见\t无\t无\t可以增加伤害",
      "飞身踢(+)\t铁甲战士\t1\t攻击\t罕见\t无\t易伤\t可以抽牌 可以获得能量",
    ].join("\n"),
  },
  {
    id: "2026-12-24-i",
    note: "新一批混合/二代回题：含辉星费用写法「0 (2辉星)」与铸剑/复制/升级卡牌等效果",
    cols: ["card", "owner", "cost", "type", "rarity", "selfKw", "status", "version", "other"],
    raw: [
      "如水(+)\t观者\t1\t能力\t罕见\t无\t无\t1代\t可以获得格挡",
      "冰川(+)\t故障机器人\t2\t技能\t罕见\t无\t无\t1代 2代\t可以生成充能球 可以获得格挡",
      "超频(+)\t故障机器人\t0\t技能\t罕见\t无\t无\t1代 2代\t可以增加卡牌 可以抽牌",
      "打击(+)\t亡灵契约师 储君 愚者 故障机器人 观者 铁甲战士 静默猎手\t1\t攻击\t初始\t无\t无\t1代 2代\t无",
      "摆手(+)\t观者\t1\t技能\t罕见\t无\t虚弱\t1代\t群攻",
      "呀!\t愚者\t1\t能力\t稀有\t无\t无\t2代\t可以获得能量",
      "锤子时间\t储君\t2\t能力\t稀有\t无\t无\t2代\t多人专属 铸剑",
      "地狱狂徒\t铁甲战士\t2\t能力\t稀有\t无\t无\t2代\t可以打出卡牌",
      "绯红披风(+)\t铁甲战士\t1\t能力\t稀有\t无\t无\t2代\t与失去生命有关 可以获得格挡",
      "好勇斗狠\t铁甲战士\t1\t能力\t稀有\t无\t无\t2代\t可以升级卡牌 可以移动卡牌",
      "坚定不移\t铁甲战士\t2\t能力\t稀有\t无\t无\t2代\t可以增加格挡",
      "哇 横扫(+)\t愚者\t1\t攻击\t普通\t无\t无\t2代\t群攻",
      "电流相生\t故障机器人\t3\t技能\t稀有\t消耗\t无\t2代\t可以生成充能球",
      "类星体(+)\t储君\t0 (2辉星)\t技能\t罕见\t无\t无\t2代\t可以增加卡牌",
      "粒子墙(+)\t储君\t0 (2辉星)\t技能\t罕见\t无\t无\t2代\t可以移动卡牌 可以获得格挡",
      "地形改造(+)\t储君\t1\t技能\t罕见\t无\t活力\t2代\t无",
      "富足\t事件\t1\t技能\t先古\t消耗\t无\t2代\t可以减少卡牌费用 可以增加卡牌",
      "幻景\t亡灵契约师\t2\t技能\t稀有\t消耗\t无\t2代\t可以打出卡牌",
      "活跃气氛(+)\t愚者\t1\t技能\t稀有\t消耗\t无\t2代\t可以增加卡牌",
      "模仿学习(+)\t故障机器人\t1\t技能\t稀有\t消耗\t无\t2代\t可以复制卡牌 可以打出卡牌 多人专属",
    ].join("\n"),
  },
  {
    id: "2026-12-24-j",
    note: "真实截图对应的实际输出：衰朽为衍生/不能打出、会减少能量获取；聚变/超能光束补状态与其他效果",
    cols: ["card", "owner", "cost", "type", "rarity", "selfKw", "status", "version", "other"],
    raw: [
      "衰朽\t衍生\t不能打出\t状态\t状态\t不能打出\t无\t2代\t会减少能量获取",
      "冰寒\t故障机器人\t0\t技能\t罕见\t消耗\t无\t1代 2代\t可以生成充能球",
      "聚变\t故障机器人\t1 2\t技能\t罕见\t消耗\t无\t1代 2代\t可以生成充能球",
      "超能光束(+)\t故障机器人\t2\t攻击\t稀有\t无\t失去集中 集中\t1代 2代\t群攻",
    ].join("\n"),
  },
];

const asTokens = s => {
  const t = String(s ?? "").trim();
  if (!t || t === "无") return [];
  return [...new Set(t.split(/\s+/).filter(Boolean))];
};
// 回题里辉星费用可能写成「0 (2辉星)」，统一成题库里的「0能量+2辉星」。
const asCostTokens = s => {
  const raw = String(s ?? "").trim();
  const m = raw.match(/^(\d+|X)\s*(?:能量)?\s*[（(]\s*(\d+|X)\s*辉星\s*[）)]$/);
  if (m) return [`${m[1]}能量+${m[2]}辉星`];
  return asTokens(raw);
};
export const normStsText = s => String(s ?? "")
  .replace(/！/g, "!").replace(/？/g, "?").replace(/，/g, ",").replace(/：/g, ":")
  .replace(/\s+/g, "");
// 卡名内部可能有空格（如「哇 横扫」）：只把连续空白收成一个空格，不能像 OCR 归一那样删掉。
const normStsCardName = s => String(s ?? "")
  .replace(/！/g, "!").replace(/？/g, "?").replace(/，/g, ",").replace(/：/g, ":")
  .replace(/\s+/g, " ").trim();
export function parseStsCardMark(s) {
  const raw = normStsCardName(s);
  if (raw.endsWith("(+)")) return { baseName: raw.slice(0, -3), mark: "merged" };
  if (raw.endsWith("+")) return { baseName: raw.slice(0, -1), mark: "plus" };
  return { baseName: raw, mark: "base" };
}
export function parseStsBatch(batch) {
  const out = [];
  for (const line of batch.raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells = line.split("\t").map(x => x.trim());
    if (cells.length !== batch.cols.length) throw new Error(`${batch.id}: 列数 ${cells.length} != ${batch.cols.length}: ${line}`);
    const row = { batch: batch.id, raw: line };
    batch.cols.forEach((c, i) => { row[c] = cells[i]; });
    const card = parseStsCardMark(row.card);
    const versions = batch.cols.includes("version") ? asTokens(row.version) : null;
    out.push({
      batch: batch.id,
      card: row.card,
      baseName: card.baseName,
      mark: card.mark,
      owners: asTokens(row.owner),
      cost: row.cost,
      costs: asCostTokens(row.cost),
      type: row.type,
      types: asTokens(row.type),
      rarity: row.rarity,
      rarities: asTokens(row.rarity),
      selfKw: asTokens(row.selfKw),
      status: asTokens(row.status),
      other: asTokens(row.other),
      versions,
    });
  }
  return out;
}
export const STS_REFERENCE = STS_BATCHES.flatMap(parseStsBatch);
