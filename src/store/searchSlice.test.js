import test from 'node:test';
import assert from 'node:assert/strict';
import reducer, { articleChanged, brandSelected, fetchBrands, fetchOffers } from './searchSlice.js';

test('changing article ignores a previous brands response, including whitespace edits', () => {
  let state = reducer(undefined, articleChanged('123'));
  state = reducer(state, fetchBrands.pending('old', '123'));
  state = reducer(state, articleChanged('123 '));
  state = reducer(state, fetchBrands.fulfilled({ brands: ['OLD'] }, 'old', '123'));
  assert.deepEqual(state.brands, []);
  state = reducer(state, fetchBrands.pending('new', '123'));
  state = reducer(state, fetchBrands.fulfilled({ brands: ['NEW'] }, 'new', '123'));
  assert.deepEqual(state.brands, ['NEW']);
  assert.equal(state.brandsStatus, 'success');
});

test('changing brand ignores previous offers and failures', () => {
  let state = reducer(undefined, articleChanged('123'));
  state = reducer(state, brandSelected('A'));
  state = reducer(state, fetchOffers.pending('old', { number: '123', brand: 'A' }));
  state = reducer(state, brandSelected('B'));
  state = reducer(state, fetchOffers.pending('new', { number: '123', brand: 'B' }));
  state = reducer(state, fetchOffers.fulfilled({ offers: [{ brand: 'A' }] }, 'old'));
  state = reducer(state, fetchOffers.rejected(new Error('Old error'), 'old'));
  assert.deepEqual(state.offers, []);
  assert.equal(state.offersStatus, 'loading');
  state = reducer(state, fetchOffers.fulfilled({ offers: [{ brand: 'B' }] }, 'new'));
  assert.deepEqual(state.offers, [{ brand: 'B' }]);
  assert.equal(state.offersStatus, 'success');
});
