import { readFile, mkdir, writeFile, cp, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { renderChronicles } from './render-chronicles.mjs';
import { renderHome, renderCollection } from './render-exhibition.mjs';
import { renderDetail } from './render-detail.mjs';
import { credit, esc, path, external } from './render-shared.mjs';

const exhibition = JSON.parse(await readFile('src/exhibition.json', 'utf8'));
const data = JSON.parse(await readFile('src/collection.json', 'utf8'));
const { categories, chronicles, videos = [] } = data;
const exhibits = data.exhibits.map(e => ({
  ...e,
  summary: e.presentation?.summary || e.summary,
  designDetails: e.presentation?.designDetails || e.designDetails,
  awards: (e.awards || []).map(a => ({
    ...a,
    programId: a.programId || (a.name === 'Good Design Award' ? 'g-mark' : '')
  }))
}));
const awardPrograms = JSON.parse(await readFile('docs/award-programs.json', 'utf8'));
const availableAwardPrograms = awardPrograms.programs.filter(program =>
  exhibits.some(e => e.awards.some(a => a.programId === program.id)));
const bySlug = new Map(exhibits.map((e) => [e.slug, e]));
const categoryName = (id) => categories.find((c) => c.id === id)?.name || id;
const sorted = [...exhibits].sort((a,b) => a.year-b.year || a.name.localeCompare(b.name, 'zh-CN'));
const reviewedOn = exhibits.map(e => e.reviewedOn).filter(Boolean).sort().at(-1) || '';
const decades = [...new Set(sorted.map((e) => Math.floor(e.year/10)*10))];
const navigation = [['home','首页','/'],['exhibits','馆藏','/exhibits/'],['chronicles','产品编年史','/chronicles/'],['about','关于','/about/']];

const origin = 'https://circuit-museum.lighthousexy.workers.dev';
const descriptions = {
  '': `${exhibition.title.join('')}。${exhibition.lead}`,
  exhibits: `浏览 ${exhibits.length} 件电子产品。按品牌、型号、产品类型、年代和设计奖项筛选，查看实物图与史料。`,
  chronicles: `产品编年史按 ${chronicles.categories.length} 个主题整理电子产品的年代、设计变化和资料来源。`,
  awards: '馆藏涉及的设计奖项、评选标准、获奖记录和展品收录依据。',
  about: 'Circuit Museum 的选品原则、资料核查方法、照片来源与署名。',
  timeline: '时间线已迁至产品编年史，按使用场景与年代继续阅读。',
  '404.html': '未找到该页面。请检查网址，或在馆藏中搜索品牌和型号。',
};
const sitemap = [];

function pageMetadata(route, title) {
  const exhibit = route.startsWith('exhibits/') ? bySlug.get(route.slice('exhibits/'.length)) : null;
  const description = exhibit ? `${exhibit.name} · ${exhibit.summary}` : descriptions[route];
  if (!description) throw new Error(`Missing description for ${route}`);
  const meta = `<meta name="description" content="${esc(description)}">`;
  if (route === '404.html' || route === 'timeline') return meta + '<meta name="robots" content="noindex">';
  const url = new URL(route ? `/${route}/` : '/', origin).href;
  sitemap.push(url);
  return `${meta}<link rel="canonical" href="${esc(url)}"><meta property="og:title" content="${esc(title)} · Circuit Museum"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(url)}"><meta property="og:type" content="${exhibit ? 'article' : 'website'}">`;
}

const mark = '<path d="M17 5H8L3 10V22L8 27H17 M17 20H11V12H17 M22 27V5L29 13L36 5V27" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="square" stroke-linejoin="round"/>';

function layout(route, title, body, active = '', head = '') {
  const isFolio = route === 'exhibits';
  const links = navigation.map(([key, label, href]) =>
    `<a href="${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(title)} · Circuit Museum</title>
  ${pageMetadata(route, title)}
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="${isFolio ? '#ffffff' : '#f8f7f2'}">
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="${isFolio ? '#1b1f22' : '#1e201f'}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/style.css">
  <script type="module" src="/app.js"></script>${head}
</head>
<body${isFolio ? ' class="folio-theme"' : ''}>
  <a class="skip" href="#main">跳到主要内容</a>
  <header class="site-header">
    <a class="brand" href="/" aria-label="Circuit Museum 首页">
      <svg width="37" height="31" viewBox="0 0 40 32" aria-hidden="true">${mark}</svg>
      <span>Circuit Museum<small>赛博电子博物馆</small></span>
    </a>
    <nav aria-label="主导航">${links}</nav>
  </header>
  <main id="main">${body}</main>
  <footer class="site-footer">
    <a href="/">Circuit Museum</a>
    <a href="/about/#credits">史料与影像署名 ↗</a>
  </footer>
</body>
</html>`;
}

async function page(route, title, body, active, head) {
  const file = route.endsWith('.html') ? `dist/${route}` : `dist/${route}/index.html`;
  await mkdir(resolve(file, '..'), { recursive:true });
  await writeFile(file, layout(route, title, body, active, head));
}
await rm('dist', { recursive:true, force:true });
await mkdir('dist', { recursive:true });
const images = new Set(exhibits.flatMap(e => [e.image?.path, e.teardown?.image?.path]).filter(Boolean));
await mkdir('dist/images', { recursive:true });
for (const path of images) await cp(`public${path}`, `dist${path}`);
for (const name of ['style.css','app.js','catalog.js','home.css','home.js']) await cp(`src/${name}`, `dist/${name}`);
await writeFile('dist/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -8 48 48" color="#b33920"><rect x="-4" y="-8" width="48" height="48" rx="6" fill="#f8f7f2"/>${mark}</svg>`);

const context = {
  availableAwardPrograms, bySlug, categories, categoryName, chronicles,
  decades, exhibition, legacyCategories: data.legacyCategories, sorted, videos
};
await page('', '首页', renderHome(context), 'home', `
  <link rel="stylesheet" href="/home.css">
  <script type="module" src="/home.js"></script>`);
await page('exhibits', '馆藏', renderCollection(context), 'exhibits');
await page('chronicles', '产品编年史', renderChronicles(context), 'chronicles');
for (const exhibit of exhibits) {
  await page(`exhibits/${exhibit.slug}`, exhibit.name, renderDetail(exhibit, context), 'exhibits');
}

await page('about', '关于本馆', `<header class="page-title">
    <h1>关于本馆</h1>
    <p>Circuit Museum 是一座电子产品线上博物馆，收录产品的实物照片、设计资料、使用说明和历史文献。</p>
  </header>
  <div class="about-body">
    <h2>选品与年代</h2>
    <p>馆藏共 ${exhibits.length} 件，年代从 ${sorted[0].year} 年至 ${sorted.at(-1).year} 年。产品编年史按 ${chronicles.categories.length} 个主题编排。展品档案列出型号和年代依据，年份取自发布、上市、制造或获奖记录，获奖年份单独标注。</p>
    <a href="/awards/" class="text-link">设计奖项选品依据 ↗</a>
    <h2>阅读原始史料</h2>
    <p>展品正文保留引用编号，页末列出资料标题、发布方、核查日期与原文链接。馆内策展解读与媒体评价分别标注。内容更新于 ${esc(chronicles.contentUpdatedOn || reviewedOn)}。</p>
    <h2 id="credits">照片来源与署名</h2>
    <p>每张实物照片按原作者的授权条件使用，包括开放许可、Unsplash 许可及注明限制的转载许可。图片旁列出作者、原始出处、许可以及尺寸或格式处理。取自开放许可视频的画面同时注明原发布页。视频保留文字摘要和原发布方链接。尚无获准照片的展品，可在详情页查阅原始资料。</p>
    <ul class="source-list">${sorted.filter(e => e.image).map(e =>
      `<li><a href="${path(e)}">${esc(e.name)}</a>${credit(e)}</li>`).join('')}</ul>
    <a class="button primary" href="/exhibits/">进入馆藏 →</a>
  </div>`, 'about');

await page('awards', '设计奖项选品依据', `<header class="page-title"><h1>设计奖项选品依据</h1><p>${esc(awardPrograms.selectionPolicy)}</p><a class="text-link" href="/exhibits/?view=all">返回全部馆藏 →</a></header><div class="award-programs">${awardPrograms.programs.map(p=>`<section class="story-section" id="${esc(p.id)}"><h2>${esc(p.name)}</h2><p class="eyebrow">${esc(p.organizer)}</p><p>${esc(p.focus)}</p><p>${esc(p.levels)}</p>${p.boundary?`<p>${esc(p.boundary)}</p>`:''}<p>${external(p.url,'奖项与作品库 ↗')} · ${external(p.criteriaUrl,'评审范围与规则 ↗')}</p></section>`).join('')}</div><section class="story-section"><h2>获奖产品的收录标准</h2><ol class="selection-principles"><li>我们核对实物、型号、获奖年份和级别。同一型号多次获奖合并收录。</li><li>解释结构、材料、控制布局和功能如何回应使用任务，并记录兼容、维护及使用条件。</li><li>分别标明评审意见、制造商介绍与策展解读。</li><li>产品史料的阅读许可与照片的复用许可分别核查。没有明确图像授权时，保留原始出处供读者查看。</li></ol><p>奖项资料核对于 ${esc(awardPrograms.checkedOn)}。</p></section>`, 'exhibits');

await page('timeline','产品编年史',`<section class="page-title"><h1>产品编年史</h1><p>时间线已按品类整理为产品发展图录。</p><a class="text-link" href="/chronicles/">进入产品编年史 →</a></section>`,'chronicles','<meta http-equiv="refresh" content="0;url=/chronicles/">');

await page('404.html','未找到页面',`<section class="not-found"><h1>未找到页面</h1><p>请检查网址，或在馆藏中搜索品牌和型号。</p><a class="button primary" href="/exhibits/">返回馆藏 ↗</a></section>`);
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map(url => `  <url><loc>${esc(url)}</loc></url>`).join('\n')}
</urlset>
`);
console.log(`Built ${exhibits.length} exhibit pages and 7 public pages → dist/`);
