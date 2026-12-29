# yuzono-hoshi-extensions

Converted [Yuzono](https://github.com/yuzono/anime-repo) Aniyomi extension index (`index.min.json`) restructured into the [Hoshi](https://github.com/Abenezer-Fekadu/hoshi-extensions) repository format (`extensions/index.json`) for learning purposes.

## Important: metadata stubs vs. working scrapers

Yuzono/Aniyomi extensions are **compiled Android APKs** written in Kotlin/JVM. The `index.min.json` file only contains metadata (name, package ID, version, languages, NSFW flag, torrent flag, and base URLs) — it does **not** contain JavaScript scraping code.

Because of that:
- All **267** anime extensions (365 sources) from Yuzono `index.min.json` are converted into schema-valid Hoshi manifests, source folders, built JS scripts, and `extensions/index.json` entries with verified SHA-256 digests.
- **2** extensions are implemented:
  - `en_animeheaven` — server-rendered HTML scraper ported from Yuzono's `AnimeHeaven.kt` (uses `Cookie` + `Referer` headers to unlock `gate.php`, filters decoy URLs, and returns direct MP4 streams from `*.animeheaven.me`).
  - `en_reanime` — ReAnime catalogue implementation embedded from [`Abenezer-Fekadu/hoshi-extensions`](https://github.com/Abenezer-Fekadu/hoshi-extensions) (browse, search, and episodes work; streaming is blocked by the site's encryption).
- **265** extensions are runnable **metadata stubs**: they register `browse`, `search`, `details`, and `streams` with `registerSource(...)` and throw a clear message explaining where to implement the site scraper (`extensions/sources/<id>/main.js` or `site.json`).

## Repository structure

```text
.
├── .gitignore
├── README.md
├── tools/
│   ├── convert_yuzono.py      # Pure-Python index.min.json -> Hoshi repo generator
│   └── validate_index.py      # Schema, parity, and SHA-256 validator
└── extensions/
    ├── hoshi.d.ts             # Hoshi JS runtime type definitions
    ├── repository.json        # Repository display name
    ├── index.json             # Generated Hoshi index (267 entries)
    ├── schema/
    │   └── manifest.schema.json
    ├── built/
    │   └── <id>.js            # Built JS scripts referenced by index.json
    └── sources/
        └── <id>/
            ├── manifest.json  # Source manifest (includes $schema)
            └── main.js        # Source script
```

## Field mapping (`index.min.json` → Hoshi `manifest`)

| Yuzono (`index.min.json`) | Hoshi (`manifest`) | Notes |
| --- | --- | --- |
| `pkg` (`eu.kanade.tachiyomi.animeextension.<lang>.<slug>`) | `id` | Normalized to `<lang>_<slug>` matching `^[a-z][a-z0-9_]*$` (collision-safe) |
| `name` | `name` | Strips `"Aniyomi: "` prefix |
| `code` | `version` | Positive integer (`1`–`103`) |
| — | `apiVersion` | Constant `1` |
| Package `lang` + `sources[].lang` | `language`, optional `languages` | Lowercased to match `^[a-z]{2,3}(-[a-z0-9]+)?$`; omits redundant `languages: ["all"]` |
| — | `types` | `["anime"]` |
| `sources[].baseUrl` | `hosts` | Deduplicated bare hostnames (`[]` for self-hosted/empty URL entries like Jellyfin) |
| `nsfw` (`1`) | `adult` | Set to `true` for NSFW entries (`90` extensions) |
| `name` (first alphanumeric char) | `icon` | Fallback single-character icon |
| — | `minRequestIntervalMs` | `500` |
| `pkg`, `version`, `torrent`, primary `baseUrl` | `description` | Documents original Yuzono metadata, torrent flag, and stub/implementation status |

## Regenerating & validating

Requires only Python 3 (zero third-party packages):

```bash
# Re-download Yuzono index.min.json and regenerate everything
python3 tools/convert_yuzono.py --clean

# Or convert a local file and plug in a working JS implementation
python3 tools/convert_yuzono.py \
  --input /path/to/index.min.json \
  --impl en_reanime=/path/to/reanime.js \
  --clean

# Validate every manifest, source/built parity, and all SHA-256 hashes
python3 tools/validate_index.py
```

## Using in Hoshi

1. In Hoshi, go to **Extensions → Add repository**.
2. Enter:
   ```text
   https://raw.githubusercontent.com/Abenezer-Fekadu/yuzono-hoshi-extensions/main/extensions/index.json
   ```
3. `en_reanime` provides catalogue browsing/search/episodes out of the box (streaming is blocked by the site's encryption); any other entry can be replaced by writing its scraper in `extensions/sources/<id>/main.js` (or `site.json`) and re-running the converter and validator.
