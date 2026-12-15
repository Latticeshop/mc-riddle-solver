// 局域网预览：把 dist/ 挂到 0.0.0.0，手机同一 WiFi 下打开 → 浏览器可"安装应用"（PWA）
// 用法：node serve.mjs [端口]
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, dirname, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { networkInterfaces } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "dist");
const PORT = Number(process.argv[2] ?? 8080);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".wasm": "application/wasm",
  ".gz": "application/gzip",
  ".onnx": "application/octet-stream",
};

// 动态生成一个最小 manifest，让 Android Chrome 能"安装应用"（图标复用 emoji SVG）
const MANIFEST = {
  name: "MC 猜谜解析器",
  short_name: "MC猜谜",
  start_url: "./mc-solver.html",
  display: "standalone",
  background_color: "#14171a",
  theme_color: "#1b1f24",
  icons: [{ src: "./icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
};
const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192">
<rect width="192" height="192" rx="36" fill="#1b1f24"/>
<rect x="28" y="62" width="136" height="86" rx="10" fill="#5ec26a"/>
<rect x="28" y="62" width="136" height="86" rx="10" fill="none" stroke="#0d1a0f" stroke-width="5"/>
<path d="M28 100h136M96 62v86" stroke="#0d1a0f" stroke-width="5"/>
<circle cx="62" cy="124" r="9" fill="#0d1a0f"/><circle cx="130" cy="124" r="9" fill="#0d1a0f"/>
<path d="M96 62V34" stroke="#0d1a0f" stroke-width="7" stroke-linecap="round"/>
<rect x="74" y="12" width="44" height="24" rx="8" fill="#3d9be9" stroke="#0d1a0f" stroke-width="5"/>
</svg>`;

const server = createServer((req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p === "/") p = "/mc-solver.html";
    if (p === "/manifest.webmanifest") {
      res.writeHead(200, { "content-type": MIME[".webmanifest"], "cache-control": "no-cache" });
      return res.end(JSON.stringify(MANIFEST));
    }
    if (p === "/icon.svg") {
      res.writeHead(200, { "content-type": MIME[".svg"], "cache-control": "max-age=86400" });
      return res.end(ICON);
    }
    const file = join(ROOT, normalize(p).replace(/^(\.\.[/\\])+/, ""));
    if (!existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      return res.end("404");
    }
    res.writeHead(200, {
      "content-type": MIME[extname(file)] ?? "application/octet-stream",
      "cache-control": "no-cache",
    });
    res.end(readFileSync(file));
  } catch (e) {
    res.writeHead(500).end(String(e));
  }
});

server.listen(PORT, "0.0.0.0", () => {
  const addrs = [];
  for (const [name, list] of Object.entries(networkInterfaces())) {
    for (const a of list ?? []) if (a.family === "IPv4" && !a.internal) addrs.push({ name, addr: a.address });
  }
  console.log(`MC 猜谜解析器已启动（端口 ${PORT}）\n`);
  console.log(`  本机： http://127.0.0.1:${PORT}/mc-solver.html`);
  for (const a of addrs) console.log(`  手机： http://${a.addr}:${PORT}/mc-solver.html   (${a.name})`);
  console.log(`\n手机连同一 WiFi → 打开上面「手机」那一行 → 浏览器菜单「安装应用 / 添加到主屏幕」`);
  if (!existsSync(join(ROOT, "mc-solver.html"))) console.log("\n⚠ dist/mc-solver.html 还不存在，请先运行：node build.mjs");
});
