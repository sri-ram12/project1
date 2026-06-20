import { Trash2, Minus, Plus, ArrowRight, ShoppingCart } from 'lucide-react';
import { useCart } from '../lib/cart';
import { useRouter } from '../lib/router';
import { formatCurrency } from '../lib/format';
import { EmptyState } from '../components/ui';

export function CartPage() {
  const { items, subtotal, count, setQuantity, remove } = useCart();
  const { navigate } = useRouter();

  const shipping = subtotal > 75 || subtotal === 0 ? 0 : 6.95;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16">
        <EmptyState
          icon={<ShoppingCart className="h-6 w-6" />}
          title="Your cart is empty"
          description="Browse the catalog and add a few essentials to get started."
          action={
            <button onClick={() => navigate({ name: 'store' })} className="btn-primary">
              Continue shopping
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-neutral-900 mb-6">
        Your cart <span className="text-neutral-400 text-lg font-normal">({count} items)</span>
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2 space-y-3">
          {items.map(({ product, quantity }) => (
            <div key={product.id} className="card p-4 flex gap-4 items-center">
              <button
                onClick={() => navigate({ name: 'product', id: product.id })}
                className="shrink-0 h-20 w-20 rounded-xl overflow-hidden bg-neutral-100"
              >
                {product.image_url ? (
                  <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
                ) : null}
              </button>

              <div className="flex-1 min-w-0">
                <button
                  onClick={() => navigate({ name: 'product', id: product.id })}
                  className="font-medium text-sm text-neutral-900 hover:text-neutral-600 transition-colors line-clamp-1 text-left"
                >
                  {product.name}
                </button>
                <p className="mt-0.5 text-xs text-neutral-500 line-clamp-1">{product.category}</p>
                <p className="mt-1 text-sm font-semibold text-neutral-900">
                  {formatCurrency(product.price)}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center border border-neutral-200 rounded-lg overflow-hidden">
                  <button
                    onClick={() => setQuantity(product.id, quantity - 1)}
                    className="grid place-items-center h-8 w-8 text-neutral-500 hover:bg-neutral-100"
                    aria-label="Decrease"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-xs font-semibold">{quantity}</span>
                  <button
                    onClick={() => setQuantity(product.id, quantity + 1)}
                    disabled={quantity >= (product.stock || 99)}
                    className="grid place-items-center h-8 w-8 text-neutral-500 hover:bg-neutral-100 disabled:opacity-40"
                    aria-label="Increase"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  onClick={() => remove(product.id)}
                  className="text-neutral-400 hover:text-red-600 transition-colors"
                  aria-label="Remove"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-20">
            <h2 className="font-display font-semibold text-lg text-neutral-900">Summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <Row label="Subtotal" value={formatCurrency(subtotal)} />
              <Row label="Shipping" value={shipping === 0 ? 'Free' : formatCurrency(shipping)} />
              <Row label="Tax (8%)" value={formatCurrency(tax)} />
              <div className="pt-3 border-t border-neutral-100">
                <Row
                  label={<span className="font-semibold text-base text-neutral-900">Total</span>}
                  value={<span className="font-display font-semibold text-base text-neutral-900">{formatCurrency(total)}</span>}
                />
              </div>
            </dl>
            <button onClick={() => navigate({ name: 'checkout' })} className="btn-primary w-full mt-6">
              Checkout
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => navigate({ name: 'store' })}
              className="btn-ghost w-full mt-2"
            >
              Continue shopping
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-neutral-500">{label}</dt>
      <dd className="text-neutral-900">{value}</dd>
    </div>
  );
}
