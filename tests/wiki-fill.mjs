// 用官方 wiki 补齐 data/*.json 里「空着」的维度（只填空，绝不覆盖已有值＝答案口径优先）
//   方块：硬度 / 工具 / 发光性 / 透明性 / 可再生性 / 堆叠数量 / 初始版本
//   物品：堆叠数量 / 稀有性 / 可再生性 / 初始版本
// 数据来源：
//   minecraft.wiki 条目信息框（<th>Hardness</th><td>1.5</td> 这类表格行）+ 图标文件名里的工具种类
//   zh.minecraft.wiki 条目的「历史」段（{{HistoryLine||26.2|dev=snapshot-1|…加入了…}}）
// 用法：
//   node tests/wiki-fill.mjs --dry            预览（不写文件）
//   node tests/wiki-fill.mjs --table=blocks   只补方块
//   node tests/wiki-fill.mjs --limit=20       先跑 20 条试水
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { versionOf } from "./shared.mjs";

const argv = process.argv.slice(2);
const DRY = argv.includes("--dry");
const ONLY = (argv.find((a) => a.startsWith("--table=")) ?? "").split("=")[1] || null;
const LIMIT = Number((argv.find((a) => a.startsWith("--limit=")) ?? "").split("=")[1]) || Infinity;
const UA = { "user-agent": "mc-riddle-solver/1.0 (data sync)" };
const CACHE = "./logs/cache/wiki";
mkdirSync(CACHE, { recursive: true });

const FILES = { blocks: "./data/blocks.json", items: "./data/items.json" };
const load = (f) => JSON.parse(readFileSync(f, "utf8"));
const write = (f, d) => writeFileSync(f, JSON.stringify(d, null, "\t") + "\n");

// ---------- 抓取（带磁盘缓存） ----------
async function get(url, key) {
  const f = `${CACHE}/${key}.txt`;
  if (existsSync(f)) return readFileSync(f, "utf8");
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (!r.ok) return null;
      const t = await r.text();
      writeFileSync(f, t);
      return t;
    } catch {
      await new Promise((s) => setTimeout(s, 800 * (i + 1)));
    }
  }
  return null;
}

// ---------- 信息框解析 ----------
const strip = (s) =>
  s
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

function infoboxSlice(html) {
  const start = html.indexOf('class="infobox');
  if (start < 0) return null;
  let i = start,
    depth = 0,
    end = -1;
  while (i < html.length) {
    const nt = html.indexOf("<table", i);
    const ct = html.indexOf("</table>", i);
    if (ct < 0) break;
    if (nt >= 0 && nt < ct) {
      depth++;
      i = nt + 6;
    } else {
      depth--;
      i = ct + 8;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  return end > 0 ? html.slice(start, end) : null;
}

function parseInfobox(html) {
  const ib = infoboxSlice(html);
  const rows = {};
  const icons = [];
  if (ib) {
    for (const m of ib.matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
      const seg = m[1];
      const th = /<th[^>]*>([\s\S]*?)<\/th>/.exec(seg);
      const tds = [...seg.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => strip(x[1]));
      const label = th ? strip(th[1]) : "";
      rows[label || "(图标)"] = (rows[label || "(图标)"] ?? "") + (tds.length ? tds.join(" | ") : "");
    }
    // 工具图标：Invicon_Wooden_Pickaxe.png 这类文件名就是「该用什么挖」
    for (const x of ib.matchAll(/Invicon_([A-Za-z_]+)\.png/g)) icons.push(x[1]);
  }
  // 新版皮肤 / 「整族一页」的条目（Wool Stairs、Concrete Stairs…）用的是 div 信息框，
  // 表格行抓不到 → 退回全文的「标签 + 值」扫描；同一标签出现多个不同值时判定为歧义并放弃。
  const text = strip(html);
  const scan = (label) => {
    const re = new RegExp(`${label}\\s*:?\\s*((?:JE\\s*:\\s*)?[A-Za-z][A-Za-z0-9 .()]*|-?\\d+(?:\\.\\d+)?)`, "g");
    const vals = new Set();
    for (const m of text.matchAll(re)) vals.add(m[1].trim());
    return vals.size === 1 ? [...vals][0] : null;
  };
  const pick = (label) => rows[label] || scan(label);
  const out = {
    Hardness: pick("Hardness"),
    "Blast resistance": pick("Blast resistance"),
    Luminous: pick("Luminous"),
    Transparent: pick("Transparent"),
    Renewable: pick("Renewable"),
    Stackable: pick("Stackable"),
    "Rarity tier": pick("Rarity tier"),
  };
  if (ib && !icons.length) for (const x of html.matchAll(/Invicon_([A-Za-z_]+)\.png/g)) icons.push(x[1]);
  return { rows: out, icons: [...new Set(icons)] };
}

const TOOL_ICON = {
  Pickaxe: "镐",
  Axe: "斧头",
  Shovel: "铲子",
  Hoe: "锄头",
  Shears: "剪刀",
  Sword: "剑",
  Bucket: "桶",
};
function toolFromIcons(icons) {
  const out = new Set();
  for (const raw of icons) {
    const hit = Object.keys(TOOL_ICON).find((k) => raw.includes(k));
    if (hit) out.add(TOOL_ICON[hit]);
    if (/Any_?tool/i.test(raw)) out.add("任意工具");
    if (/Nothing|Hand/i.test(raw)) out.add("无");
  }
  return out.size ? [...out] : null;
}

const YESNO = (v) => {
  const s = String(v ?? "").toLowerCase();
  if (!s) return null;
  if (s.startsWith("yes") || s === "是") return "yes";
  if (s.startsWith("no") || s === "否") return "no";
  if (s.startsWith("partial") || s.includes("部分")) return "partial";
  return null;
};
// 「JE: Partial (blocks light) BE: Yes」→ 取 Java 版那段
const jeOnly = (v) => {
  const s = String(v ?? "");
  const m = /^(?:JE\s*:\s*)?(.*?)(?:\s+BE\s*:.*)?$/i.exec(s);
  return m ? m[1].trim() : s;
};
const num = (v) => {
  const m = /-?\d+(?:\.\d+)?/.exec(String(v ?? ""));
  return m ? Number(m[0]) : null;
};
const RARITY = { common: "普通", uncommon: "不常见", rare: "稀有", epic: "史诗" };
const stackOf = (v) => {
  const s = String(v ?? "");
  if (/^no\b/i.test(s)) return 1;
  const m = /\((\d+)\)/.exec(s) ?? /(\d+)/.exec(s);
  return m ? Number(m[1]) : null;
};

// ---------- 英文标题：优先 enName，否则由 id 拼 ----------
const TITLE_FIX = {
  TNT: "TNT",
  tnt: "TNT",
  "music_disc_pigstep": "Music Disc",
  "note_block": "Note Block",
  "redstone_dust": "Redstone Dust",
};
const titleOf = (r) => {
  if (TITLE_FIX[r.id]) return TITLE_FIX[r.id];
  if (r.enName && /^[A-Za-z0-9 '():.-]+$/.test(r.enName)) return r.enName;
  return String(r.id)
    .split("_")
    .map((w) => (/^(of|the|and|with)$/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join("_");
};

// ---------- 中文 wiki 历史段 → 初始版本 ----------
const ZH_HIST = /==+\s*历史\s*==+([\s\S]*?)(?:\n==[^=]|$)/;
const JAVA_PART = /===\s*Java[^=]*===\s*([\s\S]*?)(?:\n===|\n==[^=]|$)/;
function firstVersionFromHistory(wt) {
  if (!wt) return null;
  const hist = ZH_HIST.exec(wt)?.[1] ?? "";
  const java = JAVA_PART.exec(hist)?.[1] ?? hist;
  for (const line of java.split("\n")) {
    if (!/加入|新增/.test(line)) continue;
    const m = /\{\{HistoryLine\|\|([^|}]*)\|dev=([^|}]*)\|/.exec(line) ?? /\{\{HistoryLine\|\|([^|}]*)\|/.exec(line);
    if (!m) continue;
    const ver = m[1].trim();
    if (!ver || /^\d{4}年/.test(ver)) continue; // 只认版本号，不认展示日期
    const hit = versionOf(ver);
    if (hit) return { ...hit, raw: ver, src: "wiki 历史段", confidence: "wiki" };
    return { k: null, id: ver, raw: ver, src: "wiki 历史段（版本表里没有）", confidence: "wiki" };
  }
  return null;
}

// ---------- 主流程 ----------
const stats = { blocks: {}, items: {} };
const bump = (t, k) => (stats[t][k] = (stats[t][k] ?? 0) + 1);
const samples = [];

async function fetchBoth(r) {
  const title = titleOf(r);
  const enKey = `en-${title.replace(/[^\w.-]/g, "_")}`;
  const html = await get(`https://minecraft.wiki/w/${encodeURIComponent(title.replace(/_/g, " "))}`, enKey);
  const zhKey = `zh-${String(r.name).replace(/[^\w\u4e00-\u9fff.-]/g, "_")}`;
  const zh = await get(
    `https://zh.minecraft.wiki/api.php?action=parse&page=${encodeURIComponent(r.name)}&prop=wikitext&format=json&formatversion=2&redirects=1`,
    zhKey,
  );
  let wt = null;
  if (zh) {
    try {
      wt = JSON.parse(zh)?.parse?.wikitext ?? null;
    } catch {
      wt = null;
    }
  }
  return { title, html, wt };
}

function applyBlocks(r, ib, fv) {
  const rows = ib?.rows ?? {};
  const set = (field, val, tag) => {
    if (r[field] != null || val == null || val === "") return;
    r[field] = val;
    bump("blocks", tag ?? field);
  };
  set("hardness", num(rows["Hardness"]));
  set("stackSize", stackOf(rows["Stackable"]));
  set("renewable", YESNO(jeOnly(rows["Renewable"])));
  set("luminance", YESNO(jeOnly(rows["Luminous"])));
  set("transparency", YESNO(jeOnly(rows["Transparent"])));
  const tool = toolFromIcons(ib?.icons ?? []);
  if (tool?.length) set("tool", tool);
  if (fv) set("firstVersion", fv);
}

function applyItems(r, ib, fv) {
  const rows = ib?.rows ?? {};
  const set = (field, val, tag) => {
    if (r[field] != null || val == null || val === "") return;
    r[field] = val;
    bump("items", tag ?? field);
  };
  set("stackSize", stackOf(rows["Stackable"]));
  set("rarity", RARITY[String(rows["Rarity tier"] ?? "").toLowerCase()] ?? null);
  set("renewable", YESNO(jeOnly(rows["Renewable"])));
  if (fv) set("firstVersion", fv);
}

const todo = (table, r) =>
  table === "blocks"
    ? ["hardness", "tool", "luminance", "transparency", "renewable", "stackSize", "firstVersion"].some((k) => r[k] == null)
    : ["stackSize", "rarity", "renewable", "firstVersion"].some((k) => r[k] == null);

for (const table of ["blocks", "items"]) {
  if (ONLY && ONLY !== table) continue;
  const d = load(FILES[table]);
  const list = d.rows.filter((r) => todo(table, r) && !String(r.id).startsWith("potted_")).slice(0, LIMIT);
  console.log(`\n[${table}] 待补 ${list.length} 条（并发 6）`);
  const queue = [...list];
  const worker = async () => {
    while (queue.length) {
      const r = queue.shift();
      const { title, html, wt } = await fetchBoth(r);
      const ib = html ? parseInfobox(html) : null;
      const fv = firstVersionFromHistory(wt);
      const before = JSON.stringify(r);
      if (table === "blocks") applyBlocks(r, ib, fv);
      else applyItems(r, ib, fv);
      if (JSON.stringify(r) !== before) {
        r.valueSrc = `wiki: ${title}`;
        if (samples.length < 12) samples.push(`${table} · ${r.name}（${title}）`);
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  if (!DRY) write(FILES[table], d);
  console.log(`[${table}] ${DRY ? "（预览）" : ""}补齐计数：`, JSON.stringify(stats[table]));
}

console.log(`\n示例：${samples.join(" ｜ ")}`);
console.log(DRY ? "（--dry，未写回）" : "已写回。下一步：node tests/apply-answers.mjs → calibrate → verify → build");
