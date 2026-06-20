import { useEffect, useState } from 'react';
import { ArrowLeft, Minus, Plus, ShoppingCart, Check, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import { supabase, type Product } from '../lib/supabase';
import { useCart } from '../lib/cart';
import { useRouter } from '../lib/router';
import { formatCurrency } from '../lib/format';
import { ErrorState, LoadingScreen } from '../components/ui';

export function ProductDetailPage({ id }: { id: number }) {
  const { navigate } = useRouter();
  const { add } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError(error.message);
        else setProduct((data as Product) ?? null);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const outOfStock = (product?.stock ?? 0) <= 0;

  const handleAdd = () => {
    if (!product || outOfStock) return;
    add(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  if (loading) return <LoadingScreen label="Loading product…" />;
  if (error) return <ErrorState message={error} onRetry={() => location.reload()} />;
  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <ErrorState message="This product could not be found." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <button
        onClick={() => navigate({ name: 'store' })}
        className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900 transition-colors mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to shop
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        <div className="relative aspect-square rounded-2xl overflow-hidden bg-neutral-100">
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full grid place-items-center text-neutral-300">
              <ShoppingCart className="h-12 w-12" />
            </div>
          )}
          {product.category && (
            <span className="absolute top-4 left-4 badge bg-white/90 backdrop-blur text-neutral-700 shadow-sm">
              {product.category}
            </span>
          )}
        </div>

        <div className="flex flex-col">
          {product.category && (
            <span className="text-xs font-medium uppercase tracking-[0.15em] text-neutral-400">
              {product.category}
            </span>
          )}
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-neutral-900">
            {product.name}
          </h1>
          <p className="mt-4 text-2xl font-display font-semibold text-neutral-900">
            {formatCurrency(product.price)}
          </p>
          <p className="mt-4 text-neutral-600 leading-relaxed">{product.description}</p>

          <div className="mt-6 flex items-center gap-2 text-sm">
            {outOfStock ? (
              <span className="badge bg-red-50 text-red-700">Sold out</span>
            ) : product.stock <= 10 ? (
              <span className="badge bg-amber-50 text-amber-700">Only {product.stock} left</span>
            ) : (
              <span className="badge bg-emerald-50 text-emerald-700">In stock</span>
            )}
          </div>

          <div className="mt-6 flex items-center gap-4">
            <div className="flex items-center border border-neutral-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="grid place-items-center h-11 w-11 text-neutral-500 hover:bg-neutral-100 disabled:opacity-40 transition-colors"
                disabled={qty <= 1}
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(product.stock || 99, q + 1))}
                className="grid place-items-center h-11 w-11 text-neutral-500 hover:bg-neutral-100 disabled:opacity-40 transition-colors"
                disabled={outOfStock || qty >= (product.stock || 1)}
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button
              onClick={handleAdd}
              disabled={outOfStock}
              className="btn-primary flex-1 h-11"
            >
              {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
              {added ? 'Added to cart' : 'Add to cart'}
            </button>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-3 pt-6 border-t border-neutral-100">
            <Feature icon={<Truck className="h-4 w-4" />} label="Free shipping over $75" />
            <Feature icon={<RefreshCw className="h-4 w-4" />} label="30-day returns" />
            <Feature icon={<ShieldCheck className="h-4 w-4" />} label="2-year warranty" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Feature({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 text-center px-1">
      <div className="grid place-items-center h-9 w-9 rounded-xl bg-neutral-100 text-neutral-600">
        {icon}
      </div>
      <span className="text-[11px] leading-tight text-neutral-500">{label}</span>
    </div>
  );
}
