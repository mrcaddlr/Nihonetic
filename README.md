# Nihonetic

A lightweight, browser-based converter for the Nihonetic 1.0 romanization system.

**Live app:** Enable GitHub Pages for this repository and publish from the `main` branch, root folder.

## Features

- Convert hiragana and katakana into Nihonetic.
- Read kanji in mixed Japanese text with Kuroshiro + Kuromoji running in a background Web Worker, then convert the reading into Nihonetic.
- Process lyric lines progressively so kanji analysis does not block the page.
- Cache Kuromoji dictionary responses with a service worker and Cache Storage for repeat visits (subject to browser storage limits).
- Convert common Hepburn-style romaji into Nihonetic.
- Mark standalone moraic `ん` as `|n|`.
- Convert long vowels to macrons.
- Optionally annotate likely devoiced `i` and `u` sounds.
- Search Japanese songs through LRCLIB and convert available plain or synchronized lyrics.
- Copy converted text or converted lyrics.

## Run locally

No build tools, package manager, or server-side runtime are required.

1. Clone the repository.
2. Open `index.html` in a modern browser.
3. For kanji support, allow the browser to load Kuroshiro, Kuromoji, and its dictionary from jsDelivr the first time kanji is converted. The app registers a service worker to cache dictionary files for later visits; browser storage policies may evict cached data.
4. For song search, use a browser with internet access so the app can call LRCLIB.

## Deploy with GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **GitHub Actions** as the source.
3. The workflow in `.github/workflows/deploy.yml` publishes the repository root on every push to `main`; you can also run it manually from the Actions tab.

## LRCLIB

Song search uses the public LRCLIB API:

- Search: `GET https://lrclib.net/api/search?q=...` (returns lyrics text so the app can filter for Japanese-language results)
- Fetch a selected record: `GET https://lrclib.net/api/get/{id}`

The app requests lightweight search results first, then fetches lyrics only after a user selects a track. It sends an `X-User-Agent` client identifier and spaces requests to be considerate of LRCLIB's rate limits.

Lyrics are supplied by LRCLIB. Nihonetic is an independent conversion layer and is not affiliated with LRCLIB.

API documentation: https://lrclib.net/docs

## Conversion notes

- Kana is converted directly where possible.
- Kanji readings are resolved with Kuroshiro and Kuromoji inside `kanji-worker.js`, keeping dictionary initialization and tokenization off the page's main thread. Lyrics are romanized line by line as readings arrive.
- `sw.js` caches Kuromoji dictionary responses in Cache Storage. The cache is versioned and reused across visits where browser storage is retained; browsers can clear it under storage pressure or private-browsing policies.
- Kana-only text bypasses the kanji worker and is converted immediately. Names, unusual readings, and context-sensitive phrases may still need correction.
- The standalone `ん` marker is written `|n|`.
- Long-vowel normalization follows the Nihonetic 1.0 conventions, including common `ou → ō` and `ei → ē` sequences.
- Devoicing is optional and heuristic. It is an estimate, not a guarantee of how a particular speaker pronounces a word.
- Japanese particles such as `は` and `へ` can be ambiguous without grammatical context. The converter handles familiar fixed greetings; other ambiguous cases may need manual correction.

## Project

Nihonetic 1.0 — https://github.com/mrcaddlr/Nihonetic
