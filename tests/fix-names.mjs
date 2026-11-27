// 用 enName / id 修整中文名：早期抓取把整族名字截断成了「颜色」「船」「挽具」「铜块」「珊瑚块」
// 这类单个词，同一个名字对应好几行不同的东西，前端列表里没法区分，也不符合
// 「相似选项命名应该一致」的口径。这里按前缀（颜色/木种/氧化状态）重新拼名字。
// 用法：node tests/fix-names.mjs [--dry]
// 幂等：名字已经正确时不会改动任何东西。
import { readFileSync, writeFileSync } from "node:fs";

const dry = process.argv.includes("--dry");

const COLOR = {
  white: "白色",
  orange: "橙色",
  magenta: "品红色",
  "light blue": "淡蓝色",
  yellow: "黄色",
  lime: "黄绿色",
  pink: "粉红色",
  gray: "灰色",
  "light gray": "淡灰色",
  cyan: "青色",
  purple: "紫色",
  blue: "蓝色",
  brown: "棕色",
  green: "绿色",
  red: "红色",
  black: "黑色",
};
const WOOD = {
  oak: "橡木",
  spruce: "云杉木",
  birch: "白桦木",
  jungle: "丛林木",
  acacia: "金合欢木",
  cherry: "樱花木",
  "dark oak": "深色橡木",
  "pale oak": "苍白橡木",
  mangrove: "红树木",
  bamboo: "竹",
  crimson: "绯红",
  warped: "诡异",
};

// enName → 正确中文名（拼不出来就返回 null，保持原样）
function wantItemName(en) {
  const s = String(en || "").trim();
  if (!s) return null;

  // 「<颜色> Dye / Harness / Bundle / Egg」（蛋按官方叫「<颜色>鸡蛋」）
  const col = /^(.*?) (Dye|Harness|Bundle|Egg)$/i.exec(s);
  if (col) {
    const c = COLOR[col[1].toLowerCase()];
    const kind = { dye: "染料", harness: "挽具", bundle: "收纳袋", egg: "鸡蛋" }[col[2].toLowerCase()];
    if (c && kind) return c + kind;
  }

  // 船：<木种> Boat / Boat with Chest；竹筏单列（zh 里是「竹筏」不是「竹船」）
  const boat = /^(.*?) (Boat|Boat with Chest|Raft|Raft with Chest)$/i.exec(s);
  if (boat) {
    const w = WOOD[boat[1].toLowerCase()];
    const isRaft = /^Raft/i.test(boat[2]);
    const withChest = /with Chest$/i.test(boat[2]);
    if (w) {
      if (isRaft) return withChest ? "竹筏运输船" : "竹筏";
      return withChest ? w + "运输船" : w + "船";
    }
  }

  // 空地图（map）与已填充地图（filled_map）要能分开检索
  if (/^Empty Map$/i.test(s)) return "空地图";

  return null;
}

// ---------- 方块：铜的氧化/涂蜡族 ----------
const COPPER_BASE = {
  copper: "铜块",
  copper_block: "铜块",
  cut_copper: "切制铜块",
  chiseled_copper: "雕纹铜块",
  cut_copper_stairs: "切制铜楼梯",
  cut_copper_slab: "切制铜台阶",
  copper_door: "铜门",
  copper_trapdoor: "铜活板门",
  copper_grate: "铜格栅",
  copper_bulb: "铜灯",
  copper_chest: "铜箱子",
  copper_golem_statue: "铜傀儡像",
  copper_bars: "铜栏杆",
  copper_chain: "铜链",
  copper_lantern: "铜灯笼",
  lightning_rod: "避雷针",
};
const COPPER_STATE = { exposed: "斑驳的", weathered: "风化的", oxidized: "氧化的" };

// ---------- 方块：珊瑚族 ----------
const CORAL_COLOR = { tube: "管", brain: "脑纹", bubble: "气泡", fire: "火", horn: "鹿角" };
const CORAL_KIND = { "": "珊瑚", _block: "珊瑚块", _fan: "珊瑚扇", _wall_fan: "珊瑚墙扇" };

// ---------- 方块：一次性点名的错名/截断名 ----------
const BLOCK_FIX = {
  void_air: "虚空空气",
  cave_air: "洞穴空气",
  stone_pressure_plate: "石质压力板",
  stone_button: "石质按钮",
  tall_seagrass: "高海草",
  kelp_plant: "海带植株",
  weeping_vines_plant: "垂泪藤植株",
  twisting_vines_plant: "缠怨藤植株",
  cave_vines: "洞穴藤蔓",
  cave_vines_plant: "洞穴藤蔓植株",
  big_dripleaf_stem: "大型垂滴叶茎",
  warped_hyphae: "诡异菌核",
  stripped_warped_hyphae: "去皮诡异菌核",
  crimson_hyphae: "绯红菌核",
  stripped_crimson_hyphae: "去皮绯红菌核",
  repeating_command_block: "循环命令方块",
  chain_command_block: "连锁命令方块",
  large_amethyst_bud: "大型紫水晶芽",
  medium_amethyst_bud: "中型紫水晶芽",
  small_amethyst_bud: "小型紫水晶芽",
  ochre_froglight: "赭黄蛙明灯",
  verdant_froglight: "青翠蛙明灯",
  pearlescent_froglight: "珠光蛙明灯",
  infested_stone: "虫蚀的石头",
  infested_cobblestone: "虫蚀的圆石",
  infested_stone_bricks: "虫蚀的石砖",
  infested_mossy_stone_bricks: "虫蚀的苔石砖",
  infested_cracked_stone_bricks: "虫蚀的裂纹石砖",
  infested_chiseled_stone_bricks: "虫蚀的雕纹石砖",
  infested_deepslate: "虫蚀的深板岩",
  stone_brick_stairs: "石砖楼梯",
  stone_brick_slab: "石砖台阶",
  bamboo_mosaic_stairs: "竹马赛克楼梯",
  bamboo_mosaic_slab: "竹马赛克台阶",
  red_sandstone_stairs: "红砂岩楼梯",
  red_sandstone_slab: "红砂岩台阶",
  red_sandstone_wall: "红砂岩墙",
  red_nether_bricks: "红色下界砖块",
  red_nether_brick_stairs: "红色下界砖楼梯",
  red_nether_brick_slab: "红色下界砖台阶",
  red_nether_brick_wall: "红色下界砖墙",
  nether_brick_fence: "下界砖栅栏",
  polished_blackstone_pressure_plate: "磨制黑石压力板",
  polished_blackstone_button: "磨制黑石按钮",
};

/** 由 id/同族行推出的方块正确名（只处理规则明确、整族被截断的那些） */
function wantBlockName(row, byId) {
  if (BLOCK_FIX[row.id]) return BLOCK_FIX[row.id];

  // 铜：<waxed_><state_>copper… → [涂蜡的][斑驳的]铜块…
  const cu = /^(waxed_)?(?:(exposed|weathered|oxidized)_)?(.+)$/.exec(row.id);
  if (cu && COPPER_BASE[cu[3]]) {
    return (cu[1] ? "涂蜡的" : "") + (cu[2] ? COPPER_STATE[cu[2]] : "") + COPPER_BASE[cu[3]];
  }

  // 珊瑚：<dead_><color>_coral[_block|_fan|_wall_fan]
  const co = /^(dead_)?(tube|brain|bubble|fire|horn)_coral(_block|_fan|_wall_fan)?$/.exec(row.id);
  if (co) return (co[1] ? "失活的" : "") + CORAL_COLOR[co[2]] + CORAL_KIND[co[3] ?? ""];

  // 木头/菌核：<stripped_><wood>_wood 与同前缀的 _log 同名，改成「…木」
  const wd = /^(stripped_)?(.+)_wood$/.exec(row.id);
  if (wd) {
    const log = byId.get(`${wd[1] ?? ""}${wd[2]}_log`);
    if (log && /原木$/.test(log.name)) return log.name.replace(/原木$/, "");
    const stem = byId.get(`${wd[1] ?? ""}${wd[2]}_stem`);
    if (stem && /菌柄$/.test(stem.name)) return stem.name.replace(/菌柄$/, "菌核");
  }

  // 深层矿：deepslate_x_ore → 深层 + 浅层同族名
  const ds = /^deepslate_(.+_ore)$/.exec(row.id);
  if (ds && byId.has(ds[1])) return "深层" + byId.get(ds[1]).name;

  // 展示架：<wood>_shelf → 橡木展示架…
  const sh = /^(.+)_shelf$/.exec(row.id);
  if (sh && WOOD[sh[1].replace(/_/g, " ")]) return WOOD[sh[1].replace(/_/g, " ")] + "展示架";

  return null;
}

const TABLES = ["blocks", "mobs", "items"];
const files = { blocks: "data/blocks.json", mobs: "data/mobs.json", items: "data/items.json" };

let total = 0;
for (const table of TABLES) {
  const d = JSON.parse(readFileSync(files[table], "utf8"));
  const byId = new Map(d.rows.map((r) => [r.id, r]));
  const changes = [];
  for (const r of d.rows) {
    const want = table === "items" ? wantItemName(r.enName) : table === "blocks" ? wantBlockName(r, byId) : null;
    if (!want || want === r.name) continue;
    changes.push(`${r.name} → ${want}   (${r.enName || r.id})`);
    r.name = want;
  }
  // 改完仍重名（且英文名也不同）说明还有截断没修到
  const seen = new Map();
  for (const r of d.rows) {
    const k = r.name;
    if (!seen.has(k)) seen.set(k, new Set());
    seen.get(k).add((r.enName || "").toLowerCase());
  }
  const left = [...seen].filter(([, s]) => s.size > 1);
  total += changes.length;
  console.log(`[${table}] 改名 ${changes.length} 处 · 仍有同名不同物的组 ${left.length}`);
  for (const c of changes.slice(0, 8)) console.log("  " + c);
  if (changes.length > 8) console.log(`  … 其余 ${changes.length - 8} 处`);
  if (!dry && changes.length) writeFileSync(files[table], JSON.stringify(d, null, "\t") + "\n");
}

console.log(
  dry
    ? `\n（--dry，共 ${total} 处未写回）`
    : `\n共改名 ${total} 处。下一步：node tests/apply-answers.mjs → node tests/calibrate.mjs → node tests/verify.mjs → node build.mjs`,
);
