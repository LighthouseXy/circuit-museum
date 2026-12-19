import { samsungOriginalLicense } from './photo-rights.mjs';

export const esc = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

export const path = e => `/exhibits/${e.slug}/`;
export const year = e => `${e.year}${e.dateKind === 'award' ? ' 获奖' : ''}`;
export const external = (url, text, cls = '') =>
  `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="${cls}">${text}<span class="sr-only">（新窗口打开）</span></a>`;
export const jsonData = (id, data) =>
  `<script id="${id}" type="application/json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

export function credit(e) {
  const m = e.image;
  if (!m) return `<p class="credit"><a href="${path(e)}#sources">查看原始资料 →</a></p>`;
  const creator = m.creatorUrl ? external(m.creatorUrl, esc(m.creator)) : esc(m.creator);
  const origin = external(m.sourcePage, m.workTitle ? `《${esc(m.workTitle)}》 ↗` : '图片来源 ↗');
  const items = [creator, external(m.licenseUrl, esc(m.license)), origin];
  if (m.originalPublicationUrl) items.push(external(m.originalPublicationUrl, '原发布页 ↗'));
  if (m.changes) items.push(esc(m.changes));
  const caption = m.caption || m.alt;
  return `<p class="credit">${items.join(' · ')}${caption ? `<br>${esc(caption)}` : ''}</p>`;
}

export function photoCredits(exhibits, note = '') {
  return `<details class="disclosure photo-credits">
    <summary>照片署名</summary>${note ? `<p class="credit">${esc(note)}</p>` : ''}
    ${exhibits.map(e => `<div><strong>${esc(e.name)}</strong>${credit(e)}</div>`).join('')}
  </details>`;
}

export function photo(e, { eager = false, decorative = false, priority = false } = {}) {
  const alt = decorative ? '' : e.image.alt || e.name + ' 实物照片';
  const blend = e.image.license === samsungOriginalLicense ? '' : ' data-blend';
  return `<img data-exhibit-image${blend} src="${esc(e.image.path)}" alt="${esc(alt)}"
    loading="${eager ? 'eager' : 'lazy'}" decoding="async"${priority ? ' fetchpriority="high"' : ''}>
    <span class="image-fallback" hidden>照片暂时无法显示</span>`;
}

export function image(e, eager = false) {
  return `<div class="image-stage">${photo(e, { eager })}</div>`;
}
