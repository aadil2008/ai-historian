import {test} from 'node:test';
import assert from 'node:assert/strict';
import {retrieve,validCitations,sample} from '../lib/historian.ts';
test('retrieval retains page and file provenance',()=>{const hits=retrieve('rights government',sample);assert.equal(hits.length,2);assert.equal(hits[0].page,1);assert.equal(hits[0].filename,sample[0].filename);assert.equal(hits[0].marker,'[1]')});
test('unrelated query returns no evidence',()=>assert.equal(retrieve('railroad steam engines',sample).length,0));
test('fabricated citation markers rejected',()=>{const hits=retrieve('rights',sample);assert.equal(validCitations('Rights [1].',hits),true);assert.equal(validCitations('Rights [1] and [999].',hits),false);assert.equal(validCitations('No citations.',hits),false)});
test('comparison represents both sources',()=>{const docs=[...sample,{id:'second',filename:'Second source',page:4,text:'Government is a responsibility exercised by the people.'}];const hits=retrieve('government',docs,'compare');assert.equal(new Set(hits.map(h=>h.id)).size,2)});
