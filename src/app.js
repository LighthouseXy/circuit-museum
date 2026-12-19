import { selectExhibits } from '/catalog.js';

const byId = id => document.getElementById(id);
const readData = id => JSON.parse(byId(id).textContent);
const query = () => new URLSearchParams(location.search);

function postVisit(visit) {
  try { sessionStorage.setItem('museum-return', JSON.stringify(visit)); }
  catch { /* 禁用存储时仍可通过网址返回。 */ }
}

function lastVisit() {
  try { return JSON.parse(sessionStorage.getItem('museum-return')); }
  catch { return null; }
}

function showImageError(img) {
  img.hidden = true;
  const stage = img.closest('.image-stage');
  stage.querySelector('.image-fallback').hidden = false;
  if (stage.closest('.detail-image')) {
    document.querySelectorAll('[data-pin], [data-markers], [data-enlarge]').forEach(el => el.hidden = true);
    document.querySelectorAll('[data-note]').forEach(el => el.hidden = false);
  }
}

function setupCollection(form) {
  const products = readData('catalog-data');
  const legacy = readData('legacy-category-data');
  const lines = readData('reading-lines-data');
  const grid = byId('catalog-grid');
  const cards = new Map([...grid.children].map(card => [card.dataset.slug, card]));
  const fields = ['q', 'category', 'decade', 'sort', 'line', 'award'];
  const field = name => form.elements.namedItem(name);
  const pages = [...document.querySelectorAll('[data-sheet]')];
  const pager = document.querySelector('.folio-nav');
  const prev = pager.querySelector('[data-prev]');
  const next = pager.querySelector('[data-next]');
  const title = byId('collection-title');
  const change = byId('change-view');
  let currentPage = 1;
  let announcement;
  pager.hidden = pages.length < 2;

  function displayMode(archive) {
    byId('folio').hidden = archive;
    byId('catalog').hidden = !archive;
    change.textContent = archive ? '实物图录 →' : '全部馆藏 →';
    change.href = archive ? '/exhibits/' : '/exhibits/?view=all';
    title.textContent = archive ? '全部馆藏' : currentPage === 1 ? '精选图录' : '实物图录';
  }

  function setSheet(number) {
    currentPage = Number.isInteger(number) && number >= 1 && number <= pages.length ? number : 1;
    pages.forEach((page, i) => page.hidden = i + 1 !== currentPage);
    byId('sheet').value = String(currentPage);
    prev.disabled = currentPage === 1;
    next.disabled = currentPage === pages.length;
  }

  function turnPage(number) {
    setSheet(number);
    displayMode(false);
    history.pushState(null, '', currentPage === 1 ? '/exhibits/' : `?page=${currentPage}`);
    title.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  prev.addEventListener('click', () => turnPage(currentPage - 1));
  next.addEventListener('click', () => turnPage(currentPage + 1));
  byId('sheet').addEventListener('change', event => turnPage(Number(event.target.value)));

  function filterProducts(writeUrl) {
    const filters = Object.fromEntries(fields.map(name => [name, field(name).value]));
    const selection = selectExhibits(products, filters);
    const line = lines.find(item => item.id === filters.line);
    byId('catalog-reading-line').hidden = !filters.line;
    byId('catalog-reading-line').textContent = line ? line.label : '未知阅读线';
    const ids = new Set(selection.map(e => e.slug));
    cards.forEach((card, slug) => card.hidden = !ids.has(slug));
    const sorted = document.createDocumentFragment();
    selection.forEach(e => sorted.append(cards.get(e.slug)));
    grid.prepend(sorted);
    byId('empty-state').hidden = selection.length > 0;
    byId('result-count').textContent = `${selection.length} 件展品`;
    clearTimeout(announcement);
    announcement = setTimeout(() => {
      byId('result-announcement').textContent = `找到 ${selection.length} 件展品`;
    }, 300);

    const params = new URLSearchParams();
    for (const key of fields) {
      if (filters[key] && !(key === 'sort' && filters[key] === 'oldest')) params.set(key, filters[key]);
    }
    byId('clear-filters').hidden = !params.size;
    if (writeUrl) {
      const fromFolio = !byId('folio').hidden;
      displayMode(true);
      if (!params.size) params.set('view', 'all');
      if (fromFolio) history.pushState(null, '', `?${params}`);
      else history.replaceState(null, '', `?${params}`);
    }
    const suffix = new URLSearchParams({ from: 'catalog', filters: location.search.slice(1) });
    for (const item of selection) cards.get(item.slug).querySelector('a').search = suffix;
  }

  function restore() {
    const params = query();
    const category = params.get('category');
    const archived = legacy.find(c => c.id === category)
      || (products.some(e => e.legacyCategory === category) && { id: category, label: '原分类馆藏' });
    if (archived && ![...field('category').options].some(option => option.value === archived.id)) {
      field('category').add(new Option(archived.label || archived.name, archived.id));
    }
    for (const name of fields) {
      const fallback = name === 'sort' ? 'oldest' : '';
      const input = field(name);
      input.value = params.get(name) || fallback;
      if (input.selectedIndex === -1) input.value = fallback;
    }
    setSheet(Number(params.get('page')));
    const archive = params.get('view') === 'all' || fields.some(name => params.has(name)) || location.hash === '#catalog';
    displayMode(archive);
    if (archive) filterProducts(false);
  }

  byId('q').addEventListener('input', () => filterProducts(true));
  form.addEventListener('input', () => filterProducts(true));
  form.addEventListener('submit', event => { event.preventDefault(); filterProducts(true); });
  document.querySelectorAll('[data-clear]').forEach(button => button.addEventListener('click', () => {
    form.reset();
    field('line').value = '';
    filterProducts(true);
    byId('q').focus();
  }));
  window.addEventListener('popstate', restore);
  restore();

  document.querySelector('main').addEventListener('click', event => {
    const card = event.target.closest('[data-slug]');
    if (!card) return;
    postVisit({ url: location.pathname + location.search, scroll: window.scrollY, slug: card.dataset.slug });
  });
  const visit = lastVisit();
  if (!location.hash && visit?.restore && visit.url === location.pathname + location.search) {
    postVisit(null);
    requestAnimationFrame(() => window.scrollTo(0, visit.scroll));
  }
}

function setupChronicles(select) {
  const sections = [...document.querySelectorAll('[data-chronicle]')];
  select.hidden = false;
  // 展开的阶段会改变页面高度，按网址定位可避免浏览器沿用旧的滚动距离。
  history.scrollRestoration = 'manual';

  function alignAnchor() {
    const target = location.hash ? byId(location.hash.slice(1)) : null;
    if (target?.closest('[data-chronicle]:not([hidden])')) target.scrollIntoView({ block: 'start' });
  }

  function showLine() {
    const target = location.hash ? byId(location.hash.slice(1)) : null;
    const owner = target?.closest('[data-chronicle]');
    const type = query().get('type') || owner?.dataset.chronicle || 'phones';
    const line = sections.find(section => section.dataset.chronicle === type);
    sections.forEach(section => section.hidden = section !== line);
    select.value = line ? type : '';
    byId('chronicle-empty').hidden = Boolean(line);
    byId('chronicle-announcement').textContent = line ? line.getAttribute('aria-label') : '暂未收录这个品类';
    document.documentElement.dataset.chronicleReady = 'true';
    if (target && line?.contains(target)) {
      for (let el = target; el && el !== line; el = el.parentElement) {
        if (el.tagName === 'DETAILS') el.open = true;
      }
      requestAnimationFrame(alignAnchor);
    } else if (!location.hash) {
      window.scrollTo(0, 0);
    }
  }
  select.addEventListener('change', () => {
    if (sections.some(section => !section.hidden && section.dataset.chronicle === select.value)) return;
    history.pushState(null, '', `?type=${select.value}`);
    showLine();
  });
  window.addEventListener('popstate', showLine);
  window.addEventListener('hashchange', showLine);
  window.addEventListener('pageshow', () => requestAnimationFrame(alignAnchor));
  showLine();
}


function setupReadingNav(nav) {
  const sections = [...nav.querySelectorAll('a')].map(link => ({
    link, section: byId(link.hash.slice(1))
  }));
  let current;
  function markSection() {
    const active = sections.findLast(({ section }) => section.getBoundingClientRect().top <= innerHeight * .3)?.link;
    if (current !== active) {
      current?.removeAttribute('aria-current');
      active?.setAttribute('aria-current', 'location');
      current = active;
    }
  }
  window.addEventListener('scroll', markSection, { passive: true });
  window.addEventListener('resize', markSection);
  markSection();
}

function setupReturn(back) {
  const params = query();
  const from = params.get('from');
  const appearances = readData('detail-chronicles-data');
  const origin = appearances.find(a => a.type === params.get('type') && a.node === params.get('node'));
  if (from === 'chronicles' && origin) {
    back.href = `/chronicles/?type=${origin.type}#${origin.node}`;
    back.textContent = `← 返回${origin.label}编年史`;
    return;
  }
  if (from === 'compare' && back.hasAttribute('data-in-pair')) {
    back.href = params.get('view') === 'whole' ? '/?compare=whole#comparison' : '/#comparison';
    back.textContent = '← 返回实物对照';
    return;
  }
  if (from === 'trail') {
    const nav = document.querySelector('[data-trail-nav]');
    if (nav && nav.dataset.trailNav === params.get('type')) {
      nav.hidden = false;
      back.href = `/?trail=${nav.dataset.trailNav}#trails`;
      back.textContent = '← 返回参观路线';
    }
    return;
  }
  if (from === 'quiz' && back.hasAttribute('data-in-quiz')) {
    const slug = document.querySelector('[data-exhibit]').dataset.exhibit;
    back.href = `/?answer=${slug}#quiz`;
    back.textContent = '← 返回藏品问答';
    return;
  }
  if (from === 'exhibition' && document.querySelector('[data-on-tour]')) {
    back.href = '/';
    back.textContent = '← 返回特展';
    return;
  }
  if (from === 'folio') {
    const page = Number(params.get('page'));
    back.href = Number.isInteger(page) && page > 1 ? `/exhibits/?page=${page}` : '/exhibits/';
    back.textContent = '← 返回图录';
  } else if (from === 'catalog') {
    const saved = params.get('filters');
    back.href = '/exhibits/?' + (saved || 'view=all');
  } else return;

  const visit = lastVisit();
  if (visit?.slug === document.querySelector('[data-exhibit]').dataset.exhibit
    && visit.url === back.pathname + back.search) {
    back.addEventListener('click', () => postVisit({ ...visit, restore: true }));
  }
}

function setupViewer(viewer) {
  const trigger = document.querySelector('[data-enlarge]');
  const zoom = viewer.querySelector('[data-zoom]');
  const stage = viewer.querySelector('.viewer-image');
  const image = stage.querySelector('img');
  const main = document.querySelector('.detail-image img');
  trigger.hidden = false;

  function magnify(enabled) {
    stage.classList.toggle('zoomed', enabled);
    zoom.setAttribute('aria-pressed', String(enabled));
    zoom.textContent = enabled ? '适应窗口' : '放大';
    if (enabled) {
      stage.scrollTo((stage.scrollWidth - stage.clientWidth) / 2, (stage.scrollHeight - stage.clientHeight) / 2);
    }
  }
  trigger.addEventListener('click', () => {
    image.src = main.currentSrc || main.src;
    magnify(false);
    viewer.showModal();
  });
  zoom.addEventListener('click', () => magnify(!stage.classList.contains('zoomed')));
  image.addEventListener('click', () => zoom.click());
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      viewer.close();
    }
  });
}

function setupMarkers(toggle) {
  const pins = [...document.querySelectorAll('[data-pin]')];
  const notes = [...document.querySelectorAll('[data-note]')];
  function inspect(active) {
    pins.forEach((pin, i) => pin.setAttribute('aria-pressed', String(i === active)));
    notes.forEach((note, i) => note.hidden = i !== active);
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const hide = toggle.getAttribute('aria-pressed') === 'true';
    pins.forEach(pin => pin.hidden = hide);
    toggle.textContent = hide ? '显示标记' : '隐藏标记';
    toggle.setAttribute('aria-pressed', String(!hide));
  });
  pins.forEach((pin, i) => {
    pin.hidden = false;
    pin.addEventListener('click', () => inspect(i));
  });
  inspect(0);
}

const filters = byId('catalog-filters');
const type = byId('chronicle-type');
const back = document.querySelector('[data-return]');
const toggle = document.querySelector('[data-markers]');
const viewer = byId('viewer');
if (filters) setupCollection(filters);
if (type) setupChronicles(type);
if (back) {
  setupReturn(back);
  setupReadingNav(document.querySelector('.detail-reading-nav'));
}
if (toggle) setupMarkers(toggle);
if (viewer && typeof viewer.showModal === 'function') setupViewer(viewer);

document.querySelectorAll('img[data-exhibit-image]').forEach(img => {
  img.addEventListener('error', () => showImageError(img));
  if (img.complete && img.naturalWidth === 0) showImageError(img);
});
