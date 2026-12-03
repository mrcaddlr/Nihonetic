/*
 * Nihonetic kanji reading worker.
 * Uses the maintained Kuromoji tokenizer fork. Its browser loader fixes the
 * absolute-URL path handling in the older analyzer and uses native
 * DecompressionStream rather than the old bundled gunzip implementation.
 */

import kuromoji from "https://cdn.jsdelivr.net/npm/@faanau/kuromoji@0.2.1/src/kuromoji.js/+esm";

"use strict";

const DICTIONARY_URL = "https://cdn.jsdelivr.net/npm/@faanau/kuromoji@0.2.1/dict/";
const CACHE_NAME = "nihonetic-kuromoji-v2";
const DICTIONARY_FILES = new Set([
  "base.dat.gz", "check.dat.gz", "cc.dat.gz",
  "tid.dat.gz", "tid_pos.dat.gz", "tid_map.dat.gz",
  "unk.dat.gz", "unk_pos.dat.gz", "unk_map.dat.gz",
  "unk_char.dat.gz", "unk_compat.dat.gz", "unk_invoke.dat.gz"
]);

let tokenizerPromise = null;
let tokenizer = null;
let messageQueue = Promise.resolve();
const cancelledIds = new Set();
const activeRequestIds = new Set();
const readingCache = new Map();
const reportedFiles = new Set();
const nativeFetch = self.fetch.bind(self);

function sendStatus(message) {
  self.postMessage({ type: "status", message });
}

function reportDictionaryFile(filename, fromCache) {
  if (DICTIONARY_FILES.has(filename)) reportedFiles.add(filename);
  const count = reportedFiles.size;
  const source = fromCache ? "cached" : "downloaded";
  sendStatus("Japanese dictionary: " + count + "/" + DICTIONARY_FILES.size +
    " files ready (" + filename + " " + source + ")…");
}

/*
 * Cache the compressed dictionary bytes inside the worker itself. This is
 * deliberately independent of service-worker control/activation timing.
 * A cache failure never blocks a successful network download.
 */
self.fetch = async function (input, init) {
  const url = typeof input === "string" ? input : (input && input.url) || "";
  if (!url.startsWith(DICTIONARY_URL)) return nativeFetch(input, init);

  const filename = url.slice(DICTIONARY_URL.length).split(/[?#]/, 1)[0];
  let cache = null;

  try {
    if (self.caches) cache = await self.caches.open(CACHE_NAME);
    if (cache) {
      const cached = await cache.match(url);
      if (cached) {
        reportDictionaryFile(filename, true);
        return cached;
      }
    }
  } catch (_) {
    cache = null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  try {
    const response = await nativeFetch(url, { ...(init || {}), signal: controller.signal });
    if (!response.ok) {
      throw new Error("HTTP " + response.status + " " + response.statusText);
    }
    if (response.type === "opaque") {
      throw new Error("The dictionary response was opaque; cross-origin access was blocked.");
    }

    // Read the compressed response fully so progress reflects completed files.
    const bytes = await response.arrayBuffer();
    clearTimeout(timeout);

    const headers = new Headers(response.headers);
    const cacheResponse = new Response(bytes.slice(0), {
      status: response.status,
      statusText: response.statusText,
      headers
    });

    if (cache) {
      try { await cache.put(url, cacheResponse); } catch (_) {}
    }

    reportDictionaryFile(filename, false);
    return new Response(bytes, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  } catch (error) {
    clearTimeout(timeout);
    const detail = error && error.name === "AbortError"
      ? "request timed out after 60 seconds"
      : (error && error.message ? error.message : "network request failed");
    throw new Error("Dictionary file " + filename + " failed: " + detail);
  }
};

function getTokenizer() {
  if (tokenizer) return Promise.resolve(tokenizer);
  if (tokenizerPromise) return tokenizerPromise;

  if (!kuromoji || typeof kuromoji.builder !== "function") {
    return Promise.reject(new Error("The Japanese tokenizer module did not initialize correctly."));
  }
  if (typeof DecompressionStream !== "function") {
    return Promise.reject(new Error("This browser does not support DecompressionStream, which is required to unpack the Japanese dictionary."));
  }

  reportedFiles.clear();
  sendStatus("Preparing the Japanese reading engine…");
  tokenizerPromise = new Promise((resolve, reject) => {
    try {
      kuromoji.builder({ dicPath: DICTIONARY_URL }).build((error, builtTokenizer) => {
        if (error) {
          reject(error);
          return;
        }
        if (!builtTokenizer || typeof builtTokenizer.tokenize !== "function") {
          reject(new Error("The dictionary loaded, but Kuromoji did not produce a tokenizer."));
          return;
        }
        tokenizer = builtTokenizer;
        resolve(tokenizer);
      });
    } catch (error) {
      reject(error);
    }
  }).catch((error) => {
    tokenizerPromise = null;
    throw error;
  });

  return tokenizerPromise;
}

function katakanaToHiragana(value) {
  return Array.from(String(value || ""), (character) => {
    const code = character.codePointAt(0);
    if ((code >= 0x30A1 && code <= 0x30F6) || code === 0x30FD || code === 0x30FE) {
      return String.fromCodePoint(code - 0x60);
    }
    return character;
  }).join("");
}

function tokenReading(token) {
  const surface = String(token.surface_form || "");
  if (token.pos === "助詞") {
    if (surface === "は") return "わ";
    if (surface === "へ") return "え";
    if (surface === "を") return "を";
  }

  const reading = token.reading;
  return reading && reading !== "*" ? katakanaToHiragana(reading) : katakanaToHiragana(surface);
}

function readAsHiragana(source) {
  if (readingCache.has(source)) {
    const cached = readingCache.get(source);
    readingCache.delete(source);
    readingCache.set(source, cached);
    return cached;
  }

  const tokens = tokenizer.tokenize(source);
  let result = "";
  let cursor = 0;
  let previousToken = null;
  const isPunctuation = (token) => token.pos === "記号" || /^[、。！？!?.,:;…・「」『』（）()［］\[\]{}]+$/.test(String(token.surface_form || ""));

  for (const token of tokens) {
    const surface = String(token.surface_form || "");
    if (!surface) continue;

    let start = Number.isFinite(token.word_position) ? token.word_position - 1 : -1;
    if (start < cursor || start < 0 || source.slice(start, start + surface.length) !== surface) {
      start = source.indexOf(surface, cursor);
    }

    // Never advance through text we could not locate: doing so can silently
    // drop or duplicate characters when a tokenizer offset is unexpected.
    if (start < 0) {
      result += source.slice(cursor);
      cursor = source.length;
      break;
    }
    if (start < cursor) {
      result += surface;
      continue;
    }

    const gap = source.slice(cursor, start);
    result += gap;
    // Japanese does not normally use spaces, but Nihonetic does: preserve
    // explicit gaps and add a word boundary between Kuromoji tokens.
    if (!gap && previousToken && !isPunctuation(previousToken) && !isPunctuation(token)) {
      result += " ";
    }
    result += tokenReading(token);
    cursor = start + surface.length;
    previousToken = token;
  }

  result += source.slice(cursor);

  // Keep a bounded in-memory LRU-like cache for repeated lyric lines.
  readingCache.set(source, result);
  if (readingCache.size > 2500) {
    const oldestKey = readingCache.keys().next().value;
    readingCache.delete(oldestKey);
  }
  return result;
}

async function processMessage(message) {
  if (cancelledIds.has(message.id)) {
    cancelledIds.delete(message.id);
    activeRequestIds.delete(message.id);
    self.postMessage({ type: "cancelled", id: message.id });
    return;
  }

  await getTokenizer();
  const lines = Array.isArray(message.lines) ? message.lines : [];

  if (cancelledIds.has(message.id)) {
    cancelledIds.delete(message.id);
    activeRequestIds.delete(message.id);
    self.postMessage({ type: "cancelled", id: message.id });
    return;
  }

  for (let index = 0; index < lines.length; index++) {
    if (cancelledIds.has(message.id)) {
      cancelledIds.delete(message.id);
      activeRequestIds.delete(message.id);
      self.postMessage({ type: "cancelled", id: message.id });
      return;
    }

    const hiragana = readAsHiragana(String(lines[index] || ""));
    self.postMessage({ type: "line", id: message.id, index, text: hiragana });

    // Yield periodically so the worker can process control messages.
    if ((index + 1) % 24 === 0) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  activeRequestIds.delete(message.id);
  cancelledIds.delete(message.id);
  self.postMessage({ type: "done", id: message.id });
}

self.postMessage({ type: "ready" });

self.onmessage = (event) => {
  const message = event.data || {};

  if (message.type === "cancel") {
    if (activeRequestIds.has(message.id)) cancelledIds.add(message.id);
    return;
  }

  if (message.type === "warmup") {
    getTokenizer()
      .then(() => sendStatus("Japanese reading engine ready. Dictionary is cached for future visits."))
      .catch((error) => self.postMessage({
        type: "warmup-error",
        error: error && error.message ? error.message : "Japanese dictionary initialization failed."
      }));
    return;
  }

  if (message.type !== "convert") return;

  activeRequestIds.add(message.id);
  messageQueue = messageQueue
    .then(() => processMessage(message))
    .catch((error) => {
      activeRequestIds.delete(message.id);
      cancelledIds.delete(message.id);
      self.postMessage({
        type: "error",
        id: message.id,
        error: error && error.message ? error.message : "Japanese dictionary initialization failed."
      });
    });
};
