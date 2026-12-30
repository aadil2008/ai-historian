import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('bundled Blood module matches BM25 across the supported passage range', () => {
  const bytes = readFileSync(new URL('../blood/ranking.wasm', import.meta.url));
  const module = new WebAssembly.Module(bytes);
  assert.deepEqual(WebAssembly.Module.imports(module), []);
  const { bm25 } = new WebAssembly.Instance(module).exports;
  for (const n of [1, 6, 600]) {
    for (const df of [1, n]) {
      for (const [count, length] of [[1, 12], [3, 100], [80, 500]]) {
        const idf = Math.log1p((n - df + 0.5) / (df + 0.5));
        const expected = idf * count * 2.2 / (count + 1.2 * (0.25 + 0.75 * length / 100));
        assert.ok(Math.abs(bm25(count, df, n, length, 100) - expected) < 1e-10);
      }
    }
  }
});
