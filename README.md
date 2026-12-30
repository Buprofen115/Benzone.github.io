# Benzone · 苯真空间

`benzone.cn` 主站与 `tools.benzone.cn` 工具集合站源码：一个 GitHub 仓库、两个 Cloudflare Workers 项目。主站页面与工具集页面由 `build.js` 根据 `content/` 下的 JSON 生成，内容可在 Pages CMS 后台修改。

## 后台改内容（Pages CMS）

1. 打开 `https://app.pagescms.org`，GitHub 登录后进入项目 `Benzone.github.io`（分支 `main`）。
2. 左侧可编辑条目：「首页文案」「设计作品」「策划项目」「工具集页面」。
3. 修改字段后点保存：Pages CMS 提交到 `main`，Cloudflare 自动构建部署，约 1—2 分钟上线。
4. 换图：在图片字段里上传或选择图片。图片存放在 `site/assets/media/`，链接写作 `/assets/media/文件名`；上传带重名时会自动改成 URL 安全名称。
5. 作品增删：在「设计作品」列表里添加或删除条目。`slug` 决定页面地址 `/work/<slug>/`，改动后旧链接失效；`order` 决定列表顺序；`sub_category` 决定右下角标签与筛选项；`archived` 勾选后不在列表显示但详情页保留。

`site/index.html`、`site/works/`、`site/work/` 与 `tools/index.html` 由 `node build.js` 生成，不要直接手改，下次构建会覆盖。

## 目录地图

```
.
├── .pages.yml                     # Pages CMS 后台配置（字段、媒体目录）
├── build.js                       # 读取 content/*.json 生成主站与工具集 HTML（无依赖）
├── content/
│   ├── home.json                  # 入口页文案与三个入口
│   ├── works.json                 # 设计作品：名称、分类、文案、字体、图片
│   ├── strategy.json              # 策划项目：命题、判断、框架、角色
│   └── tools.json                 # 工具集页面：文案、图标色值、工具列表
├── site/                          # benzone.cn 主站（Worker：benzone）
│   ├── index.html                 # 生成物：入口页（无作品，仅文字入口）
│   ├── _redirects                 # 旧地址 301 到新地址
│   ├── works/presentation/index.html  # 生成物：设计列表（含筛选）
│   ├── works/strategy/index.html      # 生成物：策划列表
│   ├── works/strategy/<slug>/index.html  # 生成物：策划详情
│   ├── work/<slug>/index.html     # 生成物：设计作品详情
│   └── assets/
│       ├── media/                 # 所有作品图片（<slug>-01.jpg、<slug>-palette.png）
│       ├── css/                   # site.css、works.css、fonts.css、responsive.css
│       ├── js/                    # site.js（详情页顶栏）、filter.js（设计页筛选）
│       ├── fonts/                 # 字体文件
│       └── favicon.ico
├── tools/                         # tools.benzone.cn 工具站（Worker：benzone-tools）
│   ├── index.html                 # 生成物：工具集列表页
│   ├── hex-color-lab/index.html   # 色值对照台，单文件自包含
│   ├── network-status/index.html  # 网络状态检测台，单文件自包含
│   ├── film-negative/index.html   # 胶片负片还原器，单文件自包含
│   └── wrangler.jsonc
├── backup/                        # 文本与代码快照（按日期分目录，不含字体与图片）
├── wrangler.jsonc                 # 主站配置：assets.directory 指向 ./site
├── CNAME
└── README.md
```

## 本地生成

需要 Node.js 18 及以上，无第三方依赖：

```bash
node build.js
```

会重新生成入口页、列表页、详情页与工具集页面。构建前请确认 `content/*.json` 中是合法的 JSON。

## 约定

- 目录名、文件名统一小写英文与连字符，不使用空格、中文和大写字母。
- 作品图片统一放 `site/assets/media/`，命名为 `<slug>-01.jpg`、`<slug>-02.jpg`…，色卡为 `<slug>-palette.png`。
- 全站共用样式与脚本只放 `site/assets/`；工具页自带样式，不依赖主站资源。
- 新增作品：在 Pages CMS「设计作品」里新增条目，`slug` 用小写英文连字符，选好 `sub_category`，上传封面、色卡与详情图后保存，自动生成。
- 新增工具：在 `tools/` 下新建 `<slug>/` 放入自包含的 `index.html`，再在 Pages CMS「工具集页面」的工具列表里加一条，链接写 `./<slug>/`，保存后自动生成工具集页。
- 每次大改前在 GitHub 打一个标签（例如 `backup-20261223`），或把文本文件复制到 `backup/YYYYMMDD/`；字体和图片不放进 `backup/`。

## 部署

| 站点 | Worker 项目 | 构建命令（Build command） | 部署命令（Deploy command） | 入口配置 | 自定义域 |
|---|---|---|---|---|---|
| 主站 | `benzone` | `node build.js` | `npx wrangler deploy` | 根目录 `wrangler.jsonc`（`assets.directory: ./site`） | `benzone.cn` |
| 工具站 | `benzone-tools` | `node build.js` | `npx wrangler deploy -c tools/wrangler.jsonc` | `tools/wrangler.jsonc` | `tools.benzone.cn` |

推送到 `main` 分支后 Cloudflare 自动构建部署。工具集页由根目录 `build.js` 生成到 `tools/index.html`，工具站构建命令需在主站同一仓库根目录执行 `node build.js`；若工具站未接入 GitHub 自动构建，改由本地提交生成物后手动部署。
