# Nihonetic

A pronunciation-first Japanese romanization system and browser-based converter.

**Live app:** https://mrcaddlr.github.io/Nihonetic/

## Website

The app is organized into three tabs:

- **Translator** — convert hiragana, katakana, and standard romaji. Kanji readings are estimated with Kuromoji when needed. Optional devoicing marks are available.
- **Lyrics** — search Japanese tracks through LRCLIB, open a result, and view converted lyrics.
- **Rulebook** — read the complete Nihonetic 1.0 standard, with worked examples and a guided conversion tutorial.

## Nihonetic 1.0: complete rules

Nihonetic is pronunciation-first. It aims to make the sound structure of Japanese easier to read consistently. It uses macrons only for repeated identical vowels, preserves the distinct sequences `ei` and `ou`, uses hyphens for other separate adjacent vowel sounds, and marks the standalone nasal mora as `|n|`.

### 1. Basic vowels

Use the five vowels `a, i, u, e, o`. Keep their values stable and do not add English-style extra letters. Each vowel represents a Japanese vowel sound.

Examples:

- `あ → a`
- `い → i`
- `う → u`
- `え → e`
- `お → o`
- `あいうえお → a-i-u-e-o`

### 2. Repeated vowels and macrons

Use a macron only when the same vowel letter is repeated. The standard conversions are:

| Input | Nihonetic |
|---|---|
| `aa` | `ā` |
| `ii` | `ī` |
| `uu` | `ū` |
| `ee` | `ē` |
| `oo` | `ō` |

The different-letter sequences `ei` and `ou` are not converted into macrons. Keep them written as two letters:

| Input | Nihonetic |
|---|---|
| `ei` | `ei` |
| `ou` | `ou` |

Examples: `おかあさん → okāsa|n|`, `おにいさん → onīsa|n|`, `すうがく → sūgaku`, `おねえさん → onēsa|n|`, `おおきい → ōkī`, `せんせい → se|n|sei`, `とうきょう → toukyou`.

The distinction is intentional: `ee` and `ei` do not share a spelling, and `oo` and `ou` do not share a spelling.

### 3. Vowel boundaries

Keep `ei` and `ou` intact as their own two-letter sequences. Put a hyphen between other neighboring vowel sounds when they belong to separate morae. This prevents them from being read as one English-style diphthong.

- `こい → ko-i`
- `あおい → a-o-i`
- `あかい → aka-i` (do not split consonant-vowel units into `a-ka-i`)
- `こう → kou` (preserve `ou`)
- `えい → ei` (preserve `ei`)

For standalone vowel strings, preserve `ei` and `ou` while separating other adjacent vowels: `aeio → a-ei-o`, `aeiou → a-ei-ou`.

### 4. Moraic N

The kana `ん` is represented with the marker `|n|` in the established Nihonetic examples. The vertical bars are silent boundary markers, not pauses or glottal stops.

Examples: `しんぶん → shi|n|bun`, `みんな → mi|n|na`, `かんい → ka|n|i`, `しんよう → shi|n|you`, `ほん → ho|n|`, `にほん → niho|n|`.

When entering ambiguous romaji, an apostrophe can clarify the boundary (for example, `kan'i`); Nihonetic output uses bars: `ka|n|i`.

### 5. Small っ and doubled consonants

Small `っ` marks a brief consonant hold. Double the first consonant of the following sound; do not pronounce it as a separate “tsu”.

- `がっこう → gakkou`
- `きって → kitte`
- `ちょっと → chotto`
- `まっちゃ → matcha` (`ch` becomes `tch`)
- `ざっし → zasshi`
- `いっしょ → issho`

### 6. Special consonant spellings

Use these fixed spellings:

| Kana | Write |
|---|---|
| し | `shi` |
| ち | `chi` |
| つ | `tsu` |
| ふ | `fu` |
| じ / ぢ | `ji` |
| ず / づ | `zu` |

Modern standard Japanese generally merges the pronunciations represented by じ/ぢ and ず/づ. Foreign-sound katakana combinations include `ヴァ/ヴィ/ヴェ/ヴォ → va/vi/ve/vo`, `ファ/フィ/フェ/フォ → fa/fi/fe/fo`, and `ティ → ti`.

The Japanese R is a brief tongue tap, not the English R.

### 7. Yōon and combined sounds

A large kana followed by small `ゃ, ゅ, or ょ` forms one contracted sound. Write it as one unit without a hyphen:

- `きゃ / きゅ / きょ → kya / kyu / kyo`
- `しゃ / しゅ / しょ → sha / shu / sho`
- `ちゃ / ちゅ / ちょ → cha / chu / cho`
- `じゃ / じゅ / じょ → ja / ju / jo`

Other rows follow the same pattern: `nya, hya, mya, rya, gya, bya, pya`, and their u/o forms.

### 8. Particles

When used grammatically as particles:

- `は → wa` (topic)
- `へ → e` (direction)
- `を → o` (object)

Inside ordinary words, use their normal readings: `は = ha`, `へ = he`, `を = o`.

Examples: `わたしはねこ → watashi wa neko`, `こんにちは → ko|n|nichi wa`, `こんばんは → ko|n|ban wa`.

Kana-only input can be ambiguous; spaces or context may be needed to identify particles correctly.

### 9. Devoiced vowels (optional)

Japanese `i` and `u` can be devoiced in some environments. Optionally mark likely devoiced vowels with carons: `ǐ` and `ǔ`.

Examples from the heuristic marker: `すき → sǔkǐ`, `です → desǔ`.

Devoicing varies by speaker, speed, and context. The converter's marker is an estimate, not a guarantee. Turn it off when a simpler spelling is preferred.

### 10. Spacing, punctuation, and capitalization

- Preserve spaces that are present in the input.
- Preserve Japanese and Western punctuation; punctuation is not pronounced.
- Output is lowercase by default.
- Use actual macron characters: `ā ē ī ō ū`.
- Use hyphens only to separate adjacent vowel sounds.
- The bars in `|n|` are silent notation, not punctuation.

### 11. Kanji and reading limits

Kana has a direct mapping. Kanji can have multiple readings depending on the word, grammar, and context. The website uses Kuromoji to estimate a reading, converts that reading to hiragana, and then applies Nihonetic rules.

Check names, uncommon words, poetry, lyrics, wordplay, dialect, and unusual spacing manually. A dictionary-based engine may select a plausible reading that is not the intended one.

### 12. Guided conversion tutorial

Use this order when converting unfamiliar text:

1. **Find the reading.** If the text contains kanji, determine its intended kana reading first. Example: 学校 → がっこう.
2. **Combine contracted kana.** Read small ゃ/ゅ/ょ together with the preceding kana: ちょ is `cho`.
3. **Apply consonant spellings.** Use `shi, chi, tsu, fu, ji` where appropriate.
4. **Mark moraic N.** Apply `|n|` to the standalone nasal mora.
5. **Handle small っ.** Double the following consonant: `がっこう → gakkou`.
6. **Resolve vowel spelling.** Convert repeated identical vowels into macrons; preserve `ei` and `ou` as written.
7. **Separate vowel sounds.** Use hyphens for separate adjacent vowels: `こい → ko-i`.
8. **Check grammar.** Change は/へ/を only when they are particles.
9. **Optionally mark devoicing.** Use `ǐ/ǔ` as an estimate, not a certainty.

Worked examples:

- `がっこう → gakkou`: ga + doubled k + ō.
- `こい → ko-i`: two separate vowel sounds.
- `せんせい → se|n|sei`: se + moraic N + the preserved `ei` sequence.
- `こんにちは → ko|n|nichi wa`: moraic N plus the fixed greeting spelling.
- `あおい → a-o-i`: each vowel is a separate sound.

### Scope

Nihonetic represents segmental sounds and selected timing distinctions. It does not encode pitch accent, tone of voice, emotion, or every phonetic variation.

## Run locally

No build tools or package manager are required. Serve the repository with a local static HTTP server or use GitHub Pages. Opening the page as `file://` is not recommended because browser module workers and cross-origin dictionary requests require a normal web origin.

The kana/romaji converter works locally without downloading the kanji dictionary. The first kanji conversion downloads the tokenizer module and its 12 compressed dictionary files from jsDelivr. A working internet connection is needed for this step and for LRCLIB search. Dictionary files are cached when the browser supports Cache Storage; storage may be cleared by browser policies.

## Deploy with GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **GitHub Actions** as the source.
3. The workflow in `.github/workflows/deploy.yml` publishes the repository root on every push to `main`; it can also be run manually from the Actions tab.

The deployment workflow checks the inline application script and the worker's module syntax before publishing.

## LRCLIB

Song search uses the public LRCLIB API:

- Search: `GET https://lrclib.net/api/search?q=...`
- Fetch a selected record: `GET https://lrclib.net/api/get/{id}`

Search results are filtered for Japanese kana in their lyrics. The app fetches the full selected record only after a track is chosen and sends an `X-User-Agent` client identifier.

Lyrics are supplied by LRCLIB. Nihonetic is an independent conversion layer and is not affiliated with LRCLIB.

API documentation: https://lrclib.net/docs

## Conversion notes

- Kana is converted directly using Nihonetic's mapping rules.
- Kanji readings are generated by Kuromoji's Japanese tokenizer in `kanji-worker.js`; the worker returns readings as hiragana, then Nihonetic converts them to its romanization.
- Dictionary files are loaded only when kanji is encountered. They are cached separately from converted lyric text.
- Repeated lyric readings are cached in memory while the page is open, and converted tracks are cached in session storage for the current tab session.
- Common names, uncommon readings, dialect, wordplay, and ambiguous phrases may still need correction.
- Devoicing is optional and heuristic.
