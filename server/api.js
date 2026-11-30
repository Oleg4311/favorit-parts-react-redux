import { getDemoResponse } from './demo.js';

export const API_ORIGIN = 'http://api.favorit-parts.ru/hs/hsprice/';

export function makeUpstreamUrl({ key, number, brand, analogues }) {
  const url = new URL(API_ORIGIN);
  url.searchParams.set('key', key);
  url.searchParams.set('number', number);
  if (brand) url.searchParams.set('brand', brand);
  if (brand && analogues === 'on') url.searchParams.set('analogues', 'on');
  return url;
}

export function readQuery(query) {
  const number = String(query.number ?? '').trim();
  const brand = String(query.brand ?? '').trim();
  if (!number) return { error: 'Укажите артикул детали.' };
  if (number.length > 120 || brand.length > 120) return { error: 'Слишком длинный артикул или название производителя.' };
  return { number, brand, analogues: brand && query.analogues === 'on' ? 'on' : undefined };
}

export function parseSupplierResponse(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('Некорректный формат ответа поставщика.');
  if ('error' in payload) {
    const value = payload.error;
    const message = Array.isArray(value) ? value.join('; ') : String(value);
    const err = new Error(message || 'Ошибка поставщика.');
    err.name = 'SupplierError';
    throw err;
  }
  if (!Array.isArray(payload.goods)) throw new Error('В ответе поставщика отсутствует массив goods.');
  return { goods: payload.goods };
}

export async function fetchParts({ key, number, brand, analogues, isDemo = false, fetchImpl = fetch, timeoutMs = 15000 }) {
  if (isDemo) return getDemoResponse({ number, brand, analogues });
  if (!key) throw new Error('Ключ API не настроен. Добавьте FAVORIT_API_KEY в .env.');

  const url = makeUpstreamUrl({ key, number, brand, analogues });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response;
    try {
      response = await fetchImpl(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    } catch (error) {
      if (controller.signal.aborted) throw error;
      // Текст сетевой ошибки Node («fetch failed») пользователю ничего не говорит.
      throw new Error('Не удалось связаться с API поставщика.');
    }
    if (!response.ok) throw new Error(`Поставщик вернул HTTP ${response.status}.`);
    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      // Тайм-аут во время чтения тела ответа — это тайм-аут, а не «не JSON».
      if (controller.signal.aborted) throw error;
      throw new Error('Поставщик вернул ответ не в формате JSON.');
    }
    return parseSupplierResponse(payload);
  } finally {
    clearTimeout(timeout);
  }
}
