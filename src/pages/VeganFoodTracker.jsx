import { useState, useMemo } from 'react';
import {
  Search,
  Leaf,
  MapPin,
  TrendingDown,
  ShoppingCart,
  Star,
  ChevronDown,
  ChevronUp,
  Filter,
  Tag,
} from 'lucide-react';
import {
  STORES,
  CATEGORIES,
  veganFoodItems,
  getBestPrice,
  getStorePrices,
} from '../data/veganFoodData';

const SORT_OPTIONS = [
  { value: 'best_price_asc', label: 'Best Price (Low → High)' },
  { value: 'best_price_desc', label: 'Best Price (High → Low)' },
  { value: 'name_asc', label: 'Name (A → Z)' },
  { value: 'savings_desc', label: 'Biggest Savings' },
];

function StoreTag({ storeId, price, isBest }) {
  const store = STORES.find((s) => s.id === storeId);
  if (!store) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${
        isBest
          ? 'bg-green-100 border-green-400 text-green-800'
          : 'bg-gray-100 border-gray-300 text-gray-600'
      }`}
    >
      {isBest && <Star className="w-3 h-3 text-green-600 fill-green-600" />}
      {store.name} — ${price.toFixed(2)}
    </span>
  );
}

function SavingsBadge({ min, max }) {
  const savings = max - min;
  if (savings < 0.25) return null;
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">
      <TrendingDown className="w-3 h-3" />
      Save up to ${savings.toFixed(2)}
    </span>
  );
}

function FoodCard({ item }) {
  const [expanded, setExpanded] = useState(false);
  const storePrices = getStorePrices(item);
  const [bestStoreId, bestPrice] = getBestPrice(item);
  const maxPrice = Math.max(...storePrices.map(([, p]) => p));

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-gray-900 text-sm leading-tight">{item.name}</h3>
              {item.isOrganic && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-xs bg-green-50 text-green-700 border border-green-200">
                  <Leaf className="w-3 h-3" /> Organic
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">{item.unit}</p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xl font-bold text-green-700">${bestPrice.toFixed(2)}</div>
            <div className="text-xs text-gray-500">best price</div>
          </div>
        </div>

        {/* Best store + savings */}
        <div className="flex items-center gap-2 flex-wrap mb-3">
          <StoreTag storeId={bestStoreId} price={bestPrice} isBest />
          <SavingsBadge min={bestPrice} max={maxPrice} />
        </div>

        {/* Category tag */}
        <div className="flex items-center gap-1 mb-3">
          <span className="px-2 py-0.5 rounded-full text-xs bg-violet-50 text-violet-700 border border-violet-200">
            {item.category}
          </span>
        </div>

        {/* Expand toggle */}
        <button
          onClick={() => setExpanded((e) => !e)}
          className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
        >
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {expanded ? 'Hide' : 'Compare'} all {storePrices.length} stores
        </button>
      </div>

      {/* Expanded price comparison */}
      {expanded && (
        <div className="border-t border-gray-100 px-4 pb-4 pt-3">
          <p className="text-xs text-gray-500 mb-2 font-medium uppercase tracking-wide">Price Comparison</p>
          <div className="space-y-2">
            {storePrices.map(([storeId, price]) => {
              const store = STORES.find((s) => s.id === storeId);
              const isBest = storeId === bestStoreId;
              const barPct = (price / maxPrice) * 100;
              return (
                <div key={storeId} className={`flex items-center gap-2 ${isBest ? 'font-semibold' : ''}`}>
                  <div className="w-24 text-xs text-gray-700 shrink-0 truncate">
                    {isBest && <Star className="w-3 h-3 text-green-600 fill-green-600 inline mr-0.5" />}
                    {store?.name}
                  </div>
                  <div className="flex-1 bg-gray-100 rounded-full h-2">
                    <div
                      className="h-2 rounded-full"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: isBest ? '#16a34a' : store?.color || '#9ca3af',
                      }}
                    />
                  </div>
                  <div className={`text-xs w-12 text-right ${isBest ? 'text-green-700' : 'text-gray-600'}`}>
                    ${price.toFixed(2)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function BestDealsSection({ items }) {
  // Pick the single cheapest item per category (by best price)
  const deals = useMemo(() => {
    const byCategory = {};
    items.forEach((item) => {
      const [, price] = getBestPrice(item);
      if (!byCategory[item.category] || price < byCategory[item.category].price) {
        byCategory[item.category] = { item, price };
      }
    });
    return Object.values(byCategory).sort((a, b) => a.price - b.price);
  }, [items]);

  if (!deals.length) return null;

  return (
    <div className="mb-8">
      <h2 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
        <TrendingDown className="w-5 h-5 text-green-600" />
        Best Deal Per Category
      </h2>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {deals.map(({ item, price }) => {
          const [bestStoreId] = getBestPrice(item);
          const store = STORES.find((s) => s.id === bestStoreId);
          return (
            <div
              key={item.id}
              className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-3 shrink-0 w-44"
            >
              <p className="text-xs text-green-700 font-semibold uppercase tracking-wide mb-1">
                {item.category}
              </p>
              <p className="text-sm font-bold text-gray-800 leading-tight mb-0.5">{item.name}</p>
              <p className="text-xs text-gray-500 mb-2">{item.unit}</p>
              <p className="text-xl font-extrabold text-green-700">${price.toFixed(2)}</p>
              <p className="text-xs text-gray-500">@ {store?.name}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StoreFilterButton({ store, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
        active
          ? 'text-white border-transparent shadow-sm'
          : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
      }`}
      style={active ? { backgroundColor: store.color, borderColor: store.color } : {}}
    >
      {store.name}
    </button>
  );
}

export default function VeganFoodTracker() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStores, setSelectedStores] = useState([]);
  const [sortBy, setSortBy] = useState('best_price_asc');
  const [showOrganic, setShowOrganic] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const toggleStore = (storeId) => {
    setSelectedStores((prev) =>
      prev.includes(storeId) ? prev.filter((s) => s !== storeId) : [...prev, storeId]
    );
  };

  const filteredItems = useMemo(() => {
    let items = veganFoodItems;

    if (search.trim()) {
      const q = search.toLowerCase();
      items = items.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q) ||
          i.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    if (selectedCategory !== 'All') {
      items = items.filter((i) => i.category === selectedCategory);
    }

    if (showOrganic) {
      items = items.filter((i) => i.isOrganic);
    }

    // Filter: only show items available at selected stores
    if (selectedStores.length > 0) {
      items = items.filter((i) =>
        selectedStores.some((storeId) => i.prices[storeId] !== null)
      );
    }

    // Sort
    return [...items].sort((a, b) => {
      const [, priceA] = getBestPrice(a);
      const [, priceB] = getBestPrice(b);
      const maxA = Math.max(...Object.values(a.prices).filter((p) => p !== null));
      const maxB = Math.max(...Object.values(b.prices).filter((p) => p !== null));

      switch (sortBy) {
        case 'best_price_asc':
          return priceA - priceB;
        case 'best_price_desc':
          return priceB - priceA;
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'savings_desc':
          return (maxB - priceB) - (maxA - priceA);
        default:
          return 0;
      }
    });
  }, [search, selectedCategory, selectedStores, sortBy, showOrganic]);

  const totalItems = veganFoodItems.length;
  const avgBestPrice =
    filteredItems.reduce((sum, item) => sum + getBestPrice(item)[1], 0) / (filteredItems.length || 1);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-600 flex items-center justify-center shadow">
                <Leaf className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 leading-tight">VeganFind NJ</h1>
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <MapPin className="w-3 h-3" />
                  West Orange & nearby · {totalItems} items tracked
                </div>
              </div>
            </div>

            {/* Search */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search items, categories, tags…"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 bg-gray-50"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Store chips */}
        <div className="flex items-center gap-2 flex-wrap mb-4">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide mr-1">
            Stores:
          </span>
          {STORES.map((store) => (
            <StoreFilterButton
              key={store.id}
              store={store}
              active={selectedStores.includes(store.id)}
              onClick={() => toggleStore(store.id)}
            />
          ))}
          {selectedStores.length > 0 && (
            <button
              onClick={() => setSelectedStores([])}
              className="text-xs text-gray-400 hover:text-gray-600 underline"
            >
              Clear
            </button>
          )}
        </div>

        {/* Filter bar */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 shadow-sm">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Category */}
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-sm border border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-green-400 bg-gray-50"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-sm border border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-green-400 bg-gray-50"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Organic toggle */}
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showOrganic}
                onChange={(e) => setShowOrganic(e.target.checked)}
                className="rounded text-green-600 focus:ring-green-400"
              />
              <span className="text-sm text-gray-700 flex items-center gap-1">
                <Leaf className="w-3.5 h-3.5 text-green-600" /> Organic only
              </span>
            </label>

            {/* Results count */}
            <div className="ml-auto flex items-center gap-3">
              <span className="text-sm text-gray-500">
                <span className="font-semibold text-gray-800">{filteredItems.length}</span> items
              </span>
              {filteredItems.length > 0 && (
                <span className="text-sm text-gray-500">
                  Avg best price:{' '}
                  <span className="font-semibold text-green-700">${avgBestPrice.toFixed(2)}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Best deals strip */}
        <BestDealsSection items={filteredItems} />

        {/* Store legend */}
        <div className="mb-4 flex items-center gap-3 flex-wrap">
          <span className="text-xs text-gray-500 font-medium flex items-center gap-1">
            <ShoppingCart className="w-3.5 h-3.5" /> Store locations:
          </span>
          {STORES.map((s) => (
            <span key={s.id} className="text-xs text-gray-500 flex items-center gap-1">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              {s.name} · {s.address}
            </span>
          ))}
        </div>

        {/* Grid */}
        {filteredItems.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <Tag className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">No items match your filters</p>
            <p className="text-sm">Try adjusting your search or category</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredItems.map((item) => (
              <FoodCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {/* Footer note */}
        <div className="mt-10 text-center text-xs text-gray-400 pb-6">
          <p>Prices are approximate and may vary. Always verify at the store.</p>
          <p className="mt-1">
            Data covers ShopRite (West Orange), Stop &amp; Shop (West Orange), Whole Foods (Short Hills),
            Trader Joe's (Millburn) &amp; Walmart (Kearny) · Updated March 2026
          </p>
        </div>
      </main>
    </div>
  );
}
