import { useState } from 'react';
import { ArrowLeft, Check, Lock, ShoppingBag } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useCart } from '../lib/cart';
import { useAuth } from '../lib/auth';
import { useRouter } from '../lib/router';
import { formatCurrency } from '../lib/format';
import { EmptyState } from '../components/ui';

export function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const { user } = useAuth();
  const { navigate } = useRouter();
  const [shippingAddress, setShippingAddress] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ orderId: number } | null>(null);

  const shipping = subtotal > 75 || subtotal === 0 ? 0 : 6.95;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  const place = async () => {
    setError(null);
    if (!user) {
      navigate({ name: 'login' });
      return;
    }
    if (shippingAddress.trim().length < 8) {
      setError('Please enter a complete shipping address.');
      return;
    }
    setPlacing(true);
    const itemsJson = items.map((i) => ({
      product_id: i.product.id,
      quantity: i.quantity,
    }));

    const { data: sessionData } = await supabase.auth.getSession();
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/place-order`;
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionData.session?.access_token ?? ''}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
      },
      body: JSON.stringify({ shipping_address: shippingAddress.trim(), items: itemsJson }),
    });

    if (!res.ok) {
      let msg = `Checkout failed (${res.status})`;
      try {
        const errBody = await res.json();
        if (errBody?.error) msg = errBody.error;
      } catch {
        // non-JSON error body
      }
      setError(msg);
      setPlacing(false);
      return;
    }
    const body = await res.json();
    if (!body?.order_id) {
      setError('Unexpected response from checkout.');
      setPlacing(false);
      return;
    }
    const orderId = body.order_id as number;
    clear();
    setSuccess({ orderId });
    setPlacing(false);
  };

  if (success) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-20">
        <div className="card p-8 text-center animate-scale-in">
          <div className="mx-auto grid place-items-center h-16 w-16 rounded-full bg-emerald-50 text-emerald-600">
            <Check className="h-7 w-7" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold text-neutral-900">
            Order confirmed
          </h1>
          <p className="mt-2 text-neutral-600">
            Thank you! Your order <span className="font-semibold text-neutral-900">#{success.orderId}</span> has been placed.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <button onClick={() => navigate({ name: 'orders' })} className="btn-primary">
              View my orders
            </button>
            <button onClick={() => navigate({ name: 'store' })} className="btn-secondary">
              Continue shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-16">
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="Nothing to check out"
          description="Your cart is empty — add some products first."
          action={<button onClick={() => navigate({ name: 'store' })} className="btn-primary">Back to shop</button>}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
      <button
        onClick={() => navigate({ name: 'cart' })}
        className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900 transition-colors mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to cart
      </button>

      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-neutral-900 mb-6">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2 space-y-6">
          {!user && (
            <div className="card p-5 flex items-center justify-between gap-4 border-amber-200 bg-amber-50/60">
              <p className="text-sm text-amber-900">
                You need an account to place an order.
              </p>
              <button onClick={() => navigate({ name: 'login' })} className="btn-primary !py-2">
                Sign in
              </button>
            </div>
          )}

          <section className="card p-6">
            <h2 className="font-display font-semibold text-lg text-neutral-900 mb-4">
              Shipping address
            </h2>
            <textarea
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              rows={5}
              placeholder="Full name, street address, city, state, ZIP"
              className="input resize-none"
            />
          </section>

          <section className="card p-6">
            <h2 className="font-display font-semibold text-lg text-neutral-900 mb-4">Payment</h2>
            <div className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-400">
              <Lock className="h-5 w-5 mx-auto mb-2 text-neutral-300" />
              This is a demo store. No real payment will be charged — your order will be marked as "paid" automatically.
            </div>
          </section>
        </div>

        <div>
          <div className="card p-6 sticky top-20">
            <h2 className="font-display font-semibold text-lg text-neutral-900 mb-4">Order summary</h2>
            <ul className="space-y-3 text-sm max-h-60 overflow-y-auto -mr-2 pr-2">
              {items.map(({ product, quantity }) => (
                <li key={product.id} className="flex gap-3 items-center">
                  <div className="h-12 w-12 rounded-lg overflow-hidden bg-neutral-100 shrink-0">
                    {product.image_url && (
                      <img src={product.image_url} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-neutral-900 line-clamp-1">{product.name}</p>
                    <p className="text-neutral-500 text-xs">Qty {quantity}</p>
                  </div>
                  <span className="text-neutral-900 font-medium">
                    {formatCurrency(product.price * quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-5 pt-4 border-t border-neutral-100 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-500">Subtotal</dt><dd className="text-neutral-900">{formatCurrency(subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Shipping</dt><dd className="text-neutral-900">{shipping === 0 ? 'Free' : formatCurrency(shipping)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Tax</dt><dd className="text-neutral-900">{formatCurrency(tax)}</dd></div>
              <div className="flex justify-between pt-2 border-t border-neutral-100">
                <dt className="font-semibold text-neutral-900">Total</dt>
                <dd className="font-display font-semibold text-neutral-900">{formatCurrency(total)}</dd>
              </div>
            </dl>

            {error && (
              <p className="mt-4 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
            )}

            <button
              onClick={place}
              disabled={placing || !user}
              className="btn-primary w-full mt-5"
            >
              {placing ? 'Placing order…' : `Place order · ${formatCurrency(total)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
