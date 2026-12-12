import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

const { exhibits } = JSON.parse(await readFile('src/collection.json', 'utf8'));
const origin = 'https://circuit-museum.lighthousexy.workers.dev';
const read = path => readFile(`dist/${path}`, 'utf8');

test('sitemap, canonical links and previews point to each public page once', async () => {
  const paths = ['/', '/about/', '/awards/', '/chronicles/', '/exhibits/',
    ...exhibits.map(e => `/exhibits/${e.slug}/`)];
  const xml = await read('sitemap.xml');
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(urls.sort(), paths.map(path => origin + path).sort());
  assert((await read('robots.txt')).includes(`Sitemap: ${origin}/sitemap.xml`));

  const descriptions = new Set();
  for (const path of [...paths, '/timeline/', '/404.html']) {
    const file = path.endsWith('/') ? path + 'index.html' : path;
    const head = (await read(file.slice(1))).split('</head>', 1)[0];
    const description = head.match(/<meta name="description" content="([^"]+)">/)?.[1];
    assert(description && !description.includes('undefined'), path);
    assert(!descriptions.has(description), `Duplicate description at ${path}`);
    descriptions.add(description);
    if (path === '/timeline/' || path === '/404.html') {
      assert(head.includes('name="robots" content="noindex"'), path);
      assert(!head.includes('rel="canonical"'), path);
    } else {
      assert(!head.includes('noindex'), path);
      assert(head.includes(`rel="canonical" href="${origin}${path}"`), path);
      assert(head.includes(`property="og:url" content="${origin}${path}"`), path);
      assert(head.includes(`property="og:description" content="${description}"`), path);
    }
  }
});

test('published images match the exhibit and internal-detail photographs', async () => {
  const paths = new Set(exhibits.flatMap(e => [e.image?.path, e.teardown?.image?.path]).filter(Boolean));
  const filenames = await readdir('dist/images');
  assert.deepEqual(filenames.map(file => '/images/' + file).sort(), [...paths].sort());
});

test('round four photos match the reviewed files, models and credits', async () => {
  const manifest = JSON.parse(await readFile('docs/evidence/photo-expansion/round4/imported-photos.json', 'utf8'));
  assert.equal(manifest.imported, 7);
  assert.equal(new Set(manifest.records.map(r => r.slug)).size, manifest.imported);
  for (const record of manifest.records) {
    const exhibit = exhibits.find(e => e.slug === record.slug);
    assert(exhibit?.awards?.some(a => a.url === record.productSource), record.slug);
    for (const [key, value] of Object.entries(exhibit.image)) {
      assert.deepEqual(value, record[key], `${record.slug} ${key}`);
    }
    const bytes = await readFile('dist' + record.path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), record.outputSha256, record.slug);
    const page = await read(`exhibits/${record.slug}/index.html`);
    for (const value of [record.path, record.creator, record.licenseUrl, record.workTitle, record.sourcePage]) {
      assert(page.includes(value.replaceAll('&', '&amp;')), `${record.slug} ${value}`);
    }
  }
});
