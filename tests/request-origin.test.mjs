import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hasAllowedOrigin} from '../lib/request-origin.ts';

test('accepts the public request host independent of internal routing', () => {
  assert.equal(hasAllowedOrigin(new Headers({host:'127.0.0.1:8792',origin:'http://127.0.0.1:8792'})),true);
  assert.equal(hasAllowedOrigin(new Headers({host:'historian.example',origin:'https://historian.example'})),true);
});

test('rejects another host, port, and forged forwarded host', () => {
  for (const origin of ['https://other.example','https://historian.example:444']) {
    assert.equal(hasAllowedOrigin(new Headers({host:'historian.example',origin,'x-forwarded-host':new URL(origin).host})),false);
  }
});

test('rejects opaque, malformed, non-HTTP, or non-origin values', () => {
  for (const origin of ['null','broken','file://historian.example','https://historian.example/path','https://user@historian.example']) {
    assert.equal(hasAllowedOrigin(new Headers({host:'historian.example',origin})),false);
  }
  assert.equal(hasAllowedOrigin(new Headers({origin:'https://historian.example'})),false);
});

test('documents that requests without Origin are not authenticated', () => {
  assert.equal(hasAllowedOrigin(new Headers({host:'historian.example'})),true);
});
