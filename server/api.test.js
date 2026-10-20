import test from 'node:test';
import assert from 'node:assert/strict';
import { makeUpstreamUrl, parseSupplierResponse, readQuery, fetchParts } from './api.js';

test('URL encodes special characters and only sends analogues with brand', () => {
  const url = makeUpstreamUrl({ key:'secret', number:'A#&/1', brand:'B&W', analogues:'on' });
  assert.equal(url.searchParams.get('number'),'A#&/1');
  assert.equal(url.searchParams.get('brand'),'B&W');
  assert.equal(url.searchParams.get('analogues'),'on');
  const noBrand = makeUpstreamUrl({ key:'secret', number:'123', analogues:'on' });
  assert.equal(noBrand.searchParams.has('analogues'),false);
});

test('empty article is rejected', () => {
  assert.equal(readQuery({ number:' ' }).error, 'Укажите артикул детали.');
  assert.deepEqual(readQuery({ number:' A1 ', brand:' x&y ', analogues:'on' }), {number:'A1',brand:'x&y',analogues:'on'});
});

test('handles supplier errors and validates goods array', () => {
  assert.throws(() => parseSupplierResponse({ error:['Invalid key client!'] }), /Invalid key client!/);
  assert.throws(() => parseSupplierResponse({ something: 1 }), /goods/);
  assert.deepEqual(parseSupplierResponse({goods:[]}), {goods:[]});
});

test('demo mode works without key', async () => {
  const payload=await fetchParts({isDemo:true,number:'01089',brand:'MEYLE',analogues:'on'});
  assert.ok(payload.goods[0].analogues.length>0);
});
