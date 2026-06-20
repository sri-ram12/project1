import { useEffect, useState } from 'react';
import { Receipt, Package } from 'lucide-react';
import { supabase, type Order } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { useRouter } from '../lib/router';
import { formatCurrency, formatDate } from '../lib/format';
import { EmptyState, ErrorState, LoadingScreen } from '../components/ui';

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-neutral-100 text-neutral-700',
  paid: 'bg-blue-50 text-blue-700',
  shipped: 'bg-violet-50 text-violet-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-700',
};

export function OrdersPage() {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    setOrders((data ?? []) as Order[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-16">
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="Sign in to see your orders"
          description="Your order history will appear here once you're signed in."
          action={
            <div className="flex gap-2">
              <button onClick={() => navigate({ name: 'login' })} className="btn-primary">Sign in</button>
              <button onClick={() => navigate({ name: 'signup' })} className="btn-secondary">Sign up</button>
            </div>
          }
        />
      </div>
    );
  }

  if (loading) return <LoadingScreen label="Loading your orders…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  if (orders.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-16">
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="No orders yet"
          description="When you place an order it will show up here."
          action={<button onClick={() => navigate({ name: 'store' })} className="btn-primary">Start shopping</button>}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-neutral-900 mb-6">
        Your orders
      </h1>

      <div className="space-y-4">
        {orders.map((order) => (
          <div key={order.id} className="card overflow-hidden animate-fade-in-up">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-neutral-50 border-b border-neutral-100">
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-xs text-neutral-500 uppercase tracking-wide">Order</p>
                  <p className="font-semibold text-neutral-900">#{order.id}</p>
                </div>
                <div className="hidden sm:block h-8 w-px bg-neutral-200" />
                <div>
                  <p className="text-xs text-neutral-500 uppercase tracking-wide">Placed</p>
                  <p className="text-sm text-neutral-900">{formatDate(order.created_at)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`badge capitalize ${STATUS_STYLES[order.status] ?? STATUS_STYLES.pending}`}>
                  {order.status}
                </span>
                <span className="font-display font-semibold text-neutral-900">
                  {formatCurrency(order.total)}
                </span>
              </div>
            </div>

            <ul className="divide-y divide-neutral-100">
              {order.order_items?.map((item) => (
                <li key={item.id} className="flex items-center gap-4 px-5 py-3.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-900 line-clamp-1">{item.name}</p>
                    <p className="text-xs text-neutral-500">Qty {item.quantity}</p>
                  </div>
                  <span className="text-sm text-neutral-900">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            {order.shipping_address && (
              <div className="px-5 py-3 bg-neutral-50/50 border-t border-neutral-100 text-xs text-neutral-500">
                <span className="font-medium text-neutral-700">Shipping to:</span>{' '}
                <span className="whitespace-pre-line">{order.shipping_address}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
