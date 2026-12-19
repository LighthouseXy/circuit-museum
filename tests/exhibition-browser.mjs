import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.argv[2] || process.env.MUSEUM_PLAYWRIGHT_PATH || 'playwright');
const base = process.env.MUSEUM_URL || 'http://127.0.0.1:4173';
const output = 'output/phase-one';
const { route, selection, records } = JSON.parse(await readFile('src/exhibition.json', 'utf8'));
const { exhibits, chronicles } = JSON.parse(await readFile('src/collection.json', 'utf8'));
const browser = await chromium.launch({ headless: true, executablePath: process.argv[3] || process.env.MUSEUM_BROWSER_PATH });
const errors = [];
await mkdir(output, { recursive: true });

async function visit(page, path, screenshot) {
  await page.goto(base + path);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const visible = [...document.images].filter(img => img.offsetWidth && !img.closest('details:not([open])'));
    await Promise.all(visible.map(img => { img.loading = 'eager'; return img.decode(); }));
  });
  const { width } = page.viewportSize();
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${path} at ${width}px`);
  if (screenshot) {
    await page.mouse.move(0, 0);
    await page.screenshot({ path: `${output}/${screenshot}-${width}.png` });
  }
}

async function checkObjects(page) {
  const { width } = page.viewportSize();
  await visit(page, '/', 'home');
  assert.deepEqual(await page.locator('.stop').evaluateAll(links => links.map(a => a.pathname.split('/')[2])), route);
  assert(await page.locator('.main-photo .digits').evaluate(el => el.getBoundingClientRect().bottom < innerHeight));
  await page.locator('.cover .button').click();
  assert.equal(await page.locator('[data-return]').getAttribute('href'), '/');
  await page.locator('.exhibition-nav [rel=next]').click();
  assert.equal(new URL(page.url()).pathname, `/exhibits/${route[2]}/`);
  await page.locator('[data-return]').click();
  await page.waitForLoadState('domcontentloaded');
  assert.equal(page.url(), base + '/');

  for (const slug of selection) {
    const from = route.includes(slug) ? 'exhibition' : 'folio&page=1';
    await visit(page, `/exhibits/${slug}/?from=${from}`, slug === 'game-boy' ? 'detail' : slug);
    const item = records[slug];
    const pins = page.locator('[data-pin]');
    assert.equal(await pins.count(), item.points.length);
    for (const [i, point] of item.points.entries()) {
      const pin = pins.nth(i);
      const image = await page.locator('.shot img').boundingBox();
      const box = await pin.boundingBox();
      assert(Math.abs(box.x + box.width / 2 - image.x - image.width * point.x / 100) < 1.5, slug);
      assert(Math.abs(box.y + box.height / 2 - image.y - image.height * point.y / 100) < 1.5, slug);
      await pin.click();
      assert.equal(await pin.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('[data-note]:visible p').innerText(), point.text);
    }
    await page.locator('[data-markers]').click();
    assert.equal(await page.locator('[data-pin]:visible').count(), 0);
    await page.locator('[data-markers]').click();
    await page.locator('[data-enlarge]').click();
    const viewer = page.getByRole('dialog');
    assert(await viewer.isVisible());
    await viewer.locator('img').evaluate(img => img.decode());
    await viewer.locator('[data-zoom]').click();
    assert(await viewer.locator('.viewer-image').evaluate(el => el.scrollWidth > el.clientWidth));
    await page.keyboard.press('Escape');
    assert(!await viewer.isVisible());
    assert(await page.locator('[data-enlarge]').evaluate(el => el === document.activeElement));
    await page.locator('.detail-image summary').click();
    assert(await page.locator('.detail-image .credit').isVisible());
  }
  console.log('PASS', width, 'themed route, all photo notes, image geometry, keyboard dismissal and credits');
}

async function checkFolio(page) {
  const { width } = page.viewportSize();
  await visit(page, '/exhibits/', 'catalog');
  const plates = page.locator('.plate:visible');
  assert.equal(await plates.count(), selection.length);
  assert.equal(await plates.first().evaluate(el => getComputedStyle(el.parentNode).gridTemplateColumns.split(' ').length),
    width > 640 ? 4 : 2);
  await page.locator('[data-next]').click();
  const pageTwo = page.url();
  assert.equal(new URL(pageTwo).searchParams.get('page'), '2');
  const slug = await plates.first().getAttribute('data-slug');
  await page.reload();
  assert.equal(await plates.first().getAttribute('data-slug'), slug);
  await plates.first().click();
  await page.locator('[data-return]').click();
  await page.waitForLoadState('domcontentloaded');
  assert.equal(page.url(), pageTwo);
  await page.locator('[data-prev]').click();
  assert.equal(page.url(), base + '/exhibits/');
  await page.goBack();
  assert.equal(await plates.first().getAttribute('data-slug'), slug);

  const photos = exhibits.filter(e => e.image);
  const count = Math.ceil(photos.length / selection.length);
  const seen = [];
  for (let i = 1; i <= count; i++) {
    await page.locator('#sheet').selectOption(String(i));
    await plates.locator('img').evaluateAll(images => Promise.all(images.map(img => {
      img.loading = 'eager';
      return img.decode();
    })));
    seen.push(...await plates.evaluateAll(links => links.map(a => a.dataset.slug)));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `sheet ${i} at ${width}`);
  }
  assert.deepEqual(seen.sort(), photos.map(e => e.slug).sort());
  assert(await page.locator('[data-next]').isDisabled());
  await page.locator('#q').fill('SP/3');
  const result = page.locator('.exhibit-card[data-slug="koss-sp3"] a');
  assert(await result.isVisible());
  const url = page.url();
  await result.click();
  assert(await page.locator('.paper-record .archive-stage').isVisible());
  await page.locator('[data-return]').click();
  await page.waitForLoadState('domcontentloaded');
  assert.equal(page.url(), url);
  await page.waitForFunction(() => document.querySelector('#q').value === 'SP/3');
  assert(await result.isVisible());
  console.log('PASS', width, 'all', photos.length, 'photographs, paging and returning to unillustrated search results');
}

async function checkChronicles(page) {
  await visit(page, '/chronicles/', 'chronicles');
  assert.equal(await page.locator('#chronicle-type').inputValue(), 'phones');
  await page.locator('#chronicle-type').selectOption('home');
  const line = chronicles.categories.find(c => c.id === 'home');
  const node = line.nodes.find(n => n.dateKind === 'award');
  const stage = line.stages.find(s => s.nodeIds.includes(node.id));
  const item = page.locator('#' + node.id);
  assert(!await item.isVisible());
  await page.locator('#' + stage.id + ' > summary').click();
  await page.locator('#' + stage.id + ' .award-group > summary').click();
  assert(await item.isVisible());
  assert((await item.locator('.digits').innerText()).includes('获奖'));
  await item.locator('[data-chronicle-detail]').click();
  assert(await page.locator('.date-basis').isVisible());
  await page.locator('[data-return]').click();
  await page.waitForLoadState('domcontentloaded');
  assert.equal(page.url(), base + '/chronicles/?type=home#' + node.id);
  await page.reload();
  assert(await item.isVisible());
  assert(await item.evaluate(el => el.getBoundingClientRect().top < innerHeight && el.getBoundingClientRect().bottom > 0));
  await item.locator('summary').click();
  assert((await item.locator('.node-sources a').count()) > 0);
  console.log('PASS', page.viewportSize().width, 'nested award records, detail return, reload and source links');
}

try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: width > 640 ? 900 : 844 }, locale: 'zh-CN' });
    page.setDefaultTimeout(8000);
    page.on('pageerror', err => errors.push(err.message));
    await checkObjects(page);
    await checkFolio(page);
    await checkChronicles(page);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
