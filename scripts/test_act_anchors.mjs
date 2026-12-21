// Запуск: node --test scripts/test_act_anchors.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rehypeActAnchors } from '../src/utils/act-anchors.mjs';

const KP = 'https://login.consultant.ru/link/?req=doc&base=LAW&n=551716&demo=2';
const PRAVO = 'http://publication.pravo.gov.ru/document/8600202612070070';

const el = (tagName, children = [], properties = {}) => ({ type: 'element', tagName, properties, children });
const a = (href) => el('a', [{ type: 'text', value: 'акт' }], { href });
const text = (value) => ({ type: 'text', value });
const run = (children, path = '/site/src/content/monitoring/2026-12-14.md') => {
  const tree = { type: 'root', children };
  rehypeActAnchors()(tree, { path });
  return tree;
};
const ids = (node, out = []) => {
  if (node.tagName === 'span' && node.properties?.className?.includes('act-anchor')) out.push(node.properties.id);
  for (const c of node.children ?? []) ids(c, out);
  return out;
};
const anchorOf = (node) => node.children.find((c) => c.tagName === 'span')?.properties.id;

test('абзац под h3: якорь в заголовке, как раньше', () => {
  const h3 = el('h3', [text('Заголовок')]);
  run([h3, el('p', [a(KP)])]);
  assert.equal(anchorOf(h3), 'doc-law-551716');
});

test('tight-список (li > a): якорь перед ссылкой', () => {
  const link = a(PRAVO);
  run([el('ul', [el('li', [link, text(' — суть')])])]);
  assert.equal(anchorOf(link), 'pravo-8600202612070070');
});

test('loose и вложенный список (li > p > a, li > ul > li > a)', () => {
  const l1 = a(PRAVO);
  const l2 = a(KP);
  run([el('ol', [el('li', [el('p', [l1])]), el('li', [el('ul', [el('li', [l2])])])])]);
  assert.equal(anchorOf(l1), 'pravo-8600202612070070');
  assert.equal(anchorOf(l2), 'doc-law-551716');
});

test('приоритет заголовка: ранний список не забирает якорь у h3', () => {
  const inList = a(KP);
  const h3 = el('h3', [text('Позиция')]);
  run([el('ul', [el('li', [inList])]), h3, el('p', [a(KP)])]);
  assert.equal(anchorOf(h3), 'doc-law-551716');
  assert.equal(anchorOf(inList), undefined);
});

test('повторный URL в списках — один якорь', () => {
  const tree = run([el('ul', [el('li', [a(PRAVO)]), el('li', [a(PRAVO)])])]);
  assert.deepEqual(ids(tree), ['pravo-8600202612070070']);
});

test('ссылки в заголовках и вне мониторинга не трогаются', () => {
  assert.deepEqual(ids(run([el('h3', [a(KP)])])), []);
  assert.deepEqual(ids(run([el('ul', [el('li', [a(KP)])])], '/site/src/content/blog/x.md')), []);
});
