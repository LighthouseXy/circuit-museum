import { renderHomeSections } from './render-home-sections.mjs';
import { esc, jsonData, path, photo, photoCredits, year } from './render-shared.mjs';

export function renderHome({ exhibition, bySlug, chronicles }) {
  const { hero, route, records, title, lead } = exhibition;
  const item = bySlug.get(hero);
  const shortName = records[hero].name;
  const model = item.name.startsWith(shortName) ? item.name.slice(shortName.length) : item.name;
  const brand = shortName.startsWith(item.brand) ? '' : item.brand;
  const stops = route.map(slug => bySlug.get(slug));
  const href = e => path(e) + '?from=exhibition';
  const lines = new Map(chronicles.categories.map(c => [c.id, c]));
  const directory = chronicles.homeRows.map(row => `
    <section data-home-row="true">
      <h3>${esc(row.label)}</h3>
      ${row.lineIds.map(id => {
        const c = lines.get(id);
        return `<div class="directory-line">
          <a href="/chronicles/?type=${id}">${esc(c.label)}编年史 →</a>
          <a href="/exhibits/?line=${id}" aria-label="浏览${esc(c.label)}馆藏">${c.nodes.filter(n => n.kind === 'exhibit').length} 件馆藏</a>
        </div>`;
      }).join('')}
    </section>`).join('');

  return `<section class="home-introduction" aria-labelledby="exhibition-title">
    <div class="cover">
      <div class="cover-heading" id="exhibition-title">
        <div class="eyeline">主题特展 <span class="digits">${stops[0].year} — ${stops.at(-1).year}</span></div>
        <h1>${title.map(esc).join('<br>')}</h1>
      </div>
      <div class="cover-lead">
        <p>${esc(lead).replace(esc(shortName), () => `<span class="nowrap">${esc(shortName)}</span>`)}</p>
        <a class="button primary" href="${href(item)}">查看 ${esc(shortName)} 详情 <span aria-hidden="true">→</span></a>
      </div>
      <a class="main-photo" href="${href(item)}" aria-label="查看 ${esc(item.name)} 详情">
        <span class="plinth image-stage">${photo(item, { eager: true, priority: true })}</span>
        <span><span class="digits">${item.year}</span> &nbsp; ${esc(brand)} ${esc(shortName)} <span class="muted">${esc(model)}</span></span>
      </a>
    </div>
    <nav class="exhibition-path" aria-label="特展中的四台游戏机">
      ${stops.map(e => `<a class="stop" href="${href(e)}">
        <span class="thumb image-stage">${photo(e, { eager: true, decorative: true })}</span>
        <span><span class="digits">${e.year}</span><b>${esc(records[e.slug].name)}</b></span>
      </a>`).join('')}
    </nav>
  </section>
  ${renderHomeSections(exhibition, bySlug, lines)}
  <div class="home-entry-links">
    <a data-home-collection href="/exhibits/">浏览实物图录 →</a>
    <a href="/chronicles/">阅读产品编年史 →</a>
  </div>
  <details class="museum-index disclosure">
    <summary>全馆导览</summary>
    <p>本馆收录 ${bySlug.size} 件电子产品，按 ${lines.size} 个主题编排产品编年史。</p>
    <div class="directory">${directory}</div>
  </details>`;
}

function renderFolio({ exhibition, bySlug, sorted }) {
  const { records, selection } = exhibition;
  const photos = selection.map(slug => bySlug.get(slug)).concat(
    sorted.filter(e => e.image && !selection.includes(e.slug))
  );
  const pages = [];
  const size = selection.length;
  if (!size) throw new Error('请在 src/exhibition.json 中指定图录首选展品');
  for (let i = 0; i < photos.length; i += size) pages.push(photos.slice(i, i + size));

  const sheets = pages.map((items, i) => `<section class="folio-page" data-sheet="${i + 1}" aria-label="图录第 ${i + 1} 页">
    <div class="gallery">${items.map(e => `
      <a class="plate" data-slug="${e.slug}" href="${path(e)}?from=folio&amp;page=${i + 1}">
        <figure class="image-stage">${photo(e, { eager: i === 0 })}</figure>
        <b>${esc(records[e.slug]?.name || e.name)}</b>
        <span class="digits">${year(e)}</span>
      </a>`).join('')}
    </div>
    ${photoCredits(items)}
  </section>`).join('');
  return `<div id="folio">
    ${sheets}
    <nav class="folio-nav" aria-label="图录翻页" hidden>
      <button type="button" data-prev>← 上一页</button>
      <select aria-label="选择图录页" id="sheet">
        ${pages.map((items, i) => `<option value="${i + 1}">${i + 1} / ${pages.length} · ${i === 0 ? '精选' : [...new Set([items[0].year, items.at(-1).year])].join(' – ')}</option>`).join('')}
      </select>
      <button type="button" data-next>下一页 →</button>
    </nav>
  </div>`;
}

export function catalogRow(e, category, withPhoto = false) {
  return `<article class="exhibit-card" data-slug="${e.slug}">
    <a href="${path(e)}" class="exhibit-link">
      <span class="digits">${year(e)}</span>
      ${withPhoto && e.image ? `<span class="image-stage row-photo">${photo(e, { decorative: true })}</span>` : ''}
      <h3>${esc(e.name)}</h3>
      <small>${esc(category)}</small>
      <span class="row-arrow" aria-hidden="true">→</span>
    </a>
  </article>`;
}

export function renderCollection(context) {
  const { categories, chronicles, legacyCategories, availableAwardPrograms, decades, sorted, categoryName } = context;
  const options = items => items.map(([value, label]) =>
    `<option value="${esc(value)}">${esc(label)}</option>`).join('');
  const searchData = sorted.map(({ slug, name, brand, aliases, tags, summary, category, legacyCategory, readingLine, year, awards }) =>
    ({ slug, name, brand, aliases, tags, summary, category, legacyCategory, readingLine, year,
      awards: awards.map(({ programId }) => ({ programId })) }));

  return `<header class="titlebar collection-heading">
    <h1 id="collection-title" tabindex="-1">精选图录</h1>
    <label class="query">
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8">
        <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
      </svg>
      <span class="sr-only">搜索展品</span>
      <input type="search" id="q" form="catalog-filters" name="q" autocomplete="off" placeholder="搜索全部馆藏">
    </label>
    <a class="text-link" id="change-view" href="/exhibits/?view=all#catalog">全部馆藏 <span aria-hidden="true">→</span></a>
  </header>
  ${renderFolio(context)}
  <section id="catalog" aria-label="全部馆藏">
    <form id="catalog-filters" class="filters" action="/exhibits/" role="search">
      <input type="hidden" name="line">
      <select aria-label="产品类型" name="category" id="category">
        <option value="">全部类型</option>${options(categories.map(c => [c.id, c.name]))}
      </select>
      <select aria-label="年代" name="decade" id="decade">
        <option value="">全部年代</option>${options(decades.map(d => [d, d + ' 年代']))}
      </select>
      <select aria-label="设计奖项" name="award" id="award">
        <option value="">全部奖项</option>${options(availableAwardPrograms.map(p => [p.id, p.name]))}
      </select>
      <select aria-label="排列方式" name="sort" id="sort">
        <option value="oldest">年代由早到晚</option><option value="newest">年代由晚到早</option>
      </select>
    </form>
    <div class="result-bar">
      <span id="catalog-reading-line" hidden></span><span id="result-count">${sorted.length} 件展品</span>
      <button id="clear-filters" type="button" data-clear hidden>清除全部条件 ×</button>
      <a href="/awards/">设计奖项选品依据 ↗</a>
    </div>
    <span id="result-announcement" class="sr-only" role="status"></span>
    <div id="catalog-grid" class="catalog-rows">${sorted.map(e => catalogRow(e, categoryName(e.category))).join('')}</div>
    <div id="empty-state" class="empty-state" hidden>
      <h2>没有找到符合条件的展品</h2>
      <button type="button" class="button primary" data-clear>清除全部条件</button>
    </div>
    <a class="to-top text-link" href="#collection-title">回到筛选 ↑</a>
  </section>
  ${jsonData('catalog-data', searchData)}
  ${jsonData('legacy-category-data', legacyCategories)}
  ${jsonData('reading-lines-data', chronicles.categories.map(({ id, label }) => ({ id, label })))}`;
}
