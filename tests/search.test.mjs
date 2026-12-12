import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { selectExhibits } from '../src/catalog.js';

const { exhibits } = JSON.parse(await readFile(new URL('../src/collection.json', import.meta.url)));
const search = (q, filters = {}) => selectExhibits(exhibits, { q, ...filters }).map(e => e.slug);

test('Chinese brand names return the same exhibits as the corresponding brands', () => {
  for (const [cn, en] of [['三星','Samsung'],['佳能','Canon'],['尼康','Nikon'],['大疆','DJI'],
    ['索尼','Sony'],['小米','Xiaomi'],['苹果','Apple'],['任天堂','Nintendo']]) {
    const ids = search(en);
    assert(ids.length > 0, en);
    assert.deepEqual(search(cn), ids, cn);
  }
});

test('mixed search preserves model numbers, full-width input and word order independence', () => {
  for (const q of ['苹果 iPhone 4','iPhone 4 苹果','苹果iPhone4','ｉＰｈｏｎｅ　４　苹果']) {
    assert.deepEqual(search(q), ['iphone-4'], q);
  }
  assert.deepEqual(search('索尼ＴＰＳ－Ｌ２'), ['sony-tps-l2']);
  assert.deepEqual(search('Switch 任天堂'), search('Nintendo Switch'));
  assert.equal(search('任天堂Switch').length, 3);
  assert.deepEqual(search('任天堂 Switch 2'), ['nintendo-switch-2']);
  assert.deepEqual(search('尼康 三星'), []);
  assert.deepEqual(search('  '), search(''));
});

test('search composes with category, reading line, decade, award and sort order', () => {
  const filters = { category:'input-printing', decade:'2020', award:'red-dot', sort:'newest' };
  assert.deepEqual(search('MX 罗技 Mechanical', filters), ['logitech-mx-mechanical']);
  assert.deepEqual(search('MX 罗技 Mechanical', {...filters, line:'phones'}), []);
  assert.deepEqual(search('任天堂 Switch', {sort:'newest'}), ['nintendo-switch-2','nintendo-switch-lite','nintendo-switch-2017']);
});
