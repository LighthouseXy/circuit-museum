import { esc, path, photo, photoCredits, year } from './render-shared.mjs';
import { samsungOriginalLicense } from './photo-rights.mjs';

const sketches = {
  imaging: `
    <path d="M8 19h23l5-10h18l5 10h20v32H8zM8 25h19m34 0h18M12 46h14m36 0h13M41 13h8"/>
    <path d="M14 18v-5h10v5m43 0v-4h7v4M12 28v14m3-14v14m3-14v14m3-14v14m3-14v14M34 15h22"/>
    <circle cx="44" cy="35" r="19" class="sketch-enamel"/><circle cx="44" cy="35" r="15"/>
    <circle cx="44" cy="35" r="10"/><circle class="sketch-toner" cx="44" cy="35" r="6.8"/>
    <path d="M40 34q2-4 5-3" class="sketch-shine"/>
    <circle cx="69" cy="31" r="2.6" class="sketch-dye"/><path d="M3 23h5m71 0h5"/>`,
  watches: `
    <path d="M31 1h26l2 14H29zM31 59h26l2-14H29zM31 5h26M30 9h28M31 55h26M30 51h28"/>
    <path d="M28 12h32l5 6v24l-5 6H28l-5-6V18z" class="sketch-toner"/>
    <rect x="26.5" y="15.5" width="35" height="29" rx="4" class="sketch-inset"/>
    <path d="M22 20h-2v5h2m0 9h-2v5h2m44-5h2v5h-2"/>
    <rect x="29" y="21" width="30" height="17" rx="2" class="sketch-enamel"/>
    <path d="M32 26h3v7h-3v-7m5 0h4v3h-4v4h4v-3M47 26h3v7h-3v-7m5 0h4v3h-4v4h4v-3M44 28v.3m0 2.5v.3" stroke-width="1.1"/>
    <path d="M38 18h12" class="sketch-shine"/><path d="M36 41h16" class="sketch-highlight" stroke-width="1.8"/>`,
  computers: `
    <path class="sketch-toner" d="M16 6h56v34H16z"/><rect x="19" y="9" width="50" height="27" class="sketch-enamel"/>
    <path d="M25 14h24v13H25zM25 17h24m-21 3h10m-10 3h8M52 24l6 4-3 .5 1.5 3.5-1.5.6-1.5-3.2-2 1.3z" stroke-width="1.1"/>
    <path d="M16 40h56l8 12v3H8v-3zM8 52h72M36 52v-2h16v2m-34-8h52m-54 3h56M22 42l-3 6m8-6-3 6m8-6-2 6m7-6-1 6m6-6v6m5-6v6m5-6 1 6m4-6 2 6m3-6 3 6m2-6 3 6" stroke-width="1.35"/>
    <circle cx="44" cy="45" r="2.1" class="sketch-dye"/>`
};

function detailStyle(e, { focus, compactFocus = focus, zoom }) {
  if (!e?.image || e.image.license === samsungOriginalLicense) {
    throw new Error(`首页局部展示需要可裁切的实物照片：${e?.slug}`);
  }
  const [x, y] = focus;
  const [cx, cy] = compactFocus;
  if (![x, y, cx, cy].every(n => Number.isFinite(n) && n >= 0 && n <= 100)
    || (zoom !== undefined && (!Number.isFinite(zoom) || zoom < 1))) {
    throw new Error(`请检查 ${e.slug} 的照片定位`);
  }
  return zoom
    ? `--crop-width:${zoom * 100}%;--crop-x:-${x}%;--crop-y:-${y}%`
    : `--focus:${x}% ${y}%;--compact-focus:${cx}% ${cy}%`;
}

function renderComparison({ comparison, records }, bySlug) {
  const items = comparison.items.map(item => {
    const e = bySlug.get(item.slug);
    return `<a class="compare-item" href="${path(e)}?from=compare">
      <figure>
        <div class="image-stage compare-photo" style="${detailStyle(e, item)}" data-closeup="${esc(item.detail)}">
          ${photo(e)}
        </div>
        <figcaption>
          <span class="compare-label">
            <time class="digits">${year(e)}</time>
            <strong>${esc(records[e.slug]?.name || e.name)} <span aria-hidden="true">→</span></strong>
          </span>
          <span class="compare-text">${esc(item.text)}</span>
        </figcaption>
      </figure>
    </a>`;
  });
  return `<section id="comparison" class="home-section" aria-labelledby="comparison-title">
    <div class="eyeline">实物对照</div>
    <div class="compare-heading">
      <h2 id="comparison-title">${esc(comparison.title)}</h2>
      <button class="text-link" type="button" aria-controls="compare-pair" data-compare-toggle hidden>
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M7 3H3v4m0 6v4h4m6 0h4v-4m0-6V3h-4"/>
        </svg>
        <span>看整机</span>
      </button>
    </div>
    <div class="compare-pair" id="compare-pair">${items.join('')}</div>
  </section>`;
}

function trailItems(trail, bySlug) {
  return trail.stops.map(({ slug, label, text }) => {
    const e = bySlug.get(slug);
    const name = label || (e.name.startsWith(e.brand) ? e.name : `${e.brand} ${e.name}`);
    return { slug, name, text, year: year(e), href: `${path(e)}?from=trail&amp;type=${esc(trail.line)}` };
  });
}

function renderTrail(trail, bySlug, line) {
  const items = trailItems(trail, bySlug);
  if (!line || !sketches[trail.line]) throw new Error(`请核对首页参观路线 ${trail.line} 的编年史和插图`);
  return `<details class="trail" name="home-trails" data-trail="${esc(line.id)}">
    <summary>
      <svg class="trail-sketch" aria-hidden="true" viewBox="0 0 88 60">${sketches[line.id]}</svg>
      <span class="trail-title">
        <span class="digits">${items[0].year} — ${items.at(-1).year}</span>
        <strong>${esc(trail.title)}</strong>
      </span>
      <span class="trail-sign" aria-hidden="true"></span>
    </summary>
    <div class="trail-panel">
      <ol>
        ${items.map(item => `<li>
          <a href="${item.href}">
            <time class="digits">${item.year}</time>
            <strong>${esc(item.name)} <span aria-hidden="true">→</span></strong>
            <span class="trail-note">${esc(item.text)}</span>
          </a>
        </li>`).join('')}
      </ol>
      <a class="text-link" href="/chronicles/?type=${esc(line.id)}">阅读${esc(line.label)}编年史 →</a>
    </div>
  </details>`;
}

export function renderTrailNav(e, { trails }, bySlug) {
  const trail = trails.find(t => t.stops.some(stop => stop.slug === e.slug));
  if (!trail) return '';
  const items = trailItems(trail, bySlug);
  const index = items.findIndex(item => item.slug === e.slug);
  const link = (item, side) => `<a href="${item.href}" rel="${side}">
    <small>${item.year}</small>${side === 'prev' ? '← ' + esc(item.name) : esc(item.name) + ' →'}
  </a>`;
  return `<nav class="exhibition-nav" aria-label="${esc(trail.title)}" data-trail-nav="${esc(trail.line)}" hidden>
    ${index ? link(items[index - 1], 'prev') : `<a href="/?trail=${trail.line}#trails">← 参观路线</a>`}
    <span class="digits">${index + 1} / ${items.length}</span>
    ${index + 1 < items.length ? link(items[index + 1], 'next') : `<a href="/chronicles/?type=${trail.line}">阅读编年史 →</a>`}
  </nav>`;
}

function renderQuiz({ riddles, records }, bySlug) {
  const questions = riddles.map((item, i) => {
    const e = bySlug.get(item.slug);
    const name = records[e.slug]?.name || e.name;
    return `<div class="riddle" data-riddle="${e.slug}"${i ? ' hidden' : ''}>
      <div class="image-stage riddle-photo" style="${detailStyle(e, item)}">
        ${photo(e, { decorative: true })}
      </div>
      <div class="riddle-question">
        <h3>${esc(item.question)}</h3>
        <p class="sr-only riddle-clue">${esc(item.clue)}</p>
        <noscript><a class="text-link" href="${path(e)}">查看展品 →</a></noscript>
      </div>
      <div class="riddle-answer" hidden>
        <h3><a href="${path(e)}?from=quiz">${esc(name)} <time class="digits">${year(e)}</time> <span aria-hidden="true">→</span></a></h3>
        <p>${esc(item.answer)}</p>
      </div>
    </div>`;
  });
  return `<section id="quiz" class="home-section" aria-labelledby="quiz-title">
    <h2 id="quiz-title">藏品问答</h2>
    <div id="questions" aria-live="polite" aria-atomic="true">${questions.join('')}</div>
    <button type="button" data-quiz-action class="text-link" aria-controls="questions" hidden>
      <span>查看答案</span> <span aria-hidden="true">→</span>
    </button>
  </section>`;
}

export function renderHomeSections(exhibition, bySlug, lines) {
  const { route, comparison, trails, riddles } = exhibition;
  const ids = new Set([...route, ...comparison.items.map(i => i.slug), ...riddles.map(i => i.slug)]);
  const credits = [...ids].map(slug => bySlug.get(slug));
  return `${renderComparison(exhibition, bySlug)}
  <section class="home-section" id="trails" aria-labelledby="trails-title">
    <h2 id="trails-title">参观路线</h2>
    <div class="trail-grid">
      ${trails.map(trail => renderTrail(trail, bySlug, lines.get(trail.line))).join('')}
    </div>
  </section>
  ${renderQuiz(exhibition, bySlug)}
  ${photoCredits(credits, '实物对照和藏品问答使用了照片的局部裁切图，沿用原图许可。')}`;
}
