"use strict";

const fs = require("node:fs");
const path = require("node:path");

const htmlPath = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(htmlPath, "utf8");
const scriptPattern = new RegExp("<script\\b[^>]*>([\\s\\S]*?)<\\/script>", "gi");
const scripts = [...html.matchAll(scriptPattern)];

if (scripts.length === 0) {
  throw new Error("index.html does not contain an inline application script.");
}

for (let index = 0; index < scripts.length; index++) {
  new Function(scripts[index][1]);
}

const coreStart = html.indexOf("const VOWEL_LONG =");
const coreEnd = html.indexOf("function convertText", coreStart);
if (coreStart < 0 || coreEnd < 0) {
  throw new Error("Could not locate the Nihonetic conversion core.");
}

const coreSource = html.slice(coreStart, coreEnd);
const core = new Function(coreSource + "\nreturn { kanaToNihonetic, romanizeInput, maybeDevoice };")();

const cases = [
  ["hiragana しんぶん", core.kanaToNihonetic("しんぶん"), "shi|n|bun"],
  ["hiragana みんな", core.kanaToNihonetic("みんな"), "mi|n|na"],
  ["hiragana かんい", core.kanaToNihonetic("かんい"), "ka|n|i"],
  ["hiragana しんよう", core.kanaToNihonetic("しんよう"), "shi|n|yō"],
  ["hiragana ほん", core.kanaToNihonetic("ほん"), "ho|n|"],
  ["hiragana にほん", core.kanaToNihonetic("にほん"), "niho|n|"],
  ["hiragana がっこう", core.kanaToNihonetic("がっこう"), "gakkō"],
  ["hiragana とうきょう", core.kanaToNihonetic("とうきょう"), "tōkyō"],
  ["hiragana こい", core.kanaToNihonetic("こい"), "ko-i"],
  ["hiragana あおい", core.kanaToNihonetic("あおい"), "a-o-i"],
  ["hiragana あかい", core.kanaToNihonetic("あかい"), "aka-i"],
  ["hiragana こうい", core.kanaToNihonetic("こうい"), "kō-i"],
  ["greeting kana", core.kanaToNihonetic("こんにちは"), "ko|n|nichi wa"],
  ["greeting romaji", core.romanizeInput("konnichiwa"), "ko|n|nichi wa"],
  ["evening romaji", core.romanizeInput("konbanwa"), "ko|n|ban wa"],
  ["romaji shinbun", core.romanizeInput("shinbun"), "shi|n|bun"],
  ["romaji gakkou", core.romanizeInput("gakkou"), "gakkō"],
  ["romaji koi", core.romanizeInput("koi"), "ko-i"],
  ["romaji aoi", core.romanizeInput("aoi"), "a-o-i"],
  ["romaji ai", core.romanizeInput("ai"), "a-i"],
  ["romaji matcha", core.romanizeInput("matcha"), "matcha"],
  ["devoice konnichiwa", core.maybeDevoice(core.romanizeInput("konnichiwa")), "ko|n|nichi wa"],
  ["devoice desu at phrase end", core.maybeDevoice("desu"), "desǔ"],
  ["devoice suki", core.maybeDevoice("suki"), "sukǐ"],
  ["do not devoice before next word", core.maybeDevoice("nichi wa"), "nichi wa"]
];

const failures = cases.filter(([name, actual, expected]) => actual !== expected);
if (failures.length) {
  for (const [name, actual, expected] of failures) {
    console.error(name + ": expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
  }
  process.exitCode = 1;
} else {
  console.log("Passed " + cases.length + " Nihonetic conversion smoke tests.");
}
console.log("Validated " + scripts.length + " inline script(s) in index.html.");
