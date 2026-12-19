import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const exhibition = JSON.parse(await readFile('src/exhibition.json', 'utf8'));
const collection = JSON.parse(await readFile('src/collection.json', 'utf8'));
const bySlug = new Map(collection.exhibits.map(item => [item.slug, item]));
const { hero, route, records, selection } = exhibition;
const html = file => readFile(`dist/${file}index.html`, 'utf8');

test('the exhibition, hero, and photo notes refer to matching public objects', async () => {
  assert(route.includes(hero));
  assert.deepEqual(route.map(slug => bySlug.get(slug).year), [1983, 1989, 2004, 2017]);
  assert.deepEqual(Object.keys(records).sort(), [...selection].sort());
  const home = await html('');
  assert(home.includes(exhibition.title.join('<br>')));
  assert(home.includes(`src="${bySlug.get(hero).image.path}"`));
  assert.deepEqual([...home.matchAll(/class="stop" href="\/exhibits\/([^/]+)\/\?from=exhibition"/g)].map(m => m[1]), route);

  for (const [slug, record] of Object.entries(records)) {
    const product = bySlug.get(slug);
    assert(product.image?.path, slug);
    const page = await html(`exhibits/${slug}/`);
    assert(page.includes(record.lead), slug);
    assert.equal([...page.matchAll(/data-pin="/g)].length, record.points.length);
    assert.equal([...page.matchAll(/data-note="/g)].length, record.points.length);
    for (const { x, y, title, text } of record.points) {
      assert(x > 0 && x < 100 && y > 0 && y < 100, slug);
      assert(page.includes(title) && page.includes(text), slug);
    }
  }
});

test('every registered photo appears once in the folio, every product remains in the index', async () => {
  const page = await html('exhibits/');
  const plates = [...page.matchAll(/class="plate" data-slug="([^"]+)"/g)].map(m => m[1]);
  const rows = [...page.matchAll(/class="exhibit-card" data-slug="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(plates.slice(0, selection.length), selection);
  assert.deepEqual([...plates].sort(), collection.exhibits.filter(e => e.image).map(e => e.slug).sort());
  assert.deepEqual(rows.sort(), [...bySlug.keys()].sort());
  assert.equal([...page.matchAll(/data-sheet="/g)].length, Math.ceil(plates.length / selection.length));
  for (const slug of plates) {
    const { image } = bySlug.get(slug);
    assert(page.includes(image.path) && page.includes(image.licenseUrl.replaceAll('&', '&amp;')), slug);
  }
});

test('each chronicle stage keeps its anchor and separates entries dated by an award', async () => {
  const page = await html('chronicles/');
  const groups = [...page.matchAll(/<details class="award-group disclosure">[\s\S]*?(?=\n    <\/details>)/g)];
  const awarded = groups.flatMap(group => [...group[0].matchAll(/data-node-id="([^"]+)"/g)].map(m => m[1]));
  const nodes = collection.chronicles.categories.flatMap(c => c.nodes);
  assert.deepEqual(awarded.sort(), nodes.filter(n => n.dateKind === 'award').map(n => n.id).sort());
  assert.deepEqual([...page.matchAll(/data-node-id="([^"]+)"/g)].map(m => m[1]).sort(), nodes.map(n => n.id).sort());
  for (const c of collection.chronicles.categories) {
    for (const stage of c.stages) {
      assert(page.includes(`<details class="chronicle-stage" id="${stage.id}"`));
      assert(page.includes(`href="#${stage.id}"`));
    }
  }
});

test('the homepage comparison and quiz use credited detail views of catalog photographs', async () => {
  const home = await html('');
  const { comparison, riddles } = exhibition;
  const sections = [...home.matchAll(/<section (?:class="home-section" )?id="(comparison|trails|quiz)"/g)];
  assert.deepEqual(sections.map(m => m[1]), ['comparison', 'trails', 'quiz']);
  assert(home.indexOf('class="exhibition-path"') < sections[0].index);
  assert(sections.at(-1).index < home.indexOf('class="museum-index disclosure"'));
  assert.equal(comparison.items.length, 2);
  assert(home.includes(`<h2 id="comparison-title">${comparison.title}</h2>`));
  assert.equal(new Set(riddles.map(r => r.slug)).size, riddles.length);
  assert(riddles.length >= 3);
  for (const item of [...comparison.items, ...riddles]) {
    const e = bySlug.get(item.slug);
    assert(e.image?.path && e.image.licenseUrl && e.image.sourcePage, item.slug);
    assert(home.includes(`src="${e.image.path}"`));
    assert(item.focus.length === 2 && item.focus.every(n => n >= 0 && n <= 100), item.slug);
    const from = item.zoom ? 'quiz' : 'compare';
    assert(home.includes(`href="/exhibits/${e.slug}/?from=${from}"`));
    if (from === 'quiz') {
      assert(item.zoom > 1 && home.includes(item.question) && home.includes(item.answer));
      assert(!item.clue.includes(records[e.slug].name));
    } else {
      assert(home.includes(item.text) && home.includes(item.detail));
    }
  }
  for (const slug of new Set([...route, ...comparison.items.map(i => i.slug), ...riddles.map(i => i.slug)])) {
    const { image } = bySlug.get(slug);
    const origin = image.sourcePage.replaceAll('&', '&amp;');
    assert.equal(home.split(`href="${origin}"`).length - 1, 1, slug);
    assert(home.includes(image.licenseUrl.replaceAll('&', '&amp;')), slug);
  }
});

test('each homepage trail follows three dated exhibits and opens the matching chronicle', async () => {
  const home = await html('');
  assert.equal(exhibition.trails.length, 3);
  for (const { line, title, stops } of exhibition.trails) {
    const category = collection.chronicles.categories.find(c => c.id === line);
    const panel = home.split(`data-trail="${line}"`)[1]?.split('</details>')[0];
    assert(category && panel?.includes(`<strong>${title}</strong>`), line);
    assert.equal(stops.length, 3);
    assert(panel.includes(`href="/chronicles/?type=${line}"`), line);
    const link = step => `href="/exhibits/${step.slug}/?from=trail&amp;type=${line}"`;
    for (const [index, stop] of stops.entries()) {
      const e = bySlug.get(stop.slug);
      assert(category.nodes.some(n => n.exhibitSlug === e.slug), stop.slug);
      assert.notEqual(e.dateKind, 'award');
      if (index) assert(bySlug.get(stops[index - 1].slug).year < e.year);
      assert(panel.includes(link(stop)) && panel.includes(stop.text), e.slug);
      const detail = await html(`exhibits/${e.slug}/`);
      assert(detail.includes(`aria-label="${title}" data-trail-nav="${line}"`));
      const nav = detail.split(`data-trail-nav="${line}" hidden`)[1]?.split('</nav>')[0];
      assert(nav?.includes(`${index + 1} / ${stops.length}`), e.slug);
      if (index > 0) assert(nav.includes(link(stops[index - 1])));
      if (index < stops.length - 1) assert(nav.includes(link(stops[index + 1])));
      else assert(nav.includes(`href="/chronicles/?type=${line}"`));
    }
  }
});
