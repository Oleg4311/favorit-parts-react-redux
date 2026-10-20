import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { extractBrands, flattenOffers } from '../lib/parts.js';

async function requestParts(params, signal) {
  const url = new URL('/api/parts', window.location.origin);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });
  let response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error('Не удалось подключиться к серверу. Проверьте сеть и повторите попытку.');
  }
  let data;
  try { data = await response.json(); } catch { throw new Error('Некорректный ответ сервера.'); }
  if (!response.ok || data?.error) throw new Error(data?.error || `Ошибка HTTP ${response.status}`);
  if (!data || !Array.isArray(data.goods)) throw new Error('Некорректный ответ сервера: отсутствует список товаров.');
  return data;
}

export const fetchBrands = createAsyncThunk('search/fetchBrands', async (number, { signal }) => {
  const data = await requestParts({ number }, signal);
  return { number, brands: extractBrands(data.goods) };
});

export const fetchOffers = createAsyncThunk('search/fetchOffers', async ({ number, brand }, { signal }) => {
  const data = await requestParts({ number, brand, analogues: 'on' }, signal);
  return { number, brand, offers: flattenOffers(data.goods) };
});

const initialState = {
  article: '',
  selectedBrand: null,
  brands: [],
  offers: [],
  brandsStatus: 'idle',
  offersStatus: 'idle',
  brandsError: null,
  offersError: null,
  brandsRequestId: null,
  offersRequestId: null,
};

const searchSlice = createSlice({
  name: 'search',
  initialState,
  reducers: {
    articleChanged(state, action) {
      state.article = action.payload;
      state.selectedBrand = null;
      state.brands = [];
      state.offers = [];
      state.brandsStatus = 'idle';
      state.offersStatus = 'idle';
      state.brandsError = null;
      state.offersError = null;
      state.brandsRequestId = null;
      state.offersRequestId = null;
    },
    brandSelected(state, action) {
      state.selectedBrand = action.payload;
      state.offers = [];
      state.offersStatus = 'idle';
      state.offersError = null;
      state.offersRequestId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBrands.pending, (state, action) => {
        state.brandsStatus = 'loading';
        state.brandsError = null;
        state.brandsRequestId = action.meta.requestId;
      })
      .addCase(fetchBrands.fulfilled, (state, action) => {
        if (state.brandsRequestId !== action.meta.requestId) return;
        state.brandsStatus = 'success';
        state.brands = action.payload.brands;
      })
      .addCase(fetchBrands.rejected, (state, action) => {
        if (state.brandsRequestId !== action.meta.requestId) return;
        state.brandsStatus = action.meta.aborted ? 'idle' : 'error';
        state.brandsError = action.error.message || 'Ошибка поиска производителей';
      })
      .addCase(fetchOffers.pending, (state, action) => {
        state.offersStatus = 'loading';
        state.offersError = null;
        state.offersRequestId = action.meta.requestId;
      })
      .addCase(fetchOffers.fulfilled, (state, action) => {
        if (state.offersRequestId !== action.meta.requestId) return;
        state.offersStatus = 'success';
        state.offers = action.payload.offers;
      })
      .addCase(fetchOffers.rejected, (state, action) => {
        if (state.offersRequestId !== action.meta.requestId) return;
        state.offersStatus = action.meta.aborted ? 'idle' : 'error';
        state.offersError = action.error.message || 'Ошибка поиска предложений';
      });
  },
});

export const { articleChanged, brandSelected } = searchSlice.actions;
export default searchSlice.reducer;
