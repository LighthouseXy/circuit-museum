import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.argv[2] || process.env.MUSEUM_PLAYWRIGHT_PATH || 'playwright');
const base = process.env.MUSEUM_URL || 'http://127.0.0.1:4173';
const output = 'output/home-gallery';
const { comparison, trails, riddles } = JSON.parse(await readFile('src/exhibition.json', 'utf8'));
const browser = await chromium.launch({ headless: true, executablePath: process.argv[3] || process.env.MUSEUM_BROWSER_PATH });
const errors = [];
await mkdir(output, { recursive: true });

async function openPage(width, options = {}) {
  const page = await browser.newPage({
    viewport: { width, height: width > 1000 ? 900 : width === 320 ? 568 : 844 }, locale: 'zh-CN', ...options
  });
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(6000);
  await page.goto(base + '/');
  return page;
}

async function checkSize(page) {
  const width = page.viewportSize().width;
  const overflow = await page.evaluate(() => {
    const elements = [...document.querySelectorAll('.home-section :is(button, summary, a, strong, h2, h3, p:not(.sr-only))')];
    return elements.filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1).map(el => el.innerText);
  });
  assert.deepEqual(overflow, [], `content overflow at ${width}`);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `page overflow at ${width}`);
}

async function capture(page, name) {
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(img => img.offsetWidth).map(img => {
      img.loading = 'eager';
      return img.decode();
    }));
  });
  await page.screenshot({ path: `${output}/${name}-${page.viewportSize().width}.png`, fullPage: true });
}

async function checkLayout(page) {
  const width = page.viewportSize().width;
  await checkSize(page);
  const photos = page.locator('.compare-photo');
  const [left, right] = await photos.evaluateAll(items => items.map(el => el.getBoundingClientRect().toJSON()));
  assert.equal(left.y, right.y);
  assert(left.right < right.left && left.width > 120);
  assert.equal(await page.locator('.riddle:visible').count(), 1);
  assert.equal(await page.locator('.trail summary:visible').count(), trails.length);
  const [a, b] = await page.locator('.trail summary').evaluateAll(all => all.map(el => el.getBoundingClientRect().toJSON()));
  if (width > 700) assert.equal(a.y, b.y);
  else assert(a.bottom <= b.y);
  for (const [i, { line, stops }] of trails.entries()) {
    const trail = page.locator(`[data-trail="${line}"]`);
    const heading = trail.locator('summary');
    await heading.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await heading.click();
    await page.waitForURL(url => url.searchParams.get('trail') === line);
    assert.equal(await page.locator('.trail-panel:visible').count(), 1);
    assert(await heading.evaluate(el => el.getBoundingClientRect().top >= 0), `${line} title at ${width}`);
    assert(await trail.locator('li').first().evaluate(el => el.getBoundingClientRect().bottom <= innerHeight), `${line} first stop at ${width}`);
    assert.deepEqual(await trail.locator('li a').evaluateAll(all => all.map(a => a.pathname.split('/')[2])), stops.map(s => s.slug));
    await checkSize(page);
    if (i === 0 && [320, 390, 1440].includes(width)) await capture(page, 'route');
  }
  console.log('PASS', width, 'responsive pairs and exclusive trails');
}

async function checkComparison(page) {
  const toggle = page.locator('[data-compare-toggle]');
  const photo = page.locator('.compare-photo img').first();
  const fit = () => photo.evaluate(el => getComputedStyle(el).objectFit);
  assert.equal(await fit(), 'cover');
  await toggle.press('Enter');
  assert.equal(await fit(), 'contain');
  await page.locator('.compare-item').last().click();
  assert.equal(new URL(page.url()).pathname, `/exhibits/${comparison.items.at(-1).slug}/`);
  await page.getByRole('link', { name: '返回实物对照' }).click();
  await page.waitForURL(url => url.hash === '#comparison');
  assert.equal(await fit(), 'contain');
  await toggle.click();
  assert.equal(await fit(), 'cover');
  console.log('PASS', page.viewportSize().width, 'closeups, full photos and return from an object');
}

async function checkTrail(page, trail) {
  const { line, stops } = trail;
  await page.goto(base + `/?trail=${line}#trails`);
  const panel = page.locator(`[data-trail="${line}"] .trail-panel`);
  await panel.locator('li a').first().click();
  for (const [i, item] of stops.entries()) {
    await page.waitForURL(url => url.pathname === `/exhibits/${item.slug}/`);
    const nav = page.locator('[data-trail-nav]');
    assert(await nav.isVisible());
    assert.equal(await nav.locator('.digits').innerText(), `${i + 1} / ${stops.length}`);
    if (i < stops.length - 1) await nav.locator('a[rel=next]').click();
  }
  await page.getByRole('link', { name: '返回参观路线' }).click();
  await panel.waitFor();
  await panel.locator('.text-link').click();
  await page.waitForURL(url => url.pathname === '/chronicles/' && url.searchParams.get('type') === line);
  assert.equal(await page.locator('#chronicle-type').inputValue(), line);
  await page.goBack();
  await panel.waitFor();
  console.log('PASS', page.viewportSize().width, line, 'route, previous position and chronicle');
}

async function checkQuiz(page) {
  await page.goto(base + '/#quiz');
  const button = page.locator('[data-quiz-action]');
  const active = page.locator('.riddle:visible');
  for (const [i, question] of riddles.entries()) {
    assert.equal(await active.locator('h3:visible').innerText(), question.question);
    assert.equal(await active.locator('a:visible').count(), 0);
    await button.press('Space');
    assert.equal(await active.locator('.riddle-answer p').innerText(), question.answer);
    assert(await button.evaluate(el => el === document.activeElement));
    await checkSize(page);
    await active.locator('a').click();
    await page.waitForURL(url => url.pathname === `/exhibits/${question.slug}/`);
    await page.getByRole('link', { name: '返回藏品问答' }).click();
    await active.locator('.riddle-answer').waitFor();
    assert.equal(await active.getAttribute('data-riddle'), question.slug);
    await button.click();
    if (!i) await page.reload();
  }
  assert.equal(await active.locator('h3:visible').innerText(), riddles[0].question);
  console.log('PASS', page.viewportSize().width, 'quiz, keyboard, return, reload and wraparound');
}

async function checkFallbacks() {
  const page = await openPage(390, { colorScheme: 'dark', reducedMotion: 'reduce' });
  await capture(page, 'dark');
  await page.locator('.trail summary').first().press('Enter');
  await page.locator('.trail-panel:visible').waitFor();
  await page.locator('[data-quiz-action]').click();
  await checkSize(page);
  await page.locator('.photo-credits summary').click();
  assert(await page.locator('.photo-credits .credit').first().isVisible());
  await page.route('**/images/**', route => route.abort());
  await page.goto(base + '/#quiz');
  await page.locator('.riddle:visible .image-fallback').waitFor();
  assert(await page.locator('.riddle:visible .riddle-clue').evaluate(el => getComputedStyle(el).clipPath === 'none'));
  await page.locator('[data-quiz-action]').click();
  assert(await page.locator('.riddle:visible a').isVisible());
  await checkSize(page);
  await page.close();

  const simple = await openPage(320, { javaScriptEnabled: false });
  assert(await simple.locator('[data-compare-toggle]').isHidden());
  assert.equal(await simple.locator('.compare-item:visible').count(), 2);
  await simple.locator('.trail summary').first().click();
  assert.equal(await simple.locator('.trail-panel:visible li a').count(), 3);
  await simple.locator('.riddle:visible .riddle-question a').click();
  assert.equal(new URL(simple.url()).pathname, `/exhibits/${riddles[0].slug}/`);
  await simple.close();
  console.log('PASS dark mode, reduced motion, blocked pictures and links without JavaScript');
}

try {
  await checkFallbacks();
  for (const width of [1440, 390, 320, 540, 701, 768]) {
    const page = await openPage(width);
    if ([1440, 390, 320, 768].includes(width)) await capture(page, 'home');
    if (width === 1440 || width === 390) {
      const clip = await page.evaluate(() => {
        const top = Math.floor(document.getElementById('comparison').getBoundingClientRect().y);
        const bottom = Math.ceil(document.getElementById('quiz').getBoundingClientRect().bottom);
        return { x: 0, y: top, width: innerWidth, height: bottom - top };
      });
      await page.screenshot({ path: `${output}/sections-${width}.png`, clip, fullPage: true });
    }
    await checkLayout(page);
    if (width === 390 || width === 1440) {
      await checkComparison(page);
      for (const trail of trails) await checkTrail(page, trail);
      await checkQuiz(page);
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
