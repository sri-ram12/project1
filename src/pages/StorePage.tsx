import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Sparkles, ShoppingCart } from 'lucide-react';
import { supabase, type Product } from '../lib/supabase';
import { ProductCard } from '../components/ProductCard';
import { EmptyState, ErrorState, LoadingScreen } from '../components/ui';

export function StorePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');

  const load = async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    setProducts((data ?? []) as Product[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean) as string[]);
    return ['all', ...Array.from(set).sort()];
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = category === 'all' || p.category === category;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [products, query, category]);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-neutral-200 bg-gradient-to-b from-neutral-100 to-neutral-50">
        <div className="absolute inset-0 opacity-60 pointer-events-none"
          style={{
            background:
              'radial-gradient(60rem 20rem at 80% -10%, rgba(120,140,255,0.15), transparent 70%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="max-w-2xl animate-fade-in-up">
            <span className="inline-flex items-center gap-1.5 badge bg-white text-neutral-700 shadow-sm border border-neutral-200">
              <Sparkles className="h-3 w-3" />
              New season, new essentials
            </span>
            <h1 className="mt-4 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-neutral-900">
              Beautifully made everyday essentials.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-neutral-600 max-w-xl">
              Curated audio, home, and lifestyle goods — designed to last and built to feel good.
              Free shipping over $75.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products…"
              className="input pl-9"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mb-1">
            <SlidersHorizontal className="h-4 w-4 text-neutral-400 shrink-0" />
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors capitalize ${
                  category === c
                    ? 'bg-neutral-900 text-white'
                    : 'bg-white text-neutral-600 border border-neutral-200 hover:border-neutral-300'
                }`}
              >
                {c === 'all' ? 'All' : c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingScreen label="Loading products…" />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ShoppingCart className="h-6 w-6" />}
            title="No products found"
            description={query ? `Nothing matches "${query}".` : 'Try a different category.'}
          />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
