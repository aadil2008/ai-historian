import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export type Passage = { id: string; filename: string; page: number; text: string };
export type Citation = Passage & { marker: string };

const stop = new Set('a an the of to in and or is are was were what which who how why did does do it this that for on with from about tell me sources source document documents'.split(' '));
const limit = 6;

// Load once on the Node server. Only numeric statistics cross into Blood.
const wasm = new WebAssembly.Module(readFileSync(join(process.cwd(), 'blood', 'ranking.wasm')));
const bm25 = new WebAssembly.Instance(wasm).exports.bm25 as (
  count: number, frequency: number, passages: number, length: number, average: number
) => number;

export function terms(text: string): string[] {
  const tokens = text.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]+/gu);
  return tokens?.filter(word => !stop.has(word)) ?? [];
}

export function retrieve(question: string, passages: Passage[], mode = 'answer'): Citation[] {
  const query = new Set(terms(question));
  if (!query.size || !passages.length) return [];

  // Collect only matching terms, counting each passage once per term for IDF.
  const frequency = new Map<string, number>();
  let totalLength = 0;
  const candidates = passages.map(passage => {
    const words = terms(passage.text);
    totalLength += words.length;
    const counts = new Map<string, number>();
    for (const word of words) {
      if (query.has(word)) counts.set(word, (counts.get(word) ?? 0) + 1);
    }
    for (const word of counts.keys()) frequency.set(word, (frequency.get(word) ?? 0) + 1);
    return { passage, length: words.length, counts };
  });

  const average = totalLength / passages.length;
  const ranked = candidates.filter(c => c.counts.size).map(({ passage, length, counts }) => {
    let score = 0;
    for (const [word, count] of counts) {
      score += bm25(count, frequency.get(word)!, passages.length, length, average);
    }
    return { passage, score };
  }).sort((a, b) => b.score - a.score);

  // Reserve each source's best hit first in comparison mode, then fill by score.
  const selected = new Set<Passage>();
  if (mode === 'compare') {
    const represented = new Set<string>();
    for (const { passage } of ranked) {
      if (represented.has(passage.id)) continue;
      represented.add(passage.id);
      selected.add(passage);
      if (selected.size === limit) break;
    }
  }
  for (const { passage } of ranked) {
    if (selected.size === limit) break;
    selected.add(passage);
  }
  return [...selected].map((passage, i) => ({ ...passage, marker: `[${i + 1}]` }));
}

export function validCitations(answer:string,citations:Citation[]){const markers=answer.match(/\[\d+\]/g)||[];const allowed=new Set(citations.map(c=>c.marker));return markers.length>0&&markers.every(m=>allowed.has(m))}
export function extractive(citations:Citation[]){return citations.map(c=>`${c.marker} ${c.text}`).join('\n\n')}
