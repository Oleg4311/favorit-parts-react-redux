// Только демонстрационные данные. Не являются реальными ценами и остатками.
const warehouses = (price, stock, code, id) => [{ id, code, own: true, price, stock }];

const goods = (brand, number, name, price, stock, id) => ({
  goodsID: `demo-${id}`,
  brand,
  number,
  name,
  count: stock,
  price: price + 99999, // Намеренно отличается: клиент обязан брать warehouses[].price.
  warehouses: warehouses(price, stock, 'МС2', `demo-warehouse-${id}`),
});

export function getDemoResponse({ number, brand, analogues }) {
  const code = String(number).trim();
  if (code.toUpperCase() === 'NONE') {
    return { goods: [{ goodsID: '00000000-0000-0000-0000-000000000000', brand: '', number: '', name: '', count: 0, warehouses: [] }] };
  }

  const samples = [
    goods('MEYLE', code, 'Рычаг подвески', 12533.62, 20, 'meyle'),
    goods('FEBI', code, 'Рычаг подвески', 11990.0, 8, 'febi'),
    goods('TRW', code, 'Рычаг подвески передний', 13640.5, 12, 'trw'),
  ];

  if (!brand) return { goods: samples };

  const wanted = samples.find((item) => item.brand.toLowerCase() === String(brand).toLowerCase());
  if (!wanted) return { goods: [] };

  if (analogues === 'on') {
    return {
      goods: [{
        ...wanted,
        analogues: [
          { ...goods('LEMFÖRDER', 'L-' + code, 'Рычаг подвески (аналог)', 11050.3, 5, 'lem'), warehouses: [
            ...warehouses(11050.3, 5, 'МС2', 'demo-warehouse-lem'),
            { id: 'demo-warehouse-lem-2', code: 'СЦ1', own: false, price: 10875, stock: 7 },
          ], count: 12 },
          goods('SKF', 'S-' + code, 'Комплект подвески (аналог)', 10620.0, 4, 'skf'),
          { goodsID: 'demo-no-stock', brand: 'GATES', number: 'G-' + code, name: 'Рычаг подвески (нет в наличии)', count: 0, warehouses: [] },
        ],
      }],
    };
  }

  return { goods: [wanted] };
}
