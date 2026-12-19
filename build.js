#!/usr/bin/env node
/**
 * Benzone 主站生成脚本
 *
 * 读取 content/home.json 与 content/works.json（由 Pages CMS 编辑），
 * 生成静态页面：
 *   site/index.html
 *   site/work/<slug>/index.html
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

if (!Array.isArray(worksRaw)) {
  throw new Error('content/works.json 必须是数组');
}

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const nl2br = (value) => esc(value).replace(/\r?\n/g, '<br>\n');

const isValidSlug = (slug) => typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

const works = worksRaw
  .map((work, index) => ({ ...work, _index: index }))
  .sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999) || a._index - b._index);

// 校验：slug 合法且唯一，必填字段存在
const seen = new Set();
for (const work of works) {
  if (!isValidSlug(work.slug)) {
    throw new Error(`作品 slug 不合法（只允许小写英文、数字、连字符）：${JSON.stringify(work.slug)}`);
  }
  if (seen.has(work.slug)) {
    throw new Error(`作品 slug 重复：${work.slug}`);
  }
  seen.add(work.slug);
  for (const key of ['name', 'title']) {
    if (!work[key]) throw new Error(`作品 ${work.slug} 缺少字段 ${key}`);
  }
  if (!work.cover) throw new Error(`作品 ${work.slug} 缺少封面图（cover）`);
}

const mediaUrl = (value) => {
  const v = String(value || '').trim();
  if (!v) return '';
  return v.startsWith('/') || /^https?:\/\//.test(v) ? v : '/' + v;
};

/* ---------------- 首页 ---------------- */

function renderHome() {
  const cards = works.map((work) => `                <a class="work-card" href="./work/${esc(work.slug)}/">
                    <div class="work-cover">
                        <img src="${esc(mediaUrl(work.cover))}" alt="${esc(work.title)}封面" loading="lazy" decoding="async">
                    </div>
                    <div class="work-meta">
                        <h3 class="work-name">${esc(work.name)}</h3>
                        <p class="work-en">${esc(work.en)}</p>
                        <p class="work-tag">${esc(work.category)}</p>
                    </div>
                </a>`);

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="dark">
    <title>${esc(home.page_title)}</title>
    <meta name="description" content="${esc(home.meta_description)}">
    <link rel="icon" href="./assets/favicon.ico" type="image/x-icon">
    <link rel="stylesheet" href="./assets/css/fonts.css">
    <link rel="stylesheet" href="./assets/css/site.css">
    <link rel="stylesheet" href="./assets/css/responsive.css">
    <link rel="prefetch" href="https://tools.benzone.cn/">
</head>
<body class="home">
    <header class="site-head">
        <a class="brand" href="./index.html" aria-label="苯真空间 Benzone 首页">${esc(home.title)} <span>${esc(home.en)}</span></a>
        <nav class="site-nav" aria-label="主导航">
            <a href="#works">作品</a>
            <a href="https://tools.benzone.cn/">工具</a>
        </nav>
    </header>

    <main>
        <section class="intro">
            <h1 class="home-title">${esc(home.title)}</h1>
            <p class="home-en">${esc(home.en)}</p>
            <p class="home-tagline">${esc(home.tagline)}</p>
        </section>

        <section class="works" id="works" aria-labelledby="works-title">
            <div class="section-head">
                <h2 id="works-title">${esc(home.works_title)} <span>${esc(home.works_en)}</span></h2>
                <span class="section-count">${esc(home.works_summary)}</span>
            </div>

            <div class="works-grid">
${cards.join('\n\n')}
            </div>
        </section>
    </main>

    <footer class="site-footer">
        <span>${esc(home.footer)}</span>
        <a href="https://tools.benzone.cn/">工具集合</a>
    </footer>
</body>
</html>
`;
}

/* ---------------- 作品详情页 ---------------- */

function renderFonts(fonts) {
  if (!Array.isArray(fonts)) return '';
  return fonts
    .filter((f) => f && Array.isArray(f.names) && f.names.length)
    .map((font) => {
      const nameClass = (style) => ('font-name' + (style ? ' ' + String(style).replace(/[^A-Za-z0-9_-]/g, '') : ''));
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
    <link rel="icon" href="../../assets/favicon.ico" type="image/x-icon">
    <link rel="stylesheet" href="../../assets/css/fonts.css">
    <link rel="stylesheet" href="../../assets/css/site.css">
    <link rel="stylesheet" href="../../assets/css/works.css">
    <link rel="stylesheet" href="../../assets/css/responsive.css">
    <script src="../../assets/js/site.js" defer></script>
</head>
<body class="work-page">
    <header class="head">
        <span class="head-link">
            <a href="../../index.html">全部作品</a>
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

/* ---------------- 输出 ---------------- */

const siteDir = path.join(ROOT, 'site');
const workRoot = path.join(siteDir, 'work');

// site/work 整个目录由本脚本生成（作品图片在 site/assets/media，不在这里）
fs.rmSync(workRoot, { recursive: true, force: true });

fs.writeFileSync(path.join(siteDir, 'index.html'), renderHome(), 'utf8');
for (const work of works) {
  const dir = path.join(workRoot, work.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), renderWork(work), 'utf8');
}

console.log(`build.js: 生成 site/index.html 与 ${works.length} 个作品页（${works.map((w) => w.slug).join(', ')}）`);
