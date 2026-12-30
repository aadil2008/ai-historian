import {test} from 'node:test';
import assert from 'node:assert/strict';
import {retrieve,validCitations} from '../lib/historian.ts';
import {sample} from '../lib/sample.ts';
test('retrieval retains page and file provenance',()=>{const hits=retrieve('rights government',sample);assert.equal(hits.length,2);assert.equal(hits[0].page,1);assert.equal(hits[0].filename,sample[0].filename);assert.equal(hits[0].marker,'[1]')});
test('unrelated query returns no evidence',()=>assert.equal(retrieve('railroad steam engines',sample).length,0));
test('fabricated citation markers rejected',()=>{const hits=retrieve('rights',sample);assert.equal(validCitations('Rights [1].',hits),true);assert.equal(validCitations('Rights [1] and [999].',hits),false);assert.equal(validCitations('No citations.',hits),false)});
test('comparison represents both sources',()=>{const docs=[...sample,{id:'second',filename:'Second source',page:4,text:'Government is a responsibility exercised by the people.'}];const hits=retrieve('government',docs,'compare');assert.equal(new Set(hits.map(h=>h.id)).size,2)});

function passage(text, page, id = 'archive') {
  return { id, filename: id + '.pdf', page, text };
}

test('a rare name and year survive the six-passage cutoff despite repeated common words', () => {
  const noise = Array.from({ length: 8 }, (_, i) => passage('council '.repeat(12), i + 1));
  const target = passage('In 1848 the delegates elected Moreau.', 19);
  const hits = retrieve('Moreau council 1848', [...noise, target], 'timeline');
  assert.equal(hits.length, 6);
  assert.deepEqual(hits[0], { ...target, marker: '[1]' });
});

test('Unicode names match across composed and decomposed spellings without matching fragments', () => {
  const original = passage('Jose\u0301 Martí wrote the letter.', 3);
  const hits = retrieve('José Martí', [passage('Jos and Mart were witnesses.', 1), original]);
  assert.deepEqual(hits, [{ ...original, marker: '[1]' }]);
  assert.equal(retrieve('東京', [passage('東京', 1)]).length, 1);
});

test('equal matches keep their input order and repeated query terms count once', () => {
  const pages = [passage('parliament met', 7), passage('council met', 2)];
  assert.deepEqual(retrieve('council council parliament', pages).map(c => c.page), [7, 2]);
  assert.deepEqual(retrieve('who was the', pages), []);
});

test('comparison reserves a place for a less frequent source even at the request limit', () => {
  const pages = Array.from({ length: 599 }, (_, i) => passage('taxes taxes', i + 1));
  pages.push(passage('The council collected taxes.', 12, 'ledger'));
  const hits = retrieve('taxes', pages, 'compare');
  assert.equal(hits.length, 6);
  assert.deepEqual(hits.slice(0, 2).map(c => c.id), ['archive', 'ledger']);
  assert.deepEqual(hits.map(c => c.marker), ['[1]', '[2]', '[3]', '[4]', '[5]', '[6]']);
});
