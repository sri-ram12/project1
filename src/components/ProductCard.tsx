import { ShoppingCart, Check } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '../lib/supabase';
import { useCart } from '../lib/cart';
import { useRouter } from '../lib/router';
import { formatCurrency } from '../lib/format';

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const { navigate } = useRouter();
  const [added, setAdded] = useState(false);
  const outOfStock = product.stock <= 0;

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock) return;
    add(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1300);
  };

  return (
    <div
      onClick={() => navigate({ name: 'product', id: product.id })}
      className="group card overflow-hidden cursor-pointer hover:shadow-lg hover:border-neutral-300 transition-all duration-300"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-neutral-100">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="h-full w-full grid place-items-center text-neutral-300">
            <ShoppingCart className="h-10 w-10" />
          </div>
        )}
        {product.category && (
          <span className="absolute top-3 left-3 badge bg-white/90 backdrop-blur text-neutral-700 shadow-sm">
            {product.category}
          </span>
        )}
        {outOfStock && (
          <span className="absolute top-3 right-3 badge bg-neutral-900 text-white">
            Sold out
          </span>
        )}
      </div>

      <div className="p-4">
        <h3 className="font-medium text-sm text-neutral-900 line-clamp-1">{product.name}</h3>
        <p className="mt-1 text-xs text-neutral-500 line-clamp-2 min-h-[2rem]">
          {product.description}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <span className="font-display font-semibold text-base text-neutral-900">
            {formatCurrency(product.price)}
          </span>
          <button
            onClick={handleAdd}
            disabled={outOfStock}
            className="grid place-items-center h-9 w-9 rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 disabled:bg-neutral-200 disabled:text-neutral-400 transition-all active:scale-95"
            aria-label={`Add ${product.name} to cart`}
          >
            {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
