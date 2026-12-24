#!/usr/bin/env node
/**
 * Benzone 站点生成脚本
 *
 * 读取 content/ 下的 JSON（由 Pages CMS 编辑），生成静态页面：
 *   site/index.html                         入口页
 *   site/works/presentation/index.html      设计作品列表（含分类筛选）
 *   site/works/strategy/index.html          策划项目列表
 *   site/works/strategy/<slug>/index.html   策划项目详情
 *   site/work/<slug>/index.html             设计作品详情（含已归档项目，仅保留页面）
 *   tools/index.html                        工具集页面（含图标与 favicon）
 *
 * 用法：node build.js
 * 依赖：仅 Node.js 内置模块，无第三方依赖。
 */

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

const home = readJson('content/home.json');
const worksRaw = readJson('content/works.json');
const strategyRaw = readJson('content/strategy.json');
const toolsData = readJson('content/tools.json');

if (!Array.isArray(worksRaw)) throw new Error('content/works.json 必须是数组');
if (!Array.isArray(strategyRaw)) throw new Error('content/strategy.json 必须是数组');

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const nl2br = (value) => esc(value).replace(/\r?\n/g, '<br>\n');

const pad2 = (n) => (n < 10 ? '0' : '') + n;

const isValidSlug = (slug) => typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

const mediaUrl = (value) => {
  const v = String(value || '').trim();
  if (!v) return '';
  return v.startsWith('/') || /^https?:\/\//.test(v) ? v : '/' + v;
};

const sortByOrder = (list) =>
  list
    .map((item, index) => ({ ...item, _index: index }))
    .sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999) || a._index - b._index);

const validateSlugs = (list, label) => {
  const seen = new Set();
  for (const item of list) {
    if (!isValidSlug(item.slug)) {
      throw new Error(`${label} slug 不合法（只允许小写英文、数字、连字符）：${JSON.stringify(item.slug)}`);
    }
    if (seen.has(item.slug)) throw new Error(`${label} slug 重复：${item.slug}`);
    seen.add(item.slug);
  }
};

const works = sortByOrder(worksRaw);
validateSlugs(works, '作品');
for (const work of works) {
  for (const key of ['name', 'title', 'sub_category']) {
    if (!work[key]) throw new Error(`作品 ${work.slug} 缺少字段 ${key}`);
  }
  if (!work.cover) throw new Error(`作品 ${work.slug} 缺少封面图（cover）`);
}
const activeWorks = works.filter((work) => !work.archived);

const strategies = sortByOrder(strategyRaw);
validateSlugs(strategies, '策划项目');
for (const item of strategies) {
  if (!item.name) throw new Error(`策划项目 ${item.slug} 缺少字段 name`);
}

const SUB_CATEGORIES = ['演示设计', '品牌设计', 'Logo设计', '平面设计'];

/* ---------------- 公共片段 ---------------- */

function siteHead(active) {
  const navItem = (key, href, label) => {
    const cls = active === key ? ' class="current"' : '';
    return `            <a href="${href}"${cls}>${label}</a>`;
  };
  return `<header class="site-head">
        <a class="brand" href="/" aria-label="${esc(home.title)} ${esc(home.en)} 首页">${esc(home.title)} <span>${esc(home.en)}</span></a>
        <nav class="site-nav" aria-label="主导航">
${navItem('design', '/works/presentation/', '设计')}
${navItem('strategy', '/works/strategy/', '策划')}
${navItem('tools', 'https://tools.benzone.cn/', '工具 ↗')}
        </nav>
    </header>`;
}

/* ---------------- 首页（入口页） ---------------- */

function renderHome() {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="dark">
    <title>${esc(home.page_title)}</title>
    <meta name="description" content="${esc(home.meta_description)}">
    <link rel="icon" href="/assets/favicon.ico" type="image/x-icon">
    <link rel="stylesheet" href="/assets/css/fonts.css">
    <link rel="stylesheet" href="/assets/css/site.css">
    <link rel="stylesheet" href="/assets/css/responsive.css">
    <link rel="prefetch" href="https://tools.benzone.cn/">
</head>
<body class="home">
    ${siteHead('')}

    <main class="gateway">
        <h1 class="home-title">${esc(home.title)}</h1>
        <p class="home-en">${esc(home.en)}</p>
        <p class="home-tagline">${esc(home.tagline)}</p>
    </main>

    <footer class="site-footer">
        <span>${esc(home.footer)}</span>
    </footer>
</body>
</html>
`;
}

/* ---------------- 设计作品列表 ---------------- */

function renderWorkCard(work) {
  return `            <a class="work-card" href="/work/${esc(work.slug)}/" data-cat="${esc(work.sub_category)}">
                <div class="work-cover">
                    <img src="${esc(mediaUrl(work.cover))}" alt="${esc(work.title)}封面" loading="lazy" decoding="async">
                </div>
                <div class="work-meta">
                    <h3 class="work-name">${esc(work.name)}</h3>
                    <p class="work-en">${esc(work.en)}</p>
                    <span class="work-tag">${esc(work.sub_category)}</span>
                </div>
            </a>`;
}

function renderDesignList() {
  const counts = {};
  activeWorks.forEach((work) => {
    counts[work.sub_category] = (counts[work.sub_category] || 0) + 1;
  });
  const total = activeWorks.length;

  const options = [
    `<button class="filter-opt active" type="button" role="menuitemradio" aria-checked="true" data-cat="全部"><span class="lbl">全部</span><span class="cnt">${pad2(total)}</span></button>`
  ]
    .concat(
      SUB_CATEGORIES.map((cat) => {
        const n = counts[cat] || 0;
        return `<button class="filter-opt" type="button" role="menuitemradio" aria-checked="false" data-cat="${esc(cat)}"><span class="lbl">${esc(cat)}</span><span class="cnt">${pad2(n)}</span></button>`;
      })
    )
    .join('\n                        ');

  const cards = activeWorks.map(renderWorkCard).join('\n\n');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="dark">
    <title>设计 · ${esc(home.title)} ${esc(home.en)}</title>
    <meta name="description" content="${esc(home.title)}的设计作品：演示设计、品牌设计等。">
    <link rel="icon" href="/assets/favicon.ico" type="image/x-icon">
    <link rel="stylesheet" href="/assets/css/fonts.css">
    <link rel="stylesheet" href="/assets/css/site.css">
    <link rel="stylesheet" href="/assets/css/responsive.css">
    <script src="/assets/js/filter.js" defer></script>
</head>
<body>
    ${siteHead('design')}

    <main class="page">
        <a class="crumb" href="/"><span aria-hidden="true">←</span> 首页</a>
        <div class="list-head">
            <h1>设计 <span>DESIGN WORKS</span></h1>
            <div class="list-tools">
                <span class="list-count" id="workCount">${pad2(total)} 个项目</span>
                <div class="filter">
                    <button class="filter-btn" id="filterBtn" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="filterMenu">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4"/></svg>
                        <span class="filter-label">筛选</span>
                        <svg class="chev" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
                    </button>
                    <div class="filter-menu" id="filterMenu" role="menu" aria-label="按类别筛选">
                        ${options}
                    </div>
                </div>
            </div>
        </div>

        <div class="works-grid">
${cards}
        </div>
        <p class="empty-state" id="workEmpty">该类目暂无公开项目</p>
    </main>
</body>
</html>
`;
}

/* ---------------- 策划列表与详情 ---------------- */

function renderStrategyList() {
  const cards = strategies
    .map(
      (item) => `            <a class="work-card" href="/works/strategy/${esc(item.slug)}/">
                <div class="work-cover"${item.cover_gradient ? ` style="background: ${esc(item.cover_gradient)};"` : ''}></div>
                <div class="work-meta">
                    <h3 class="work-name">${esc(item.name)}</h3>
                    <p class="work-en">${esc(item.en)}${item.en_note ? `（${esc(item.en_note)}）` : ''}</p>
                    <span class="work-tag">${esc(item.tag || '策划')}</span>
                </div>
            </a>`
    )
    .join('\n\n');

  const grid = strategies.length
    ? `        <div class="works-grid">
${cards}
        </div>`
    : '        <p class="empty-state show">内容整理中</p>';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="dark">
    <title>策划 · ${esc(home.title)} ${esc(home.en)}</title>
    <meta name="description" content="${esc(home.title)}的策划项目：命题拆解、策略判断与方案框架。">
    <link rel="icon" href="/assets/favicon.ico" type="image/x-icon">
    <link rel="stylesheet" href="/assets/css/fonts.css">
    <link rel="stylesheet" href="/assets/css/site.css">
    <link rel="stylesheet" href="/assets/css/responsive.css">
</head>
<body>
    ${siteHead('strategy')}

    <main class="page">
        <a class="crumb" href="/"><span aria-hidden="true">←</span> 首页</a>
        <div class="list-head">
            <h1>策划 <span>STRATEGY &amp; PROPOSAL</span></h1>
            <span class="list-count">${pad2(strategies.length)} 个项目</span>
        </div>

${grid}
    </main>
</body>
</html>
`;
}

function renderStrategyDetail(item) {
  const steps = (Array.isArray(item.framework) ? item.framework : [])
    .filter(Boolean)
    .map(
      (label, index) => `                <div class="step"><div class="n">${pad2(index + 1)}</div><div class="t">${esc(label)}</div></div>`
    )
    .join('\n');

  const block = (title, en, inner) =>
    inner
      ? `        <div class="detail-block">
            <h2>${title} <span>${en}</span></h2>
${inner}
        </div>`
      : '';

  const blocks = [
    block('命题与难点', 'BRIEF', item.brief ? `            <p>${esc(item.brief)}</p>` : ''),
    block('判断', 'JUDGEMENT', item.judgement ? `            <p>${esc(item.judgement)}</p>` : ''),
    block('框架', 'FRAMEWORK', steps ? `            <div class="steps">\n${steps}\n            </div>` : ''),
    block('角色', 'ROLE', item.role ? `            <p>${esc(item.role)}</p>` : '')
  ]
    .filter(Boolean)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="dark">
    <title>${esc(item.name)} · ${esc(home.title)} ${esc(home.en)}</title>
    <meta name="description" content="${esc(item.brief || item.name)}">
    <link rel="icon" href="/assets/favicon.ico" type="image/x-icon">
    <link rel="stylesheet" href="/assets/css/fonts.css">
    <link rel="stylesheet" href="/assets/css/site.css">
    <link rel="stylesheet" href="/assets/css/responsive.css">
</head>
<body>
    ${siteHead('strategy')}

    <main class="detail">
        <a class="crumb" href="/works/strategy/"><span aria-hidden="true">←</span> 策划</a>
        <h1 class="detail-title">${esc(item.name)}</h1>
        <p class="detail-en">${esc(item.en)}${item.en_note ? ` · ${esc(item.en_note)}` : ''}</p>

${blocks}
    </main>
</body>
</html>
`;
}

/* ---------------- 设计作品详情 ---------------- */

function renderFonts(fonts) {
  if (!Array.isArray(fonts)) return '';
  return fonts
    .filter((f) => f && Array.isArray(f.names) && f.names.length)
    .map((font) => {
      const nameClass = (style) => 'font-name' + (style ? ' ' + String(style).replace(/[^A-Za-z0-9_-]/g, '') : '');
      const names = font.names.filter((n) => n && n.text);
      let nameHtml;
      if (names.length > 1) {
        const inner = names
          .map((n) => `                        <div class="${nameClass(n.style)}">${esc(n.text)}</div>`)
          .join('\n                        <div class="seperator">+</div>\n');
        nameHtml = `                    <div class="font-names">
${inner}
                    </div>`;
      } else if (names.length === 1) {
        nameHtml = `                    <div class="${nameClass(names[0].style)}">${esc(names[0].text)}</div>`;
      } else {
        nameHtml = '';
      }
      return `                <div class="font-style">
                    <div class="small-title">${esc(font.label)}</div>
${nameHtml}
                </div>`;
    })
    .join('\n');
}

function renderWork(work) {
  const title = esc(work.title);
  const cover = mediaUrl(work.cover);
  const palette = mediaUrl(work.palette_image);
  const images = (Array.isArray(work.images) ? work.images : [])
    .map(mediaUrl)
    .filter(Boolean)
    .map((src) => {
      const m = /-(\d{2,})\.[A-Za-z0-9]+$/.exec(src);
      const num = m ? m[1] : '';
      return `                <img src="${esc(src)}" alt="${title}内页${num ? ' ' + num : ''}" loading="lazy" decoding="async">`;
    });

  const paletteBlock = palette
    ? `            <div class="color-palette">
                <img src="${esc(palette)}" alt="${title}项目配色色卡" loading="lazy" decoding="async">
            </div>`
    : '';

  const paletteText = work.palette_text
    ? `
            <p class="text">
                ${nl2br(work.palette_text)}
            </p>`
    : '';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="dark">
    <title>${title} · 苯真空间 Benzone</title>
    <link rel="icon" href="/assets/favicon.ico" type="image/x-icon">
    <link rel="stylesheet" href="../../assets/css/fonts.css">
    <link rel="stylesheet" href="../../assets/css/site.css">
    <link rel="stylesheet" href="../../assets/css/works.css">
    <link rel="stylesheet" href="../../assets/css/responsive.css">
    <script src="../../assets/js/site.js" defer></script>
</head>
<body class="work-page">
    <header class="head">
        <span class="head-link">
            <a href="/works/presentation/">设计</a>
            <span class="sep">/</span>
            <span>${title}</span>
        </span>
    </header>
    <main class="page">
        <article class="article">
            <h1 class="article-title">${title}</h1>
            <img src="${esc(cover)}" alt="${title}封面">
${work.background ? `            <h2 class="header">项目背景</h2>
            <p class="text">
                ${nl2br(work.background)}
            </p>` : ''}
            <h2 class="header">设计风格</h2>
            <p class="text">配色 Color Palette</p>
${paletteBlock}${paletteText}
            <p class="text">字体 Fonts</p>
            <div class="font-container">
${renderFonts(work.fonts)}
            </div>
            <section class="pictures">
                <h2 class="header">详情展示</h2>
${images.join('\n')}
            </section>
        </article>
    </main>
</body>
</html>
`;
}

/* ---------------- 工具集页面 ---------------- */

function faviconFromIcon(icon) {
  const bg = (icon && icon.background) || '#FFFFFF';
  const colors =
    icon && Array.isArray(icon.colors) && icon.colors.length >= 4
      ? icon.colors.slice(0, 4)
      : ['#E4002B', '#FFCD00', '#005EB8', '#161615'];
  const squares = [
    [6, 6, colors[0]],
    [17, 6, colors[1]],
    [6, 17, colors[2]],
    [17, 17, colors[3]]
  ]
    .map(([x, y, c]) => `<rect x='${x}' y='${y}' width='9' height='9' rx='2' fill='${c}'/>`)
    .join('');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='7' fill='${bg}'/>${squares}</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

function renderToolsPage() {
  const icon = toolsData.icon || {};
  const iconColors =
    Array.isArray(icon.colors) && icon.colors.length >= 4
      ? icon.colors.slice(0, 4)
      : ['#E4002B', '#FFCD00', '#005EB8', '#161615'];
  const iconBg = icon.background || '#FFFFFF';
  const tools = sortByOrder(Array.isArray(toolsData.tools) ? toolsData.tools : []);

  const marks = iconColors.map((c) => `<i style="background:${esc(c)}"></i>`).join('');

  const cards = tools
    .map((tool) => {
      const sw = (Array.isArray(tool.swatches) && tool.swatches.length ? tool.swatches : iconColors)
        .slice(0, 4)
        .map((c) => `<span style="background:${esc(c)}"></span>`)
        .join('');
      return `            <a class="tool-card" href="${esc(tool.href)}">
                <div class="swatches" aria-hidden="true">${sw}</div>
                <h3>${esc(tool.name)}</h3>
                <p class="tool-en">${esc(tool.en)}</p>
                <p class="tool-desc">${esc(tool.desc)}</p>
                <span class="tool-open">${esc(tool.open_label || '打开工具')}</span>
            </a>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<title>${esc(toolsData.page_title || '工具集')}</title>
<meta name="description" content="${esc(toolsData.meta_description)}">
<link rel="icon" href="${faviconFromIcon(icon)}">
<style>
    :root {
        --l-bg: #F2F1ED;
        --l-ink: #161615;
        --l-ink2: #3D3C37;
        --l-ink3: #6B6962;
        --l-line: #E5E2DA;
        --l-line2: #D8D5CC;
        --max: 1040px;
        --gutter: clamp(20px, 5vw, 48px);
        --latin: 'Titill', Georgia, 'Times New Roman', serif;
    }

    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
        background: var(--l-bg);
        color: var(--l-ink);
        font-family: 'Harmony', 'PingFang SC', 'Microsoft YaHei', 'Segoe UI', sans-serif;
        line-height: 1.6;
        -webkit-font-smoothing: antialiased;
    }
    a { color: inherit; text-decoration: none; }

    .t-head {
        width: 100%;
        max-width: calc(var(--max) + var(--gutter) * 2);
        margin: 0 auto;
        padding: 28px var(--gutter);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        border-bottom: 1px solid var(--l-line);
    }
    .t-brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .t-mark { width: 24px; height: 24px; flex: none; display: grid; grid-template-columns: 1fr 1fr; gap: 3px; padding: 0; }
    .t-mark i { display: block; border-radius: 3px; }
    .t-name { font-size: 15px; font-weight: 700; letter-spacing: 0.02em; white-space: nowrap; }
    .t-cap { font-family: var(--latin); font-size: 11px; letter-spacing: 0.08em; color: var(--l-ink3); padding-left: 12px; border-left: 1px solid var(--l-line2); white-space: nowrap; }

    .t-main {
        width: 100%;
        max-width: calc(var(--max) + var(--gutter) * 2);
        margin: 0 auto;
        padding: clamp(40px, 7vw, 84px) var(--gutter) 48px;
    }
    .t-eyebrow { font-size: 11px; letter-spacing: 0.24em; color: var(--l-ink3); }
    .t-main h1 { margin-top: 14px; font-size: clamp(38px, 6.6vw, 68px); font-weight: 650; line-height: 1.1; letter-spacing: -0.01em; }
    .t-lead { max-width: 34em; margin-top: 18px; font-size: 16px; color: var(--l-ink2); }

    .tool-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px 24px; flex-wrap: wrap; margin-top: clamp(36px, 5vw, 56px); margin-bottom: 18px; }
    .tool-head h2 { font-size: 14px; font-weight: 650; letter-spacing: 0.08em; }
    .tool-head h2 span { margin-left: 8px; font-family: var(--latin); font-size: 11px; font-weight: 400; letter-spacing: 0.18em; color: var(--l-ink3); }
    .tool-count { font-size: 12px; color: var(--l-ink3); }
    .tool-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    .tool-card {
        display: block;
        border: 1px solid var(--l-line);
        background: #fff;
        border-radius: 10px;
        padding: 0 0 22px;
        overflow: hidden;
        transition: border-color 0.2s ease, transform 0.25s ease, box-shadow 0.25s ease;
    }
    .tool-card:hover, .tool-card:focus-visible { border-color: var(--l-ink); transform: translateY(-2px); outline: none; box-shadow: 0 8px 24px rgba(22, 22, 21, 0.08); }
    .swatches { display: grid; grid-template-columns: repeat(4, 1fr); height: 78px; margin-bottom: 18px; }
    .tool-card h3 { padding: 0 20px; font-size: 19px; font-weight: 650; letter-spacing: 0.02em; }
    .tool-en { padding: 4px 20px 0; font-family: var(--latin); font-size: 11px; letter-spacing: 0.12em; color: var(--l-ink3); }
    .tool-desc { padding: 10px 20px 0; font-size: 13.5px; color: var(--l-ink2); line-height: 1.7; }
    .tool-open { display: inline-block; margin: 16px 20px 0; font-size: 12px; color: var(--l-ink); border-bottom: 1px solid var(--l-ink); padding-bottom: 1px; }

    .t-foot {
        width: 100%;
        max-width: calc(var(--max) + var(--gutter) * 2);
        margin: 0 auto;
        padding: 22px var(--gutter) 30px;
        border-top: 1px solid var(--l-line);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        font-size: 12px;
        color: var(--l-ink3);
    }
    .t-credit { color: var(--l-ink3); letter-spacing: 0.04em; border-bottom: 1px solid transparent; padding-bottom: 1px; transition: color 0.2s ease, border-color 0.2s ease; }
    .t-credit:hover, .t-credit:focus-visible { color: var(--l-ink); border-color: var(--l-ink); outline: none; }

    @media (max-width: 720px) {
        .tool-grid { grid-template-columns: 1fr; }
        .t-cap { display: none; }
    }
    @media (prefers-reduced-motion: reduce) {
        * { transition: none !important; }
    }
</style>
<link rel="prefetch" href="https://benzone.cn/">
</head>
<body>
    <header class="t-head">
        <div class="t-brand">
            <span class="t-mark" aria-hidden="true" style="background:${esc(iconBg)}">${marks}</span>
            <span class="t-name">${esc(toolsData.title)}</span>
            <span class="t-cap">${esc(toolsData.eyebrow || 'TOOLS')}</span>
        </div>
    </header>

    <main class="t-main">
        <p class="t-eyebrow">${esc(toolsData.eyebrow || 'TOOLS')}</p>
        <h1>${esc(toolsData.title)}</h1>
        <p class="t-lead">${esc(toolsData.lead)}</p>

        <div class="tool-head">
            <h2>${esc(toolsData.section_title)} <span>${esc(toolsData.section_en)}</span></h2>
            <span class="tool-count">${pad2(tools.length)} 个工具 · 持续更新</span>
        </div>

        <section class="tool-grid" aria-label="工具列表">
${cards}
        </section>
    </main>

    <footer class="t-foot">
        <span>${esc(toolsData.footer)}</span>
        <a class="t-credit" href="${esc(toolsData.credit_url || 'https://benzone.cn/')}">${esc(toolsData.credit || 'Designed by Benzone')}</a>
    </footer>
</body>
</html>
`;
}

/* ---------------- 输出 ---------------- */

const siteDir = path.join(ROOT, 'site');
const workRoot = path.join(siteDir, 'work');
const worksRoot = path.join(siteDir, 'works');
const toolsDir = path.join(ROOT, 'tools');

// 生成目录整体重建（图片、字体等静态资源另有位置，不在此列）
fs.rmSync(workRoot, { recursive: true, force: true });
fs.rmSync(worksRoot, { recursive: true, force: true });

const write = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
};

write(path.join(siteDir, 'index.html'), renderHome());
write(path.join(worksRoot, 'presentation', 'index.html'), renderDesignList());
write(path.join(worksRoot, 'strategy', 'index.html'), renderStrategyList());
for (const item of strategies) {
  write(path.join(worksRoot, 'strategy', item.slug, 'index.html'), renderStrategyDetail(item));
}
for (const work of works) {
  write(path.join(workRoot, work.slug, 'index.html'), renderWork(work));
}
write(path.join(toolsDir, 'index.html'), renderToolsPage());

console.log(
  `build.js: 首页 + 设计列表(${activeWorks.length}/${works.length} 个公开) + 策划(${strategies.length}) + 作品详情(${works.length}) + 工具集(${(toolsData.tools || []).length})`
);
