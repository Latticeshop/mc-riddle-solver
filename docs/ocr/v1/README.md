# OCR 静态资源（截图识图）

这里的文件由 `build.mjs` 原样复制到 `docs/ocr/v1/`（GitHub Pages 同源加载）和 `dist/ocr/v1/`
（`serve.mjs` 本地预览）。首次点击识图时才会下载，之后由浏览器缓存。全部在浏览器本地运行，
上传的图片不会离开设备。

- `tesseract.min.js` / `worker.min.js`：Tesseract.js 7.0.0（Apache-2.0，见 `LICENSE-tesseract.js.md`）
- `core/tesseract-core-*-lstm.wasm.js`：tesseract.js-core 7.0.0 的 LSTM 内核（Apache-2.0，见 `LICENSE-tesseract.js-core.txt`）
- `lang/chi_sim.traineddata.gz`、`lang/eng.traineddata.gz`：tessdata_fast 模型（tesseract-ocr/tessdata_fast，Apache-2.0）

注意：升级 Tesseract.js 时需要整体更新本目录，并修改 `src/app.html` 里的 `OCR_BASE` 版本目录（`ocr/v1/` → `ocr/v2/`）
避免浏览器沿用旧缓存。
