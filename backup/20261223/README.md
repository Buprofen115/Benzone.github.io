# Benzone · 苯真空间

`benzone.cn` 主站与 `tools.benzone.cn` 工具集合站源码：一个 GitHub 仓库、两个 Cloudflare Workers 项目。主站页面由 `build.js` 根据 `content/` 下的 JSON 生成，内容可在 Pages CMS 后台修改；工具站为纯静态文件。

## 后台改内容（Pages CMS）

1. 打开 `https://app.pagescms.org`，GitHub 登录后进入项目 `Benzone.github.io`（分支 `main`）。
2. 左侧可编辑条目：「首页文案」「作品」。
3. 修改字段后点保存：Pages CMS 提交到 `main`，Cloudflare 自动构建部署，约 1—2 分钟上线。
4. 换图：在图片字段里上传或选择图片。图片存放在 `site/assets/media/`，链接写作 `/assets/media/文件名`；上传带重名时会自动改成 URL 安全名称。
5. 作品增删：在「作品」列表里添加或删除条目。`slug` 决定页面地址 `/work/<slug>/`，改动后旧链接失效；`order` 决定首页顺序。

`site/index.html` 与 `site/work/<slug>/index.html` 由 `node build.js` 生成，不要直接手改，下次构建会覆盖。

## 目录地图

```
.
├── .pages.yml                     # Pages CMS 后台配置（字段、媒体目录）
├── build.js                       # 读取 content/*.json 生成主站 HTML（无依赖）
├── content/
│   ├── home.json                  # 首页文案与作品区标题
│   └── works.json                 # 作品列表：名称、文案、字体、图片
├── site/                          # benzone.cn 主站（Worker：benzone）
│   ├── index.html                 # 生成物：首页
│   ├── _redirects                 # 旧地址 301 到新地址
│   ├── work/<slug>/index.html     # 生成物：作品详情页
│   └── assets/
│       ├── media/                 # 所有作品图片（<slug>-01.jpg、<slug>-palette.png）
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

## 本地生成

需要 Node.js 18 及以上，无第三方依赖：

```bash
node build.js
```

会重新生成 `site/index.html` 与 5 个 `site/work/<slug>/index.html`。构建前请确认 `content/works.json` 中是合法的 JSON。

## 约定

- 目录名、文件名统一小写英文与连字符，不使用空格、中文和大写字母。
- 作品图片统一放 `site/assets/media/`，命名为 `<slug>-01.jpg`、`<slug>-02.jpg`…，色卡为 `<slug>-palette.png`。
- 全站共用样式与脚本只放 `site/assets/`；工具页自带样式，不依赖主站资源。
- 新增作品：在 Pages CMS「作品」里新增条目，`slug` 用小写英文连字符，上传封面、色卡与详情图后保存；首页与详情页自动生成，无需改代码。

## 新增一个工具

1. 在 `tools/` 下新建 `<slug>/` 文件夹，放入自包含的 `index.html`（样式、脚本、数据均写在页面内）。
2. 在 `tools/index.html` 的 `.tool-grid` 中复制一张 `.tool-card`，修改标题、说明与链接，并更新 `.tool-count`。

## 部署

| 站点 | Worker 项目 | 构建命令（Build command） | 部署命令（Deploy command） | 入口配置 | 自定义域 |
|---|---|---|---|---|---|
| 主站 | `benzone` | `node build.js` | `npx wrangler deploy` | 根目录 `wrangler.jsonc`（`assets.directory: ./site`） | `benzone.cn` |
| 工具站 | `benzone-tools` | 留空 | `npx wrangler deploy -c tools/wrangler.jsonc` | `tools/wrangler.jsonc` | `tools.benzone.cn` |

推送到 `main` 分支后 Cloudflare 自动构建部署。主站与工具站共用账号的静态资源流量（静态资源请求免费且不限量）。
