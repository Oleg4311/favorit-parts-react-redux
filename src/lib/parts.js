export function extractBrands(goods) {
  const unique = new Map();
  for (const item of Array.isArray(goods) ? goods : []) {
    const brand = typeof item?.brand === 'string' ? item.brand.trim() : '';
    // API возвращает одну пустую структуру, когда артикул не найден.
    if (brand && !unique.has(brand.toLocaleLowerCase('ru-RU'))) {
      unique.set(brand.toLocaleLowerCase('ru-RU'), brand);
    }
  }
  return [...unique.values()].sort((a, b) => a.localeCompare(b, 'ru-RU'));
}

const asNonNegativeNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : 0;
};

const safePrice = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

export function flattenOffers(goods) {
  const rows = [];
  const seen = new Set();

  function pushProduct(product, type) {
    const brand = String(product?.brand ?? '').trim();
    const number = String(product?.number ?? '').trim();
    const name = String(product?.name ?? '').trim();
    if (!brand || !number) return;

    const stockList = Array.isArray(product.warehouses) ? product.warehouses : [];
    const warehouses = stockList.length ? stockList : [null];

    for (const warehouse of warehouses) {
      const id = String(warehouse?.id ?? 'no-warehouse');
      const key = `${product.goodsID || brand + ':' + number}|${type}|${id}`;
      if (seen.has(key)) continue;
      seen.add(key);

      rows.push({
        key,
        type,
        brand,
        number,
        name: name || 'Без наименования',
        warehouse: warehouse?.code || (warehouse?.id ? `Склад ${String(warehouse.id).slice(0, 8)}` : 'Нет складских предложений'),
        // ВАЖНО: goods.price устарело по документации. Только warehouses.price.
        price: safePrice(warehouse?.price),
        stock: warehouse ? asNonNegativeNumber(warehouse.stock) : asNonNegativeNumber(product.count),
      });
    }
  }

  for (const item of Array.isArray(goods) ? goods : []) {
    pushProduct(item, 'original');
    for (const analogue of Array.isArray(item?.analogues) ? item.analogues : []) {
      pushProduct(analogue, 'analogue');
    }
  }
  return rows;
}

export function formatPrice(value) {
  if (value === null || value === undefined) return '—';
  // API не указывает валюту цены. Не добавляем неподтверждённый знак ₽.
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(value);
}
