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

test('network failure gets a readable message', async () => {
  const fetchImpl = async () => { throw new TypeError('fetch failed'); };
  await assert.rejects(fetchParts({ key: 'k', number: '1', fetchImpl }), /Не удалось связаться с API поставщика/);
});

test('timeout while reading the response body stays a timeout', async () => {
  const fetchImpl = async (_url, { signal }) => ({
    ok: true,
    json: () => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
    }),
  });
  await assert.rejects(fetchParts({ key: 'k', number: '1', fetchImpl, timeoutMs: 5 }), { name: 'AbortError' });
});
