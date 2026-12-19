# Benzone · 苯真空间

`benzone.cn` 的主站与工具集合站源码，一个仓库、两个 Cloudflare Workers 项目，均为纯静态文件，无构建步骤。

## 目录地图

```
.
├── site/                          # benzone.cn 主站（Worker：benzone）
│   ├── index.html                 # 首页：作品列表
│   ├── _redirects                 # 旧地址 301 到新地址
│   ├── work/                      # 一个作品一个文件夹
│   │   ├── boshitu/               # index.html + 01.jpg… + palette.png
│   │   ├── furuikang/
│   │   ├── mr-zhu/
│   │   ├── taian-oldstreet/
│   │   └── the-waves/
│   └── assets/
│       ├── css/                   # site.css、works.css、fonts.css、responsive.css
│       ├── js/site.js             # 详情页滚动时顶栏切换为文章标题
│       ├── fonts/                 # 字体文件
│       └── favicon.ico
├── tools/                         # tools.benzone.cn 工具站（Worker：benzone-tools）
│   ├── index.html                 # 工具集合页
│   ├── hex-color-lab/index.html   # 色值对照台，单文件自包含
│   └── wrangler.jsonc
├── wrangler.jsonc                 # 主站配置：assets.directory 指向 ./site
├── CNAME
└── README.md
```

## 约定

- 目录名、文件名统一小写英文与连字符，不使用空格、中文和大写字母。
- 每个作品、每个工具各占一个文件夹，自包含 HTML 与资源；新增时整文件夹复制再修改。
- 全站共用样式与脚本只放 `site/assets/`；工具页自带样式，不依赖主站资源。
- 作品图片按 `01.jpg`、`02.jpg` 命名，色卡统一为 `palette.png`。

## 新增一个作品

1. 复制 `site/work/boshitu/` 为 `site/work/<slug>/`（slug 用小写英文连字符）。
2. 替换其中的 `index.html` 文案，图片按 `01.jpg` 起重新编号，色卡命名 `palette.png`。
3. 在 `site/index.html` 的 `.works-grid` 中复制一张 `.work-card`，改封面路径、名称与链接，并更新 `.section-count` 的数量。

## 新增一个工具

1. 在 `tools/` 下新建 `<slug>/` 文件夹，放入自包含的 `index.html`（样式、脚本、数据均写在页面内）。
2. 在 `tools/index.html` 的 `.tool-grid` 中复制一张 `.tool-card`，修改标题、说明与链接，并更新 `.tool-count`。

## 部署

| 站点 | Worker 项目 | 入口配置 | 自定义域 |
|---|---|---|---|
| 主站 | `benzone` | 根目录 `wrangler.jsonc`（`assets.directory: ./site`） | `benzone.cn` |
| 工具站 | `benzone-tools` | `tools/wrangler.jsonc`，仓库根目录执行 `npx wrangler deploy -c tools/wrangler.jsonc` | `tools.benzone.cn` |

推送到 `main` 分支后 Cloudflare 自动构建部署。主站与工具站共用账号的静态资源流量（静态资源请求免费且不限量）。
