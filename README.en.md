[![Save Diff](banner.svg)](https://steinsgatee.github.io/save-diff/?lang=en)

**What changed between two game saves?** Drop in both JSON files and see every number, item and quest flag that differs.

**[Open the tool](https://steinsgatee.github.io/save-diff/?lang=en)** · [中文](README.md)

[![The example saves have 11 differences. Coins went from 420 to 585](preview-en.png)](https://steinsgatee.github.io/save-diff/?lang=en)

## How it compares

| Content | Rule |
| :-- | :-- |
| Lists | Matched by content, and objects by `id`, `uuid`, `key` or `name` when they have one. Losing the first item in a bag is one change |
| Number lists | Compared by position when the length is the same, as for coordinates and maps |
| Order | A list that was only reordered is one change, marked as having the same items |
| Objects | Key order is ignored. Adding or removing a whole branch is one change |

Objects in a list carry their name, so next to `/crew/0/hp` you can read whose health it is. Type `-playTime` in the filter to leave a field out.

## An export you can trust

The export is a standard JSON Patch ([RFC 6902](https://www.rfc-editor.org/rfc/rfc6902)), applied in order. After every comparison the page applies it to the first save and checks that the result equals the second. If it ever does not, the page tells you not to use it.

Going from `{"coins":20,"items":["key","potion"]}` to `{"coins":15,"items":["potion"]}` gives

```json
[
  {"op": "replace", "path": "/coins", "value": 15},
  {"op": "remove", "path": "/items/0"}
]
```

## Files it opens

- JSON, and JSON wrapped in Base64 as many HTML5 games store it.
- Drop two files at once and the older one goes on the left.
- If a file is broken, the message points to the line.
- Integers too large for JavaScript to hold exactly are flagged. Such ids are safer as strings.

Files are read in the browser, never uploaded and never changed.

## Run it locally

Download [index.html](index.html) and open it. It is a single file and works offline. The tests need Node.js 20 or later. One of them checks the export against 4,000 random pairs.

```sh
node --test
```
