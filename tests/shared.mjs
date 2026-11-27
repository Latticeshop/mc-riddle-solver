// 校准/写回共用的口径定义：词表归一、答案名→数据行解析、维度字段映射
import { readFileSync } from "node:fs";

export const loadData = (f) =>
  JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8"));
export const DATA = {
  blocks: loadData("blocks.json").rows,
  mobs: loadData("mobs.json").rows,
  items: loadData("items.json").rows,
};
export const VERSIONS = loadData("versions.json");

// ---------- 词表归一（答案侧与数据侧都过一遍，保证幂等） ----------
export const VAL_ALIAS = new Map([
  ["食物与饮料", "食物与饮品"],
  ["红石相关方块", "红石方块"],
  ["箱子掉落", "容器战利品"],
  ["容器", "容器战利品"],
  ["容器掉落", "容器战利品"],
  ["烧炼", "熔炼"],
  // 数据侧历史写法 → 答案口径
  ["工作台（无序）", "工作台"],
  ["工作台(无序)", "工作台"],
  ["高炉", "熔炉"],
]);
export const normVal = (v) => VAL_ALIAS.get(v) ?? v;
/** 按列归一：列里给了 alias 就用列自己的，否则走总表 */
export const normCol = (v, alias) => alias?.[v] ?? VAL_ALIAS.get(v) ?? v;

// 答案里的合并条目 → 数据里的具体行
export const NAME_ALIAS = {
  萤石: "荧石",
  岩浆桶: "熔岩桶",
  地图: "空地图",
  // 官方语言文件写「黏」，答案常写「粘」
  粘性活塞: "黏性活塞",
  角珊瑚: "鹿角珊瑚",
  角珊瑚块: "鹿角珊瑚块",
  角珊瑚扇: "鹿角珊瑚扇",
};
export const NAME_GROUP = {
  // 生物桶不含这些「非生物」桶（数据里 lava 叫「熔岩桶」，别再写「岩浆桶」）
  生物桶: (r) =>
    /桶$/.test(r.name) &&
    !["水桶", "熔岩桶", "岩浆桶", "奶桶", "铁桶", "细雪桶"].includes(r.name),
  // 「多变种」条目：答案按家族给，数据里是各变体行
  矛: (r) => /矛$/.test(r.name),
  旗帜图案: (r) =>
    /旗帜图案$/.test(r.name) ||
    ["地球", "涡流", "旋风", "砖纹", "波纹边"].includes(r.name),
  // 数据里整族叫「<生物名>刷怪蛋」，答案只给「刷怪蛋」
  刷怪蛋: (r) => /刷怪蛋$/.test(r.name),
  // 鸡蛋三变种（1.21.9 起的冷/暖鸡：鸡蛋、蓝色鸡蛋、棕色鸡蛋）答案按家族给
  鸡蛋: (r) => /^(蓝色|棕色)?鸡蛋?$/.test(r.name),
  // 「木头」= 六面树皮方块（橡木/云杉木/…/绯红菌核），和「原木」是两组不同的方块
  木头: (r) => /_wood$|_hyphae$/.test(r.id || ""),
  // 坐垫 16 色（26.3 新增）
  坐垫: (r) => /_cushion$/.test(r.id || ""),
  // 运输船 = 各木种「XX运输船」（含竹筏运输船）
  运输船: (r) => /运输船$/.test(r.name),
  // 染料 16 色
  染料: (r) => /染料$/.test(r.name),
  // 物品展示框 = 物品展示框 + 荧光物品展示框
  物品展示框: (r) => /物品展示框$/.test(r.name),
  // 试炼钥匙 = 试炼钥匙 + 不祥试炼钥匙
  试炼钥匙: (r) => /试炼钥匙$/.test(r.name),
  // 收纳袋 = 未染色 + 16 色
  收纳袋: (r) => /收纳袋$/.test(r.name),
  // ---- 方块家族（答案「XX（多变种）」）----
  下界砖块: (r) => /下界砖块$/.test(r.name),
  石砖: (r) => /^(苔|裂纹|雕纹)?石砖$/.test(r.name),
  玄武岩: (r) => /玄武岩$/.test(r.name),
  磨制黑石: (r) => /磨制黑石/.test(r.name),
  青金石矿石: (r) => /青金石矿石$/.test(r.name),
  铁矿石: (r) => /铁矿石$/.test(r.name),
  树脂砖块: (r) => /树脂砖块$/.test(r.name),
  木活板门: (r) => /活板门$/.test(r.name) && !/铜/.test(r.name),
  活塞: (r) => /^(黏性|粘性)?活塞$/.test(r.name),
  铁砧: (r) => /铁砧$/.test(r.name),
  珊瑚块: (r) => /^(管|脑纹|气泡|火|鹿角)珊瑚块$/.test(r.name),
  沙子: (r) => /^(沙子|红沙)$/.test(r.name),
  台阶: (r) => /台阶$/.test(r.name),
  床: (r) => /床$/.test(r.name) && r.id !== "bed", // 只留「XX床」，不含床尾等零件
  蛋糕: (r) => /蛋糕$/.test(r.name),
  花: (r) =>
    [
      "蒲公英", "金蒲公英", "虞美人", "绒球葱", "蓝花美耳草", "红色郁金香", "橙色郁金香",
      "白色郁金香", "粉红色郁金香", "滨菊", "矢车菊", "铃兰", "仙人掌花", "向日葵", "丁香",
      "玫瑰丛", "牡丹", "张开的眼眸花", "闭合的眼眸花", "凋灵玫瑰", "火把花",
    ].includes(r.name),
  // ---- 物品家族：工具/武器的「材质 + 种类」命名 ----
  斧: (r) => /斧$/.test(r.name),
};

export const YESNO = { 是: "yes", 否: "no", 部分: "partial" };
export const triOf = (cn) => YESNO[cn] ?? null;
export const triCn = (v) =>
  v === "yes"
    ? "是"
    : v === "no"
      ? "否"
      : v === "partial"
        ? "部分"
        : v == null
          ? "缺失"
          : String(v);
export const splitList = (s) =>
  String(s ?? "")
    .split(/[、,，]/)
    .map((x) => x.trim())
    .filter(Boolean);
export const normVer = (s) =>
  String(s ?? "")
    .replace(/^Alpha v/, "Alpha ")
    .replace(/^Beta v/, "Beta ")
    .trim();
export const patchOf = (a, b) => {
  const ma = /^(\d+\.\d+)\.\d+$/.exec(a),
    mb = /^(\d+\.\d+)\.\d+$/.exec(b);
  if (ma && mb) return ma[1] === mb[1];
  if (ma && ma[1] === b) return true;
  if (mb && mb[1] === a) return true;
  return false;
};
/** 「3」「3～4.5」「0.6↑」「-1」→ {lo,hi,test} */
export function parseRange(s) {
  const t = String(s ?? "").trim();
  const nums = (t.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (!nums.length) return null;
  const lo = nums[0],
    hi = nums.length > 1 ? nums[1] : t.includes("↑") ? Infinity : lo;
  return {
    lo,
    hi,
    raw: t,
    test: (v) => v != null && v >= lo - 1e-3 && v <= hi + 1e-3,
  };
}
export const numOf = (v) =>
  v == null || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : null;

// ---------- 维度定义：key = data 字段，kind = 比较/写入方式 ----------
export const SPECS = {
  blocks: {
    renewable: { label: "可再生性", key: "renewable", kind: "tri" },
    tool: { label: "工具", key: "tool", kind: "set" },
    luminance: { label: "发光性", key: "luminance", kind: "tri" },
    fullBlock: { label: "完整方块", key: "fullBlock", kind: "tri" },
    drops: { label: "掉落物", kind: "drops" },
    hardness: { label: "硬度", key: "hardness", kind: "num" },
    transparency: { label: "透明性", key: "transparency", kind: "tri" },
    category: { label: "创造模式分类", key: "creativeCategory", kind: "set" },
    how: { label: "获取方式", key: "obtain", kind: "set", emptyTok: "无" },
    version: { label: "初始版本", kind: "ver" },
  },
  mobs: {
    health: { label: "生命值", kind: "health" },
    behavior: { label: "行为", key: "behavior", kind: "set" },
    spawn: { label: "生成方式", key: "spawn", kind: "set" },
    category: { label: "分类", key: "category", kind: "set", emptyTok: "无" },
    height: { label: "高度", key: "height", kind: "num" },
    version: { label: "初始版本", kind: "ver" },
  },
  items: {
    renewable: { label: "可再生性", key: "renewable", kind: "tri" },
    stack: { label: "堆叠数量", key: "stackSize", kind: "num" },
    rarity: { label: "稀有度", key: "rarity", kind: "str" },
    obtain: { label: "获得方式", key: "obtain", kind: "set" },
    usage: { label: "用途", key: "usage", kind: "set" },
    category: { label: "库存类别", key: "inventoryCategory", kind: "set" },
    craft: { label: "合成方式", key: "craft", kind: "set", emptyTok: "无" },
    itemDrop: {
      label: "掉落方式",
      key: "itemDrop",
      kind: "set",
      emptyTok: "无",
      alias: {
        容器: "容器",
        容器战利品: "容器",
        箱子掉落: "容器",
        容器掉落: "容器",
      },
    },
    version: { label: "初始版本", kind: "ver" },
  },
};

/** 答案名 → 数据行：先精确，再别名/分组，最后允许 ≤3 字的材质前缀 */
export function resolve(table, name) {
  const rows = DATA[table];
  const n = NAME_ALIAS[name] ?? name;
  const exact = rows.filter((r) => r.name === n);
  // 分组命中比精确命中更全时优先用分组（如答案「矛」→ 7 种矛，而数据里恰好有一行就叫「矛」）
  if (NAME_GROUP[name]) {
    const g = rows.filter(NAME_GROUP[name]);
    if (g.length > exact.length) return g;
  }
  if (exact.length) return exact;
  if (NAME_GROUP[name]) {
    const g = rows.filter(NAME_GROUP[name]);
    if (g.length) return g;
  }
  const n2 = normVal(n);
  const near = rows.filter(
    (r) =>
      r.name !== n &&
      normVal(r.name) !== n2 &&
      r.name.endsWith(n) &&
      r.name.length - n.length <= 3,
  );
  if (near.length) return near;
  return rows.filter((r) => normVal(r.name) === n2);
}

/** 合并条目只写「代表行」：优先与答案最贴近的行（命中维度多者），再看是否精确同名/来自 wiki 命名
 *  avoid = 自己也有专属答案的条目名（如「火把花」），避免把泛化答案（「花」）写到它上面又被覆盖
 *  避免把「台阶」的答案覆盖到 40 个台阶变体（各变体的首现版本/硬度本来就不一样） */
export function primary(table, name, ansRow, avoid) {
  let cands = resolve(table, name);
  if (!cands.length) return null;
  if (avoid && avoid.size) {
    const free = cands.filter((c) => !avoid.has(c.name));
    if (free.length) cands = free;
  }
  const n = NAME_ALIAS[name] ?? name;
  const rank = (c) => {
    const s = ansRow ? scoreRow(table, c, ansRow) : { hit: 0 };
    return [s.hit, c.name === n ? 1 : 0, c.nameSrc === "wiki" ? 1 : 0];
  };
  const ranked = cands.map((c) => ({ c, r: rank(c) }));
  ranked.sort((a, b) => {
    for (let i = 0; i < a.r.length; i++)
      if (a.r[i] !== b.r[i]) return b.r[i] - a.r[i];
    return 0;
  });
  return ranked[0].c;
}

/** 按答案版本名找 versions.json 里的条目（带 k 索引） */
export function versionOf(answer) {
  const want = normVer(answer);
  const list = VERSIONS.versions ?? VERSIONS;
  let i = list.findIndex((v) => normVer(v.id ?? v) === want);
  if (i < 0) i = list.findIndex((v) => patchOf(normVer(v.id ?? v), want));
  if (i < 0) return null;
  const v = list[i];
  const id = v.id ?? v;
  return {
    k: v.k ?? i,
    id,
    raw: want,
    src: "reference 答案",
    confidence: "answer",
  };
}

// ---------- 比较器（calibrate 与 apply-answers 共用） ----------
export const J = (st, mine, note) => ({ st, mine, note });

export function setCmp(c, key, answer, emptyTok, alias) {
  const arr = splitList(answer).filter((x) => x && x !== "多种掉落物");
  const want = [
    ...new Set(arr.filter((x) => x !== emptyTok).map((x) => normCol(x, alias))),
  ];
  const v = c[key];
  const have =
    v == null
      ? null
      : (Array.isArray(v) ? v : [v])
          .map((x) => normCol(x, alias))
          .filter((x) => x && x !== emptyTok);
  if (!want.length) {
    // 答案为「无」：数据为空/未填/占位「无」都算过
    return !have || !have.length
      ? J("ok")
      : J("bad", have.join("、"), "答案是无");
  }
  if (!have || !have.length) return J("todo", "数据缺失");
  const missing = want.filter((w) => !have.includes(w));
  const extra = have.filter((h) => !want.includes(h));
  return missing.length || extra.length
    ? J(
        "bad",
        have.join("、"),
        `缺 ${missing.join("、") || "-"}｜多 ${extra.join("、") || "-"}`,
      )
    : J("ok");
}

export function dropsCmp(c, answer) {
  const arr = splitList(answer);
  if (!arr.length) return J("todo", "答案未填");
  const empty = arr.includes("无");
  const multi = arr.includes("多种掉落物");
  const hasSelf = arr.includes("自身");
  const others = [
    ...new Set(
      arr
        .filter((x) => x !== "自身" && x !== "多种掉落物" && x !== "无")
        .map(normVal),
    ),
  ];

  const bin = Array.isArray(c.blockDrop)
    ? c.blockDrop
    : c.blockDrop == null
      ? null
      : [c.blockDrop];
  const list = Array.isArray(c.blockDropList)
    ? c.blockDropList
        .map(normVal)
        .filter((x) => x && x !== "无" && x !== "自身")
    : null;

  if (empty) {
    return (bin == null || !bin.length) && (!list || !list.length)
      ? J("ok")
      : J("bad", `二元=${(bin || []).join("、") || "-"}`, "答案是无");
  }
  if (bin == null) return J("todo", "二元缺失");
  const wantBin = ["自身", "非自身"].filter((v) =>
    v === "自身" ? hasSelf : others.length > 0 || multi,
  );
  const haveBin = ["自身", "非自身"].filter((v) => bin.includes(v));
  if (wantBin.join() !== haveBin.join())
    return J(
      "bad",
      `二元=${haveBin.join("、") || "-"}`,
      `应为 ${wantBin.join("、") || "-"}`,
    );
  if (multi || !others.length) return J("ok"); // 多种掉落物不穷举 / 只掉自身
  if (!list || !list.length)
    return J("todo", `二元=${haveBin.join("、")}`, "具体清单待补");
  const missing = others.filter((w) => !list.includes(w));
  const extra = list.filter((h) => !others.includes(h));
  return missing.length || extra.length
    ? J(
        "bad",
        list.join("、"),
        `缺 ${missing.join("、") || "-"}｜多 ${extra.join("、") || "-"}`,
      )
    : J("ok");
}

/** 单个候选行的比较 */
export function cmp1(c, spec, ans) {
  const key = spec.key;
  switch (spec.kind) {
    case "tri": {
      const want = YESNO[ans];
      const v = c[key] ?? null;
      return v == null
        ? J("todo", "数据缺失")
        : v === want
          ? J("ok")
          : J("bad", triCn(v));
    }
    case "set":
      return setCmp(c, key, ans, spec.emptyTok, spec.alias);
    case "str": {
      const v = String(c[key] ?? "").trim();
      return !v ? J("todo", "数据缺失") : v === ans ? J("ok") : J("bad", v);
    }
    case "num": {
      const r = parseRange(ans);
      if (!r) return J("todo", `答案无法解析：${ans}`);
      const v = numOf(c[key]);
      return v == null
        ? J("todo", "数据缺失")
        : r.test(v)
          ? J("ok")
          : J("bad", v);
    }
    case "health": {
      const r = parseRange(ans);
      if (!r) return J("todo", `答案无法解析：${ans}`);
      const k = Array.isArray(c.healthRange)
        ? c.healthRange
        : c.health != null
          ? [c.health, c.health]
          : null;
      if (!k) return J("todo", "数据缺失");
      const want = r.hi === Infinity ? [r.lo, r.lo] : [r.lo, r.hi];
      const mine = k[0] === k[1] ? k[0] : `${k[0]}~${k[1]}`;
      return k[0] === want[0] &&
        (Number.isFinite(k[1]) ? k[1] : k[0]) === want[1]
        ? J("ok")
        : J("bad", mine);
    }
    case "drops":
      return dropsCmp(c, ans);
    case "ver": {
      const v = normVer(c.firstVersion?.id ?? c.firstVersion);
      if (!v) return J("todo", "数据缺失");
      const want = normVer(ans);
      if (v === want) return J("ok");
      return patchOf(v, want) ? J("soft", v, `答案 ${want}`) : J("bad", v);
    }
    default:
      return J("todo", `未知类型：${spec.kind}`);
  }
}

/** 合并条目（台阶/剑/鱼/木头…）：任一候选行对得上即算对，取最接近的结果展示 */
export function compare(cands, spec, answer) {
  const ans = String(answer ?? "").trim();
  if (!ans) return J("todo", "答案未填");
  if (cands.length === 1) return cmp1(cands[0], spec, ans);
  const rs = cands.map((c) => cmp1(c, spec, ans));
  const hit = rs.find((r) => r.st === "ok") ?? rs.find((r) => r.st === "soft");
  if (hit) return hit;
  const bad = rs.find((r) => r.st === "bad");
  if (bad) return bad;
  return rs.find((r) => r.st === "todo") ?? rs[0];
}

/** 答案写了几个维度、其中几个已经对得上 —— 用来挑最贴近答案的代表行 */
export function scoreRow(table, row, ansRow) {
  let hit = 0,
    n = 0;
  for (const col of Object.keys(SPECS[table])) {
    if (!(col in ansRow) || !ansRow[col]) continue;
    n++;
    const r = cmp1(row, SPECS[table][col], String(ansRow[col]).trim());
    if (r.st === "ok" || r.st === "soft") hit++;
  }
  return { hit, n };
}
