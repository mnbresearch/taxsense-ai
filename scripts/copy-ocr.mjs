/*
  The reader for pictures and scans (tesseract.js, Apache 2.0, free) runs in the
  visitor's browser. Its engine and its English letters are served from our own
  address, so a client's page is never sent to anybody else to be read. They are
  copied here before each build rather than kept in the repository.
*/
import { copyFileSync, mkdirSync } from "node:fs";
import path from "node:path";
const root = path.join(import.meta.dirname, ".."), out = path.join(root, "public/ocr"), from = (p) => path.join(root, "node_modules", p);
mkdirSync(out, { recursive: true });
for (const [a, b] of [["tesseract.js/dist/worker.min.js", "worker.min.js"], ["@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", "eng.traineddata.gz"], ...["", "-simd", "-relaxedsimd"].map((k) => [`tesseract.js-core/tesseract-core${k}-lstm.wasm.js`, `tesseract-core${k}-lstm.wasm.js`])]) copyFileSync(from(a), path.join(out, b));
console.log("reader for scans copied to public/ocr");
