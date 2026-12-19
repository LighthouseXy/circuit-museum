import { credit, esc, external, image, jsonData, path, photo, photoCredits } from './render-shared.mjs';
import { renderTrailNav } from './render-home-sections.mjs';
import { catalogRow } from './render-exhibition.mjs';
import { readingParagraphs, separateResearchNotes } from '../src/story.js';

function sourceLinks(e, section) {
  const ids = e.paragraphSources?.[section];
  return e.sources.map((s, i) => !ids || ids.includes(s.id)
    ? `<a class="source-tag" href="#source-${i + 1}">[${i + 1}] ${esc(s.publisher)}</a>`
    : '').filter(Boolean).join(' ');
}

function videoCard(v) {
  return `<article class="video-card">
    <small>${esc(v.publisher)}</small>
    <h3>${esc(v.title)}</h3>
    <p>${esc(v.summary)}</p>
    ${external(v.url, '前往原发布页观看 ↗', 'text-link')}
  </article>`;
}

function teardownSection(e) {
  const t = e.teardown;
  if (!t) return '';
  const figure = t.image ? `<figure class="internal-photo">
    ${image({ name: e.name, image: t.image })}<figcaption>${credit(t)}</figcaption>
  </figure>` : '';
  return `<section class="story-section" id="teardown">
    <h2>${esc(t.title)}</h2>
    <p>${esc(t.summary)}</p>${figure}
    <ul>${t.points.map(point => `<li>${esc(point)}</li>`).join('')}</ul>
    ${t.image ? '' : '<p class="credit">根据原拆解资料整理</p>'}
    ${t.sources.map(s => external(s.url, esc(s.title) + ' ↗', 'text-link')).join(' ')}
  </section>`;
}

function narrativeSection(e, key, title, takeaway) {
  const { body, notes } = separateResearchNotes(e[key]);
  const paragraphs = readingParagraphs(body);
  const points = {
    design: e.designDetails || e.features,
    usage: e.functionDetails
  }[key];
  const details = points?.length ? `<div class="product-detail-points">
    <h3>${key === 'design' ? '先看这些设计细节' : '主要功能与操作'}</h3>
    <ol>${points.map(point => `<li>${esc(point)}</li>`).join('')}</ol>
  </div>` : '';
  const research = notes.length ? `<details class="source-scope">
    <summary>资料核查与阅读注记</summary>${notes.map(note => `<p>${esc(note)}</p>`).join('')}
  </details>` : '';
  const photoLink = key === 'design' && e.image
    ? '<p class="photo-reading-link"><a href="#product-photo">对照实物照片查看外形与布局 ↑</a></p>' : '';
  return `<section class="story-section" id="${key}">
    ${key === 'significance' ? `<span class="eyebrow">${esc(e.year >= 2026 ? '当代观察' : e.significanceLabel || '策展解读')}</span>` : ''}
    <h2>${esc(title)}</h2>${details}
    ${key === 'significance' && takeaway ? `<aside class="significance-preview">${esc(takeaway)}</aside>` : ''}
    ${paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}
    <div class="paragraph-sources">${sourceLinks(e, key)}</div>
    ${research}${photoLink}
  </section>`;
}

function awardSection(e) {
  if (!e.awards.length) return '';
  const records = e.awards.map(a => `<li>
    <strong>${esc(a.name)}</strong> · ${esc(a.year)} · ${esc(a.level)}
    ${a.model ? `<p>获奖型号 ${esc(a.model)}</p>` : ''}
    ${a.url ? external(a.url, '查看官方获奖记录 ↗') : sourceLinks(e, 'awards')}
    ${a.limits ? `<p class="muted">${esc(a.limits)}</p>` : ''}
  </li>`).join('');
  return `<section class="story-section" id="awards">
    <h2>获得的设计奖项</h2>
    <ul class="award-records">${records}</ul>
    <p class="muted">奖项记录说明评审认可的设计方向。产品交付、实测表现和长期使用体验需分别查证。</p>
    <a class="text-link" href="/awards/">设计奖项选品依据 →</a>
  </section>`;
}

function detailNarrative(e, takeaway) {
  const contemporary = e.year >= 2026 || e.significanceLabel === '当代观察';
  const sections = [
    ['significance', contemporary ? '当代观察' : '代表性', contemporary ? '这件产品值得观察什么' : '为什么入藏'],
    ['context', '时代背景', '当时遇到了什么问题'],
    ['design', '设计与技术', '关键设计如何工作'],
    ['usage', '使用方式', '怎样使用'],
    ['limitations', '取舍与边界', '使用时有哪些限制']
  ].filter(([key]) => e[key]);
  const links = sections.map(([key, label]) => `<a href="#${key}">${label}</a>`);
  if (e.awards.length) links.push('<a href="#awards">获奖记录</a>');
  if (e.mediaOpinions?.length) links.push('<a href="#media-opinions">媒体评价</a>');
  if (e.teardown) links.push('<a href="#teardown">内部结构</a>');
  return `<nav class="detail-reading-nav" aria-label="展品阅读目录">
    ${links.join('')}<a href="#sources">史料来源</a>
  </nav>${sections.map(([key, , title]) => narrativeSection(e, key, title, takeaway)).join('')}`;
}

function mediaOpinions(e) {
  if (!e.mediaOpinions?.length) return '';
  const fields = [
    ['author', '作者'], ['articleDate', '文章日期'], ['exactModelVersion', '具体型号'],
    ['modelVersion', '版本范围'], ['praise', '认可之处'], ['shortcomings', '局限与批评'],
    ['evaluationConditions', '测试条件'], ['commercialDisclosure', '商业关系'], ['verificationDepth', '核读深度']
  ];
  const opinions = e.mediaOpinions.map(o => {
    const url = o.originalURL || o.url || e.sources.find(s => s.id === o.sourceId).url;
    const rows = fields.filter(([key]) => o[key]).map(([key, label]) => {
      const value = Array.isArray(o[key]) ? o[key].join('、') : o[key];
      return `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`;
    });
    return `<article class="media-opinion">
      <h3>${esc(o.media)}</h3><dl>${rows.join('')}</dl>${external(url, '阅读原文 ↗')}
    </article>`;
  });
  return `<section class="story-section" id="media-opinions">
    <h2>媒体怎样评价这款产品</h2>${opinions.join('')}
  </section>`;
}

function sourceScope(s) {
  const fields = [
    ['supports', '支持范围'], ['verification', '核查方式与限制'],
    ['sourceType', '资料类型'], ['independence', '独立性'], ['commercialDisclosure', '商业关系']
  ];
  const notes = fields.filter(([key]) => s[key]);
  return notes.length ? `<details class="source-scope">
    <summary>资料范围与核查记录</summary>
    ${notes.map(([key, label]) => `<p><strong>${label}</strong> ${esc(s[key])}</p>`).join('')}
  </details>` : '';
}

function annotatedPhoto(e, points) {
  const pins = points.map(({ x, y, title }, index) => `
    <button class="pin" type="button" style="left:${x}%;top:${y}%" data-pin="${index}"
      aria-label="${index + 1} · ${esc(title)}" aria-pressed="${index === 0}" aria-controls="point-${index}" hidden>
      <span>${index + 1}</span>
    </button>`).join('');
  return `<figure class="detail-image" id="product-photo">
    <div class="image-area image-stage">
      <div class="shot">${photo(e, { eager: true, priority: true })}${pins}</div>
    </div>
    <figcaption>
      <details class="disclosure photo-credits"><summary>照片署名</summary>${credit(e)}</details>
      <button class="magnify" type="button" data-enlarge aria-haspopup="dialog" hidden>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M10 6v8m-4-4h8"/>
        </svg>放大照片
      </button>
    </figcaption>
  </figure>
  <dialog id="viewer" aria-label="${esc(e.name)} 实物照片">
    <div class="viewer-bar"><strong>${esc(e.name)}</strong>
      <button type="button" data-zoom aria-pressed="false">放大</button>
      <form method="dialog"><button autofocus>关闭 ×</button></form>
    </div>
    <div class="viewer-image" tabindex="0"><img alt="${esc(e.image.alt || e.name)}"></div>
  </dialog>`;
}

function pointNotes(points) {
  if (!points.length) return '';
  return `<div class="inspection" aria-label="实物细节" aria-live="polite" aria-atomic="true">
    ${points.map(({ title, text }, index) => `<section id="point-${index}" data-note="${index}">
      <h2><span class="digits">${String(index + 1).padStart(2, '0')}</span>${esc(title)}</h2>
      <p>${esc(text)}</p>
    </section>`).join('')}
  </div>`;
}

function exhibitionNav(e, exhibition, bySlug) {
  const { route, records } = exhibition;
  const index = route.indexOf(e.slug);
  if (index < 0) return '';
  const stop = (slug, side) => {
    const product = bySlug.get(slug);
    const label = esc(records[slug].name);
    return `<a href="${path(product)}?from=exhibition" rel="${side}">
      <small>${product.year}</small>${side === 'prev' ? '← ' + label : label + ' →'}
    </a>`;
  };
  return `<nav class="exhibition-nav" aria-label="特展中的其他游戏机">
    ${index ? stop(route[index - 1], 'prev') : '<a href="/">← 特展首页</a>'}
    <span class="digits">${index + 1} / ${route.length}</span>
    ${index + 1 < route.length ? stop(route[index + 1], 'next') : '<a href="/exhibits/?line=gaming">更多游戏机 →</a>'}
  </nav>`;
}

function factList(e, category) {
  const facts = e.facts.filter(f => !['品牌', '类型', '产品类型'].includes(f.label));
  return `<dl class="fact-list">
    <div><dt>品牌</dt><dd>${esc(e.brand)}</dd></div>
    <div><dt>类型</dt><dd>${esc(category)}</dd></div>
    ${facts.map(f => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}
  </dl>`;
}

function detailSources(e) {
  return `<section class="story-section" id="sources"><h2>史料来源</h2>
    <p class="muted">资料支持产品事实。代表性与当代观察由本馆撰写。</p>
    <ol class="source-list">${e.sources.map((s, i) => `<li id="source-${i + 1}">
      <span class="digits">[${i + 1}]</span> ${external(s.url, esc(s.title) + ' ↗')}
      <small>${esc(s.publisher)} · 核对于 ${esc(s.checkedOn || e.reviewedOn)}${s.note ? ' · ' + esc(s.note) : ''}</small>
      ${sourceScope(s)}
    </li>`).join('')}</ol>
  </section>`;
}

export function renderDetail(e, { bySlug, categoryName, chronicles, exhibition, videos }) {
  const appearances = chronicles.categories.flatMap(c => c.nodes.filter(n => n.exhibitSlug === e.slug)
    .map(n => ({ type: c.id, label: c.label, node: n.id })));
  const links = appearances.map(a =>
    `<a href="/chronicles/?type=${a.type}#${a.node}">${esc(a.label)}编年史 →</a>`).join('');
  const related = e.relatedSlugs.map(slug => bySlug.get(slug));
  const relatedPhotos = related.filter(item => item.image);
  const clips = videos.filter(v => v.exhibitSlug === e.slug);
  const record = exhibition.records[e.slug];
  const points = record?.points || [];
  const category = categoryName(e.category);
  const summary = (record || e.readerTakeaway) && e.summary !== e.readerTakeaway ? `<p class="fact-summary">${esc(e.summary)}</p>` : '';
  const facts = summary + factList(e, category);
  const takeaway = record ? '' : e.readerTakeaway || e.summary;
  const title = esc(e.name).replace(/（[^（）]{1,22}）$/u, match => `<span class="edition">${match}</span>`);
  const intro = record?.lead;
  const inShow = exhibition.route.includes(e.slug);
  const inPair = exhibition.comparison.items.some(item => item.slug === e.slug);
  const inQuiz = exhibition.riddles.some(item => item.slug === e.slug);

  return `<div class="detail-actions">
    <a class="back-link" data-return${inPair ? ' data-in-pair' : ''}${inQuiz ? ' data-in-quiz' : ''} href="/exhibits/">← 返回馆藏</a>
    ${points.length ? '<button type="button" data-markers aria-pressed="true" hidden>隐藏标记</button>' : ''}
  </div>
  <article class="object${e.image ? '' : ' paper-record'}" data-exhibit="${e.slug}"${inShow ? ' data-on-tour' : ''}>
    ${e.image ? annotatedPhoto(e, points) : `
      <aside class="detail-image" id="product-photo">
        <div class="archive-stage">
          <h2>展品档案</h2>${facts}
          <a class="text-link" href="#sources">查看原始资料 ↓</a>
        </div>
      </aside>`}
    <div class="object-label">
      <p class="meta"><span class="digits">${e.year}</span> &nbsp; ${esc(e.brand)}
        ${e.dateKind === 'award' ? '<span class="date-basis">获奖记录年份 · 非上市日期</span>' : ''}</p>
      <h1>${title}</h1>
      ${intro ? `<p class="lead">${esc(intro)}</p>` : ''}
      ${pointNotes(points)}
      <div class="object-out${record && e.readerTakeaway ? '' : ' significance-preview'}">
        ${takeaway ? `<p>${esc(takeaway)}</p>` : ''}
        <div class="object-links">
          <a href="#significance">${e.year >= 2026 ? '阅读当代观察' : '为什么入藏'} ↓</a>
          <span class="chronicle-detail-links">${links}</span>
        </div>
      </div>
    </div>
  </article>
  ${jsonData('detail-chronicles-data', appearances)}
  ${exhibitionNav(e, exhibition, bySlug)}${renderTrailNav(e, exhibition, bySlug)}
  ${e.image ? `<details class="disclosure product-facts"><summary>展品档案</summary>
      ${facts}<div class="paragraph-sources">${sourceLinks(e)}</div>
    </details>` : ''}
  <div class="detail-body">
    ${detailNarrative(e, record ? e.readerTakeaway : null)}
    ${awardSection(e)}
    ${mediaOpinions(e)}
    ${teardownSection(e)}
    ${clips.length ? `<section class="story-section"><h2>相关影像</h2>${clips.map(videoCard).join('')}</section>` : ''}
    ${detailSources(e)}
  </div>
  ${related.length ? `<section class="related">
    <div class="titlebar"><h2>相关展品</h2><a href="/exhibits/?view=all">全部馆藏 →</a></div>
    <div class="catalog-rows">${related.map(item => catalogRow(item, categoryName(item.category), true)).join('')}</div>
    ${relatedPhotos.length ? photoCredits(relatedPhotos) : ''}
  </section>` : ''}`;
}
