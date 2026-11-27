// 从 Mojang 官方语言文件（zh_cn）补齐 data/*.json 里缺失的条目。
// 权威来源：version_manifest → 版本 json → assetIndex → minecraft/lang/zh_cn.json
//   （物品 id = item.minecraft.<id>，方块 id = block.minecraft.<id>；中/英文名以官方为准）
// 用法：node tests/sync-official.mjs [--dry] [--version 26.3]
// 规则：
//   - data 里已有同 id 或同中文名 → 跳过（本表的 id 口径与官方语言文件不完全一致，
//     例如陶片在本表是 archer_pottery_sherd、官方语言文件里另有 *_pottery_shard 键）
//   - 新增行只填 id / 中文名 / nameSrc，其余维度留空（等答案数据补），
//     这样"最新版本有的东西"在表里存在，但不会凭空编造可再生性、硬度这些值。
//   - 网络文件缓存在 logs/cache/（已 gitignore），离线重跑用缓存。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const dry = process.argv.includes("--dry");
const argVer = (() => {
  const i = process.argv.indexOf("--version");
  return i > 0 ? process.argv[i + 1] : null;
})();

const CACHE = "./logs/cache";
const MANIFEST = `${CACHE}/manifest.json`;
const MANIFEST_URL = "https://launchermeta.mojang.com/mc/game/version_manifest_v2.json";
const ASSET_BASE = "https://resources.download.minecraft.net";

mkdirSync(CACHE, { recursive: true });

async function manifest() {
  if (existsSync(MANIFEST)) return JSON.parse(readFileSync(MANIFEST, "utf8"));
  const j = await (await fetch(MANIFEST_URL)).json();
  writeFileSync(MANIFEST, JSON.stringify(j, null, 1));
  return j;
}

async function langOf(versionId) {
  const cached = `${CACHE}/zh_cn-${versionId}.json`;
  if (existsSync(cached)) return JSON.parse(readFileSync(cached, "utf8"));
  const man = await manifest();
  const v = man.versions.find((x) => x.id === versionId);
  if (!v) throw new Error(`官方版本清单里没有 ${versionId}`);
  const vj = await (await fetch(v.url)).json();
  const idx = await (await fetch(vj.assetIndex.url)).json();
  const o = idx.objects["minecraft/lang/zh_cn.json"];
  if (!o) throw new Error(`${versionId} 的资产索引里没有 zh_cn.json`);
  const zh = await (await fetch(`${ASSET_BASE}/${o.hash.slice(0, 2)}/${o.hash}`)).json();
  writeFileSync(cached, JSON.stringify(zh, null, 1));
  return zh;
}

const man = await manifest();
const ver = argVer ?? man.latest.release;
const zh = await langOf(ver);
console.log(`官方版本：${ver}（latest.release = ${man.latest.release}）· 语言键 ${Object.keys(zh).length}`);

/** item.minecraft.* / block.minecraft.* 里真正的条目（排除 foo.bar 这类 UI 文本键） */
function registry(prefix) {
  const out = new Map();
  for (const [k, v] of Object.entries(zh)) {
    if (!k.startsWith(prefix)) continue;
    const id = k.slice(prefix.length);
    if (id.includes(".")) continue; // bundle.empty / potion.effect.* / banner.* …
    out.set(id, v);
  }
  return out;
}
// 少数以 block.minecraft. 开头但不是方块的语言键
const NOT_A_BLOCK = new Set(["set_spawn"]);

const gItems = registry("item.minecraft.");
const gBlocks = registry("block.minecraft.");
for (const k of NOT_A_BLOCK) gBlocks.delete(k);

// 唱片：官方名字就叫「音乐唱片」，用 jukebox_song 的曲名区分（和本表其它唱片一致：Pigstep / cat / 13）
for (const [id, name] of gItems) {
  if (!id.startsWith("music_disc_")) continue;
  if (name !== "音乐唱片") continue;
  const song = zh[`jukebox_song.minecraft.${id.slice("music_disc_".length)}`];
  const track = song?.includes(" - ") ? song.split(" - ").slice(1).join(" - ") : song;
  if (track) gItems.set(id, track);
}

const FILES = { items: "./data/items.json", blocks: "./data/blocks.json" };
const load = (f) => JSON.parse(readFileSync(f, "utf8"));
const SRC = "official"; // 前端 NAMESRC 里的名字来源标签
// 官方中文名区分不开的条目：名字保留我们自己的（否则「旗帜图案」会撞成 3 条同名）
const NAME_KEEP = new Set(["globe_banner_pattern", "flow_banner_pattern", "guster_banner_pattern"]);

const blankItem = (id, name) => ({
  id,
  name,
  nameSrc: SRC,
  enName: null,
  stackSize: null,
  maxDurability: null,
  inventoryCategory: null,
  wikiSubGroup: null,
  rarity: null,
  craft: null,
  renewable: null,
  obtain: null,
  usage: null,
  itemDrop: null,
  firstVersion: null,
});
const blankBlock = (id, name) => ({
  id,
  name,
  nameSrc: SRC,
  enName: null,
  hardness: null,
  tool: null,
  luminance: null,
  fullBlock: null,
  transparency: null,
  blockDrop: null,
  blockDropList: null,
  stackSize: null,
  creativeCategory: null,
  wikiSubGroup: null,
  renewable: null,
  material: null,
  resistance: null,
  obtain: null,
  firstVersion: null,
});

const report = [];
for (const [table, official] of [
  ["blocks", gBlocks],
  ["items", gItems],
]) {
  const d = load(FILES[table]);
  const byId = new Set(d.rows.map((r) => r.id));
  const byName = new Set(d.rows.map((r) => r.name));
  const added = [];
  const sameName = [];
  const renamed = [];
  const nameHints = [];
  // 早期版本的本脚本写的是「官方语言文件 26.3」，统一回 official
  let normalized = 0;
  for (const r of d.rows) {
    if (typeof r.nameSrc === "string" && r.nameSrc.startsWith("官方语言文件")) {
      r.nameSrc = SRC;
      normalized++;
    }
  }
  // 用官方名修被截断/仍是英文的名字：只在我们这边的名字明显残缺时动手，
  // 其余（只是叫法不同）留给人工/答案口径，避免把答案里的叫法改掉。
  for (const r of d.rows) {
    if (NAME_KEEP.has(r.id)) continue; // 官方名区分不开的（三种旗帜图案都叫「旗帜图案」）
    const want = official.get(r.id);
    if (!want || want === r.name) continue;
    const cur = String(r.name ?? "");
    const noCjk = !/[\u4e00-\u9fff]/.test(cur);
    // 明显被截断：我们这边是官方名的前缀（蓝色蛋 → 蓝色鸡蛋），或只是材质前缀被啃掉（剑 → 铁剑）
    const truncated = want.startsWith(cur) && want.length > cur.length;
    const lostMaterial = cur.length <= 3 && want.endsWith(cur) && want.length - cur.length <= 8;
    if (noCjk || truncated || lostMaterial) {
      renamed.push(`${cur} → ${want}   (${r.id})`);
      r.name = want;
      r.nameSrc = SRC;
    } else {
      nameHints.push(`${cur} ≠ ${want}   (${r.id})`);
    }
  }
  byName.clear();
  for (const r of d.rows) byName.add(r.name);
  for (const [id, name] of [...official].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (byId.has(id)) continue;
    if (byName.has(name)) {
      sameName.push(`${id}=${name}`);
      continue;
    }
    const row = table === "items" ? blankItem(id, name) : blankBlock(id, name);
    d.rows.push(row);
    byId.add(id);
    byName.add(name);
    added.push(`${id}\t${name}`);
  }
  d.sources ??= {};
  d.sources.names_official = `Mojang 官方语言文件 zh_cn（version_manifest → assetIndex → minecraft/lang/zh_cn.json，${ver}）`;
  d.officialVersion = ver;
  report.push(`## ${table}：新增 ${added.length} 条；同名已存在而跳过 ${sameName.length} 条；按官方名修正 ${renamed.length} 条`);
  report.push(...added.map((x) => "  " + x));
  if (sameName.length) report.push("  （同名跳过：" + sameName.join(" ") + "）");
  if (renamed.length) report.push("  【按官方名修正】", ...renamed.map((x) => "  " + x));
  if (nameHints.length) report.push("  【与官方名不同（未改，留给答案口径）】", ...nameHints.map((x) => "  " + x));
  console.log(`[${table}] 新增 ${added.length} 条 · 同名跳过 ${sameName.length} 条 · 按官方名修正 ${renamed.length} 条 · 名字来源归一 ${normalized} 条（共 ${d.rows.length} 条）`);
  if (renamed.length) console.log("  修正示例：" + renamed.slice(0, 6).join(" ｜ "));
  if (!dry && (added.length || normalized || renamed.length)) writeFileSync(FILES[table], JSON.stringify(d, null, "\t") + "\n");
}

writeFileSync(`./logs/new-entries-${ver}.txt`, report.join("\n") + "\n");
console.log(`\n清单写入 logs/new-entries-${ver}.txt`);
console.log(dry ? "（--dry，未写回）" : "已写回。下一步：node tests/fix-names.mjs → apply-answers → calibrate → verify → build");
