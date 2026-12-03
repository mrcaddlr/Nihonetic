/* Kuroshiro + Kuromoji run in a dedicated worker. */
"use strict";

try {
  importScripts(
    "https://cdn.jsdelivr.net/npm/kuroshiro@1.2.1/dist/kuroshiro.min.js",
    "https://cdn.jsdelivr.net/npm/kuroshiro-analyzer-kuromoji@1.1.0/dist/kuroshiro-analyzer-kuromoji.min.js"
  );
  const KuroshiroClass = self.Kuroshiro && (self.Kuroshiro.default || self.Kuroshiro);
  if (!KuroshiroClass || !self.KuromojiAnalyzer) {
    throw new Error("Kuroshiro/Kuromoji scripts loaded, but their browser globals were not found.");
  }
  self.postMessage({ type: "ready" });
} catch (error) {
  self.postMessage({
    type: "boot-error",
    error: error && error.message ? error.message : "Could not download Kuroshiro/Kuromoji from jsDelivr."
  });
}

let enginePromise = null;
let queue = Promise.resolve();

async function getEngine() {
  if (enginePromise) return enginePromise;
  self.postMessage({ type: "status", message: "Loading Japanese dictionary files for kanji readings…" });
  enginePromise = (async () => {
    const KuroshiroClass = self.Kuroshiro && (self.Kuroshiro.default || self.Kuroshiro);
    if (!KuroshiroClass || !self.KuromojiAnalyzer) throw new Error("Kuroshiro/Kuromoji are unavailable in the worker.");
    const kuroshiro = new KuroshiroClass();
    await kuroshiro.init(new self.KuromojiAnalyzer({
      dictPath: "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/"
    }));
    self.postMessage({ type: "status", message: "Japanese dictionary loaded. Converting kanji…" });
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
    self.postMessage({
      type: "error",
      id: message.id,
      error: error && error.message ? error.message : "Japanese dictionary loading failed."
    });
  });
};
