"use strict";

const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const scriptPattern = new RegExp("<script\\b[^>]*>([\\s\\S]*?)<\\/script>", "gi");
const scripts = [...html.matchAll(scriptPattern)];

if (scripts.length === 0) {
  throw new Error("index.html does not contain an inline application script.");
}

for (let index = 0; index < scripts.length; index++) {
  new Function(scripts[index][1]);
}

const coreStart = html.indexOf("const VOWEL_LONG =");
const coreEnd = html.indexOf("    let kanjiWorker = null", coreStart);
if (coreStart < 0 || coreEnd < 0) {
  throw new Error("Could not locate the Nihonetic conversion core.");
}

const coreSource = html.slice(coreStart, coreEnd);
const core = new Function(
  coreSource +
  "\nreturn { kanaToNihonetic, romanizeInput, maybeDevoice, normalizeLongVowels, convertText, kana, digraphs, romajiTokens };"
)();

let checks = 0;
const failures = [];

function check(name, actual, expected) {
  checks++;
  if (actual !== expected) {
    failures.push({ name, actual, expected });
  }
}

// Exhaustively exercise every kana and every katakana counterpart in the
// converter's declared mapping table.
for (const [character, expected] of Object.entries(core.kana)) {
  check("hiragana map " + character, core.kanaToNihonetic(character), expected);
  const katakana = String.fromCodePoint(character.codePointAt(0) + 0x60);
  check("katakana map " + katakana, core.kanaToNihonetic(katakana), expected);
}

// Exercise every declared two-kana combination, including foreign sounds.
for (const [characters, expected] of Object.entries(core.digraphs)) {
  check("hiragana digraph " + characters, core.kanaToNihonetic(characters), expected);
  const katakana = Array.from(characters, (character) => {
    const code = character.codePointAt(0);
    return code >= 0x3041 && code <= 0x3096
      ? String.fromCodePoint(code + 0x60)
      : character;
  }).join("");
  check("katakana digraph " + katakana, core.kanaToNihonetic(katakana), expected);
}

// Every supported romanization token must remain readable and stable.
for (const token of core.romajiTokens) {
  check("romaji token " + token, core.romanizeInput(token), token);
  check("uppercase romaji token " + token, core.romanizeInput(token.toUpperCase()), token);
}

const cases = [
  // Vowels, hiatus, and long vowels.
  ["hiragana vowel row", core.kanaToNihonetic("あいうえお"), "a-i-u-e-o"],
  ["standalone vowel sequence", core.romanizeInput("aeiou"), "a-ei-ou"],
  ["four-vowel standalone sequence", core.romanizeInput("aeio"), "a-ei-o"],
  ["uppercase standalone vowel sequence", core.romanizeInput("AEIOU"), "a-ei-ou"],
  ["kana standalone vowel sequence", core.kanaToNihonetic("あえいおう"), "a-ei-ou"],
  ["romaji hiatus koi", core.romanizeInput("koi"), "ko-i"],
  ["romaji hiatus aoi", core.romanizeInput("aoi"), "a-o-i"],
  ["romaji hiatus akai", core.romanizeInput("akai"), "aka-i"],
  ["romaji hiatus koui", core.romanizeInput("koui"), "kou-i"],
  ["kana long aa", core.kanaToNihonetic("ああ"), "ā"],
  ["kana long ii", core.kanaToNihonetic("いい"), "ī"],
  ["kana long uu", core.kanaToNihonetic("うう"), "ū"],
  ["kana long ee", core.kanaToNihonetic("ええ"), "ē"],
  ["kana long oo", core.kanaToNihonetic("おお"), "ō"],
  ["kana おかあさん", core.kanaToNihonetic("おかあさん"), "okāsa|n|"],
  ["kana おにいさん", core.kanaToNihonetic("おにいさん"), "onīsa|n|"],
  ["kana すうがく", core.kanaToNihonetic("すうがく"), "sūgaku"],
  ["kana おねえさん", core.kanaToNihonetic("おねえさん"), "onēsa|n|"],
  ["kana おおきい", core.kanaToNihonetic("おおきい"), "ōkī"],
  ["kana とうきょう", core.kanaToNihonetic("とうきょう"), "toukyou"],
  ["kana せんせい", core.kanaToNihonetic("せんせい"), "se|n|sei"],
  ["kana preserved ou", core.kanaToNihonetic("おう"), "ou"],
  ["kana preserved ei", core.kanaToNihonetic("えい"), "ei"],
  ["romaji long aa", core.romanizeInput("aa"), "ā"],
  ["romaji long ii", core.romanizeInput("ii"), "ī"],
  ["romaji long uu", core.romanizeInput("uu"), "ū"],
  ["romaji long ee", core.romanizeInput("ee"), "ē"],
  ["romaji long oo", core.romanizeInput("oo"), "ō"],
  ["romaji preserved ou", core.romanizeInput("kou"), "kou"],
  ["romaji preserved ei", core.romanizeInput("sei"), "sei"],
  ["romaji e stays distinct", core.romanizeInput("e"), "e"],
  ["romaji o stays distinct", core.romanizeInput("o"), "o"],
  ["ei inside vowel run", core.romanizeInput("eio"), "ei-o"],
  ["ou inside vowel run", core.romanizeInput("oui"), "ou-i"],
  ["preserved ou plus hiatus", core.romanizeInput("koui"), "kou-i"],
  ["Tokyo vowel pairs", core.kanaToNihonetic("とうきょう"), "toukyou"],
  ["kyou romaji preserves ou", core.romanizeInput("kyou"), "kyou"],
  ["sensei with moraic N", core.romanizeInput("sensei"), "se|n|sei"],

  // Moraic N and common ambiguous romanization boundaries.
  ["shinbun", core.romanizeInput("shinbun"), "shi|n|bun"],
  ["shimbun", core.romanizeInput("shimbun"), "shi|n|bun"],
  ["minna", core.romanizeInput("minna"), "mi|n|na"],
  ["kanji", core.romanizeInput("kanji"), "ka|n|ji"],
  ["nihon", core.romanizeInput("nihon"), "niho|n|"],
  ["kan apostrophe i", core.romanizeInput("kan'i"), "ka|n|i"],
  ["n before y with apostrophe", core.romanizeInput("kin'yōbi"), "ki|n|yōbi"],
  ["nyu digraph", core.romanizeInput("nyu"), "nyu"],
  ["nna spelling", core.romanizeInput("anna"), "a|n|na"],
  ["pre-marked moraic N", core.romanizeInput("shi|n|bun"), "shi|n|bun"],
  ["canonical output is idempotent", core.convertText("shi|n|bun", "romaji", false), "shi|n|bun"],
  ["kana moraic N", core.kanaToNihonetic("しんよう"), "shi|n|you"],
  ["kana moraic N before vowel", core.kanaToNihonetic("かんい"), "ka|n|i"],
  ["terminal moraic N", core.kanaToNihonetic("ほん"), "ho|n|"],
  ["word-initial moraic N", core.kanaToNihonetic("んあ"), "|n|a"],

  // Small tsu and consonant doubling.
  ["gakkou", core.kanaToNihonetic("がっこう"), "gakkou"],
  ["kitte", core.kanaToNihonetic("きって"), "kitte"],
  ["chotto", core.kanaToNihonetic("ちょっと"), "chotto"],
  ["matcha", core.kanaToNihonetic("まっちゃ"), "matcha"],
  ["issho", core.kanaToNihonetic("いっしょ"), "issho"],
  ["mittsu", core.kanaToNihonetic("みっつ"), "mittsu"],
  ["shutchou", core.kanaToNihonetic("しゅっちょう"), "shutchou"],
  ["romaji gemination", core.romanizeInput("gakkou"), "gakkou"],
  ["romaji chotto", core.romanizeInput("chotto"), "chotto"],

  // Katakana, prolonged sound marks, foreign-sound combinations.
  ["coffee katakana", core.kanaToNihonetic("コーヒー"), "kōhī"],
  ["super katakana", core.kanaToNihonetic("スーパー"), "sūpā"],
  ["va series", core.kanaToNihonetic("ヴァイオリン"), "va-i-ori|n|"],
  ["vi series", core.kanaToNihonetic("ヴィ"), "vi"],
  ["ve series", core.kanaToNihonetic("ヴェ"), "ve"],
  ["vo series", core.kanaToNihonetic("ヴォ"), "vo"],
  ["fa series", core.kanaToNihonetic("ファミリー"), "famirī"],
  ["katakana tisshu", core.kanaToNihonetic("ティッシュ"), "tisshu"],

  // Fixed greetings, separators, punctuation, and word boundaries.
  ["konnichiwa kana", core.kanaToNihonetic("こんにちは"), "ko|n|nichi wa"],
  ["konbanwa kana", core.kanaToNihonetic("こんばんは"), "ko|n|ban wa"],
  ["konnichiwa romaji", core.romanizeInput("konnichiwa"), "ko|n|nichi wa"],
  ["konbanwa romaji", core.romanizeInput("konbanwa"), "ko|n|ban wa"],
  ["greeting punctuation", core.romanizeInput("konnichiwa!"), "ko|n|nichi wa!"],
  ["kana greeting punctuation", core.kanaToNihonetic("こんにちは。"), "ko|n|nichi wa。"],
  ["particle with spaces", core.kanaToNihonetic("わたし は ねこ"), "watashi wa neko"],
  ["romaji spaces preserved", core.romanizeInput("sushi desu"), "sushi desu"],
  ["punctuation preserved", core.romanizeInput("sushi, desu."), "sushi, desu."],
  ["existing hyphen preserved", core.romanizeInput("ko-i"), "ko-i"],

  // Devoicing and end-to-end mode selection.
  ["devoice suki", core.maybeDevoice("suki"), "sǔkǐ"],
  ["devoice desu", core.maybeDevoice("desu"), "desǔ"],
  ["devoice kiku", core.maybeDevoice("kiku"), "kǐkǔ"],
  ["devoice phrase-final punctuation", core.maybeDevoice("desu。"), "desǔ。"],
  ["do not devoice before next word", core.maybeDevoice("desu next"), "desu next"],
  ["do not devoice konnichiwa", core.maybeDevoice(core.romanizeInput("konnichiwa")), "ko|n|nichi wa"],
  ["do not devoice nichi before wa", core.maybeDevoice("nichi wa"), "nichi wa"],
  ["auto detects kana", core.convertText("あいうえお", "auto", false), "a-i-u-e-o"],
  ["auto detects romaji", core.convertText("aeiou", "auto", false), "a-ei-ou"],
  ["devoice kana end-to-end", core.convertText("すき", "kana", true), "sǔkǐ"],
  ["devoice romaji end-to-end", core.convertText("suki", "romaji", true), "sǔkǐ"],
  ["devoice disabled end-to-end", core.convertText("suki", "romaji", false), "suki"]
];

for (const [name, actual, expected] of cases) {
  check(name, actual, expected);
}

// Exercise worker helpers without downloading the external tokenizer package.
async function runWorkerChecks() {
  const workerPath = path.join(root, "kanji-worker.js");
  const original = fs.readFileSync(workerPath, "utf8");
  const workerSource = original.replace(/^import kuromoji from .*;\s*/m, "");
  if (workerSource === original) {
    throw new Error("Could not strip the worker's external import for isolated tests.");
  }

  const messages = [];
  const fakeSelf = {
    fetch: async () => { throw new Error("Unexpected network access in worker unit tests."); },
    postMessage: (message) => messages.push(message)
  };
  const worker = new Function(
    "self",
    "kuromoji",
    workerSource +
    "\nreturn { katakanaToHiragana, tokenReading, readAsHiragana, processMessage, setTokenizer(value) { tokenizer = value; }, activeRequestIds, cancelledIds };"
  )(fakeSelf, { builder() { throw new Error("Tokenizer builder should not run in isolated tests."); } });

  check("worker ready handshake", messages[0] && messages[0].type, "ready");
  check("worker katakana conversion", worker.katakanaToHiragana("ガッコウ"), "がっこう");
  check("worker V katakana conversion", worker.katakanaToHiragana("ヴァ"), "ゔぁ");
  check("worker particle は", worker.tokenReading({ surface_form: "は", reading: "ハ", pos: "助詞" }), "わ");
  check("worker particle へ", worker.tokenReading({ surface_form: "へ", reading: "ヘ", pos: "助詞" }), "え");
  check("worker particle を", worker.tokenReading({ surface_form: "を", reading: "ヲ", pos: "助詞" }), "を");
  check("worker reading fallback", worker.tokenReading({ surface_form: "カタカナ", reading: "*", pos: "名詞" }), "かたかな");

  worker.setTokenizer({
    tokenize(source) {
      if (source === "私猫。") {
        return [
          { surface_form: "私", reading: "ワタシ", pos: "名詞", word_position: 1 },
          { surface_form: "猫", reading: "ネコ", pos: "名詞", word_position: 2 },
          { surface_form: "。", reading: "。", pos: "記号", word_position: 3 }
        ];
      }
      if (source === "私 は 猫。") {
        return [
          { surface_form: "私", reading: "ワタシ", pos: "名詞", word_position: 1 },
          { surface_form: "は", reading: "ハ", pos: "助詞", word_position: 3 },
          { surface_form: "猫", reading: "ネコ", pos: "名詞", word_position: 5 },
          { surface_form: "。", reading: "。", pos: "記号", word_position: 6 }
        ];
      }
      return [{ surface_form: source, reading: "*", pos: "名詞", word_position: 1 }];
    }
  });

  check("worker token boundaries", worker.readAsHiragana("私猫。"), "わたし ねこ。");
  check("worker keeps explicit spaces and particle reading", worker.readAsHiragana("私 は 猫。"), "わたし わ ねこ。");
  check("worker reading cache", worker.readAsHiragana("私猫。"), "わたし ねこ。");

  worker.activeRequestIds.add("cancel-before-start");
  worker.cancelledIds.add("cancel-before-start");
  await worker.processMessage({ id: "cancel-before-start", lines: ["私"] });
  check("worker cancelled status", messages.at(-1) && messages.at(-1).type, "cancelled");
  check("worker removes cancelled active request", worker.activeRequestIds.has("cancel-before-start"), false);
  check("worker clears cancellation marker", worker.cancelledIds.has("cancel-before-start"), false);
}

runWorkerChecks()
  .then(() => {
    if (failures.length) {
      for (const failure of failures) {
        console.error(failure.name + ": expected " + JSON.stringify(failure.expected) +
          ", got " + JSON.stringify(failure.actual));
      }
      console.error("Failed " + failures.length + " of " + checks + " conversion and worker checks.");
      process.exitCode = 1;
    } else {
      console.log("Passed " + checks + " conversion and worker checks.");
    }
    console.log("Validated " + scripts.length + " inline script(s) in index.html.");
  })
  .catch((error) => {
    console.error(error && error.stack ? error.stack : error);
    process.exitCode = 1;
  });
