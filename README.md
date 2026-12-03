# Nihonetic

A lightweight, browser-based converter for the Nihonetic 1.0 romanization system.

**Live app:** Enable GitHub Pages for this repository and publish from the `main` branch, root folder.

## Features

- Convert hiragana and katakana into Nihonetic.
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
3. For song search, use a browser with internet access so the app can call LRCLIB.

## Deploy with GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select the `main` branch and `/(root)`.
4. Save. GitHub Pages will publish the site.

## LRCLIB

Song search uses the public LRCLIB API:

- Search: `GET https://lrclib.net/api/v2/search?q=...`
- Fetch a selected record: `GET https://lrclib.net/api/get/{id}`

The app requests lightweight search results first, then fetches lyrics only after a user selects a track. It sends an `X-User-Agent` client identifier and spaces requests to be considerate of LRCLIB's rate limits.

Lyrics are supplied by LRCLIB. Nihonetic is an independent conversion layer and is not affiliated with LRCLIB.

API documentation: https://lrclib.net/docs

## Conversion notes

- Kana is converted directly where possible.
- Kanji are preserved because their readings depend on context; convert kanji to kana first for a complete result.
- The standalone `ん` marker is written `|n|`.
- Long-vowel normalization follows the Nihonetic 1.0 conventions, including common `ou → ō` and `ei → ē` sequences.
- Devoicing is optional and heuristic. It is an estimate, not a guarantee of how a particular speaker pronounces a word.
- Japanese particles such as `は` and `へ` can be ambiguous without grammatical context. The converter handles familiar fixed greetings; other ambiguous cases may need manual correction.

## Project

Nihonetic 1.0 — https://github.com/mrcaddlr/Nihonetic
