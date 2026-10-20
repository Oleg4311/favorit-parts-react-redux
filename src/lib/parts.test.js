import test from 'node:test';
import assert from 'node:assert/strict';
import { extractBrands, flattenOffers, formatPrice } from './parts.js';

test('extractBrands removes empty goods, duplicates and sorts', () => {
  assert.deepEqual(extractBrands([{ brand: 'MEYLE' }, { brand: 'febi' }, { brand: 'MEYLE' }, { brand: '' }, { brand: 'FEBI' }, {}]), ['febi', 'MEYLE']);
});

test('flattenOffers uses warehouses prices, not deprecated goods.price', () => {
  const goods = [{ goodsID:'a', brand:'MEYLE', number:'A#1', name:'Деталь', count:10, price:99999,
    warehouses: [{ id:'1', code:'СК1', price:150, stock:4 },{ id:'2', code:'СК2', price:200, stock:6 }],
    analogues: [{ goodsID:'b', brand:'SKF', number:'B1', name:'Аналог', count:0, price:888, warehouses:[] }] }];
  const rows = flattenOffers(goods);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map(r=>r.price), [150,200,null]);
  assert.deepEqual(rows.map(r=>r.stock), [4,6,0]);
  assert.deepEqual(rows.map(r=>r.type), ['original','original','analogue']);
});

test('flattenOffers ignores empty missing-product structures and deduplicates goods', () => {
  const item = { goodsID:'x', brand:'A', number:'1', name:'A', warehouses:[{ id:'a', stock:3, price:100 }] };
  assert.equal(flattenOffers([item,item,{brand:'', number:''}]).length, 1);
});

test('currency is not assumed and null price is placeholder', () => {
  assert.equal(formatPrice(null), '—');
  assert.match(formatPrice(12533.62), /12.?533,62/);
});
