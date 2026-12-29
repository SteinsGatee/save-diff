[![Save Diff](banner.svg)](https://steinsgatee.github.io/save-diff/)

**通关前后，存档到底改了什么？** 放进两份 JSON，列出数值、背包和任务的每一处变化。

What changed between two game saves? Drop in both files and see every difference.

**[打开工具](https://steinsgatee.github.io/save-diff/)** · [English](README.en.md)

[![两份示例存档有 11 处不同，金币从 420 变成 585](preview.png)](https://steinsgatee.github.io/save-diff/)

## 比较规则

| 内容 | 规则 |
| :-- | :-- |
| 数组 | 按内容对齐，对象优先按 `id`、`uuid`、`key` 或 `name` 对应。删掉背包第一格只算一处变化 |
| 数字数组 | 长度相同时（坐标、地图）按位置比较 |
| 顺序 | 列表只是换了顺序，算一处变化，并注明内容没变 |
| 对象 | 忽略键的顺序，新增或删除整个分支只算一处 |

列表里的对象会带上名字。看到 `/crew/0/hp` 时，旁边写着这是谁。筛选框里输入 `-playTime` 可以排除不关心的字段。

## 导出可以放心用

导出的是标准 JSON Patch（[RFC 6902](https://www.rfc-editor.org/rfc/rfc6902)），按顺序执行。每次比较后，页面都会把它应用到「之前」，确认结果和「之后」完全一致，不一致时会提示不要使用。

把 `{"coins":20,"items":["钥匙","药水"]}` 改成 `{"coins":15,"items":["药水"]}`，得到

```json
[
  {"op": "replace", "path": "/coins", "value": 15},
  {"op": "remove", "path": "/items/0"}
]
```

## 能打开的文件

- JSON，以及很多 HTML5 游戏使用的 Base64 编码 JSON。
- 一次拖入两份时，修改时间较早的放在左边。
- 格式有误时会指出大概在第几行。
- 超出 JavaScript 精确范围的大整数会给出提示，这类 ID 最好存成字符串。

文件只在浏览器里读取，不会上传，也不会改动原文件。

## 本地使用

下载 [index.html](index.html)，用浏览器打开即可。只有这一个文件，断网也能用。运行测试需要 Node.js 20 或更高版本，其中一项会用 4,000 对随机数据检查导出结果。

```sh
node --test
```
