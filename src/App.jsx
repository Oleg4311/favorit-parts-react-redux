import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { articleChanged, brandSelected, fetchBrands, fetchOffers } from './store/searchSlice.js';
import { formatPrice } from './lib/parts.js';

function Icon({ name, size = 18 }) {
  const shapes = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m16 16 5 5" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    boxes: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6" /><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    clear: <><path d="M6 6l12 12M18 6 6 18" /></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{shapes[name]}</svg>;
}

function Spinner({ label }) {
  return <div className="loading-block" role="status"><span className="spinner-border spinner-border-sm" aria-hidden="true" />{label}</div>;
}

function ErrorBox({ message, onRetry }) {
  return <div className="notice notice-error" role="alert">
    <Icon name="alert" size={21} />
    <div className="flex-grow-1"><strong>Не удалось получить данные</strong><p>{message}</p></div>
    <button type="button" onClick={onRetry} className="btn btn-outline-danger btn-sm">Повторить</button>
  </div>;
}

function Empty({ title, text }) {
  return <div className="empty-block"><div className="empty-icon"><Icon name="boxes" size={28} /></div><h3>{title}</h3><p>{text}</p></div>;
}

function BrandList({ brands, selectedBrand, onSelect }) {
  return <div className="brands-grid" role="list" aria-label="Найденные производители">
    {brands.map(brand => <button key={brand} type="button" role="listitem" className={`brand-tile ${selectedBrand === brand ? 'is-active' : ''}`} onClick={() => onSelect(brand)}>
      <span className="brand-avatar">{brand.slice(0, 2).toUpperCase()}</span>
      <span className="brand-name">{brand}</span>
      <Icon name="arrow" size={18} />
    </button>)}
  </div>;
}

function OffersTable({ offers, selectedBrand, article }) {
  const [filter, setFilter] = useState('all');
  useEffect(() => setFilter('all'), [selectedBrand, article]);
  const rows = useMemo(() => filter === 'all' ? offers : offers.filter(x => x.type === filter), [offers, filter]);
  const uniqueParts = new Set(offers.map(x => `${x.brand}|${x.number}`)).size;
  const formatCount = (value) => new Intl.NumberFormat('ru-RU').format(value);

  return <>
    <div className="results-summary">
      <div><span className="summary-number">{uniqueParts}</span><span className="summary-label">позиций</span></div>
      <div><span className="summary-number">{offers.length}</span><span className="summary-label">складских предложений</span></div>
    </div>
    <div className="segmented-filter" role="group" aria-label="Фильтр предложений">
      {[['all', 'Все предложения'], ['original', 'Искомая деталь'], ['analogue', 'Аналоги']].map(([value, label]) => (
        <button key={value} type="button" className={filter === value ? 'selected' : ''} onClick={() => setFilter(value)}>{label}</button>
      ))}
    </div>
    {rows.length === 0 ? <Empty title="В этой категории предложений нет" text="Попробуйте выбрать другой фильтр." /> : <div className="table-responsive">
      <table className="table results-table align-middle">
        <thead><tr><th>Деталь / производитель</th><th>Склад</th><th className="text-end">Цена</th><th className="text-end">Остаток</th></tr></thead>
        <tbody>{rows.map(offer => <tr key={offer.key}>
          <td><div className="product-name">{offer.name}</div><div className="product-meta"><strong>{offer.brand}</strong> <span>·</span> {offer.number} <span className={`item-kind ${offer.type}`}>{offer.type === 'original' ? 'Искомая' : 'Аналог'}</span></div></td>
          <td><span className="warehouse-pill">{offer.warehouse}</span></td>
          <td className="price-cell text-end">{formatPrice(offer.price)}</td>
          <td className="text-end"><span className={`stock-count ${offer.stock === 0 ? 'is-zero' : ''}`}>{offer.stock > 0 ? formatCount(offer.stock) + ' шт.' : 'Нет'}</span></td>
        </tr>)}</tbody>
      </table>
    </div>}
    <div className="table-hint">Цены и остатки показаны по отдельным складам. Валюта в документации API не указана.</div>
  </>;
}

export default function App() {
  const dispatch = useDispatch();
  const { article, brands, selectedBrand, offers, brandsStatus, offersStatus, brandsError, offersError } = useSelector(state => state.search);
  const [mode, setMode] = useState(null);
  const brandsInFlight = useRef(null);
  const offersInFlight = useRef(null);
  const trimmed = article.trim();

  useEffect(() => {
    fetch('/api/status').then(r => r.json()).then(data => setMode(data.mode)).catch(() => setMode('unknown'));
  }, []);

  useEffect(() => {
    if (!trimmed) return undefined;
    const timeout = setTimeout(() => {
      brandsInFlight.current?.abort();
      brandsInFlight.current = dispatch(fetchBrands(trimmed));
    }, 500);
    return () => {
      clearTimeout(timeout);
      brandsInFlight.current?.abort();
      offersInFlight.current?.abort();
    };
  }, [article, dispatch]);

  function chooseBrand(brand) {
    offersInFlight.current?.abort();
    dispatch(brandSelected(brand));
    offersInFlight.current = dispatch(fetchOffers({ number: trimmed, brand }));
  }

  function clearArticle() {
    brandsInFlight.current?.abort();
    offersInFlight.current?.abort();
    dispatch(articleChanged(''));
  }

  return <div className="app-shell">
    <header className="site-header"><div className="container-xl header-content">
      <div className="brand-logo"><span className="logo-mark"><i /><i /><i /></span><span className="logo-text">FAVORIT <small>PARTS</small></span></div>
      <div className="header-right"><span className="header-caption">Каталог запчастей</span><span className={`mode-pill ${mode === 'demo' ? 'demo' : 'live'}`}><span className="mode-dot" />{mode === 'demo' ? 'Демо-режим' : mode === 'real' ? 'Режим реального API' : 'Проверка подключения'}</span></div>
    </div></header>

    <main className="container-xl page-main">
      <section className="intro-block"><div className="eyebrow">ПОИСК И ПОДБОР</div><h1>Найдите нужную деталь<br /><span>и сравните предложения</span></h1><p>Введите артикул, выберите производителя и посмотрите доступные аналоги, цены и остатки по складам.</p></section>
      {mode === 'demo' && <div className="demo-notice"><Icon name="alert" size={19} /><span>Демонстрационные данные. Для реального поиска настройте ключ покупателя на сервере.</span></div>}

      <div className="step-strip"><div className="step-info"><span className="step-bubble active">1</span><div><strong>Артикул и производитель</strong><span>Поиск брендов по номеру детали</span></div></div><div className="step-divider" /><div className="step-info"><span className={`step-bubble ${selectedBrand ? 'active' : ''}`}>2</span><div><strong>Аналоги и предложения</strong><span>Цены и остатки на складах</span></div></div></div>

      <section className="search-card"><div className="card-top"><div><h2>Поиск по артикулу</h2><p>Поиск запускается автоматически после ввода номера</p></div></div>
        <label htmlFor="part-number" className="field-label">Артикул запчасти</label>
        <div className="search-input-wrap"><Icon name="search" size={22} /><input id="part-number" type="text" autoComplete="off" spellCheck="false" placeholder="Например, 7160500039S" value={article} onChange={e => dispatch(articleChanged(e.target.value))} />{article && <button type="button" aria-label="Очистить артикул" onClick={clearArticle}><Icon name="clear" size={18} /></button>}</div>
        <div className="input-tip">Регистр букв и специальные символы в артикуле поддерживаются</div>
      </section>

      {trimmed && <section className="content-card"><div className="section-header"><div><div className="section-overline">ШАГ 01</div><h2>Выберите производителя</h2><p>Бренды, найденные для артикула <strong>{trimmed}</strong></p></div>{brandsStatus === 'success' && brands.length > 0 && <span className="count-pill">{brands.length} бренда(ов)</span>}</div>
        {brandsStatus === 'loading' || brandsStatus === 'idle' ? <Spinner label="Ищем производителей…" /> : brandsStatus === 'error' ? <ErrorBox message={brandsError} onRetry={() => dispatch(fetchBrands(trimmed))} /> : brands.length === 0 ? <Empty title="Производители не найдены" text="Проверьте артикул или попробуйте другой номер детали." /> : <BrandList brands={brands} selectedBrand={selectedBrand} onSelect={chooseBrand} />}
      </section>}

      {selectedBrand && <section className="content-card offers-card"><div className="section-header"><div><div className="section-overline">ШАГ 02</div><h2>Предложения и аналоги</h2><p><strong>{selectedBrand}</strong> · артикул <strong>{trimmed}</strong></p></div><div className="finished-mark"><Icon name="check" size={15} /> Производитель выбран</div></div>
        {offersStatus === 'loading' || offersStatus === 'idle' ? <Spinner label="Загружаем складские предложения…" /> : offersStatus === 'error' ? <ErrorBox message={offersError} onRetry={() => dispatch(fetchOffers({ number: trimmed, brand: selectedBrand }))} /> : offers.length === 0 ? <Empty title="Предложения не найдены" text="Для выбранного производителя нет предложений и аналогов." /> : <OffersTable offers={offers} selectedBrand={selectedBrand} article={article} />}
      </section>}

      {!trimmed && <div className="start-hint"><div className="start-illustration"><Icon name="boxes" size={36} /></div><h3>Начните с артикула</h3><p>Мы найдём производителей, а затем покажем складские предложения и аналоги.</p><span>1 · Введите артикул &nbsp;&nbsp; → &nbsp;&nbsp; 2 · Выберите бренд &nbsp;&nbsp; → &nbsp;&nbsp; 3 · Сравните предложения</span></div>}
    </main>
    <footer className="site-footer"><div className="container-xl d-flex justify-content-between flex-wrap gap-2"><span>FAVORIT PARTS · Тестовое приложение</span><span>React · Redux Toolkit · REST API</span></div></footer>
  </div>;
}
