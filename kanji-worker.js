/* Kuroshiro + Kuromoji run in a dedicated worker, away from the UI thread. */
"use strict";

importScripts(
  "https://cdn.jsdelivr.net/npm/kuroshiro@1.2.1/dist/kuroshiro.min.js",
  "https://cdn.jsdelivr.net/npm/kuroshiro-analyzer-kuromoji@1.1.0/dist/kuroshiro-analyzer-kuromoji.min.js"
);

let enginePromise = null;
let queue = Promise.resolve();

async function getEngine() {
  if (enginePromise) return enginePromise;
  enginePromise = (async () => {
    const KuroshiroClass = self.Kuroshiro && (self.Kuroshiro.default || self.Kuroshiro);
    if (!KuroshiroClass || !self.KuromojiAnalyzer) throw new Error("Kuroshiro or KuromojiAnalyzer did not load in the worker.");
    const kuroshiro = new KuroshiroClass();
    await kuroshiro.init(new self.KuromojiAnalyzer({
      dictPath: "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/"
    }));
    return kuroshiro;
  })().catch((error) => {
    enginePromise = null;
    throw error;
  });
  return enginePromise;
}

async function processMessage(message) {
  const engine = await getEngine();
  const lines = Array.isArray(message.lines) ? message.lines : [];
  for (let index = 0; index < lines.length; index++) {
    const hiragana = await engine.convert(String(lines[index] || ""), { to: "hiragana", mode: "normal" });
    self.postMessage({ type: "line", id: message.id, index, text: hiragana });
  }
  self.postMessage({ type: "done", id: message.id });
}

self.onmessage = (event) => {
  const message = event.data || {};
  if (message.type !== "convert") return;
  queue = queue.then(() => processMessage(message)).catch((error) => {
    self.postMessage({ type: "error", id: message.id, error: error && error.message ? error.message : "Japanese dictionary loading failed." });
  });
};
