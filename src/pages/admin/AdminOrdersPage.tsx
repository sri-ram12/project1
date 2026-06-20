import { useEffect, useState } from 'react';
import { Search, Receipt, ChevronDown } from 'lucide-react';
import { supabase, type Order, type OrderStatus } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { formatCurrency, formatDate, ORDER_STATUSES } from '../../lib/format';
import { ErrorState, LoadingScreen } from '../../components/ui';

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-neutral-100 text-neutral-700',
  paid: 'bg-blue-50 text-blue-700',
  shipped: 'bg-violet-50 text-violet-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-700',
};

export function AdminOrdersPage() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [updating, setUpdating] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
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
    if (profile?.role === 'admin') load();
  }, [profile?.id]);

  const updateStatus = async (orderId: number, status: OrderStatus) => {
    setUpdating(orderId);
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    setUpdating(null);
    if (error) {
      setError(error.message);
      return;
    }
    setOrders((cur) =>
      cur.map((o) => (o.id === orderId ? { ...o, status } : o)),
    );
  };

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      String(o.id).includes(q) ||
      o.shipping_address.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  if (loading) return <LoadingScreen label="Loading orders…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-neutral-900">
            Orders
          </h1>
          <p className="text-sm text-neutral-500 mt-1">{orders.length} total orders</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by order ID or address…"
            className="input pl-9"
          />
        </div>
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input appearance-none pr-9 capitalize min-w-[150px]"
          >
            <option value="all">All statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s} className="capitalize">
                {s}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 pointer-events-none" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card py-12 text-center text-neutral-500">
          <Receipt className="h-8 w-8 mx-auto mb-2 text-neutral-300" />
          <p className="text-sm">No orders match your filters.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => (
            <div key={order.id} className="card overflow-hidden animate-fade-in-up">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-neutral-50 border-b border-neutral-100">
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <p className="text-xs text-neutral-500 uppercase tracking-wide">Order</p>
                    <p className="font-semibold text-neutral-900">#{order.id}</p>
                  </div>
                  <div className="hidden sm:block h-8 w-px bg-neutral-200" />
                  <div>
                    <p className="text-xs text-neutral-500 uppercase tracking-wide">Placed</p>
                    <p className="text-sm text-neutral-900">{formatDate(order.created_at)}</p>
                  </div>
                  <div className="hidden lg:block">
                    <p className="text-xs text-neutral-500 uppercase tracking-wide">Ship to</p>
                    <p className="text-sm text-neutral-700 line-clamp-1 max-w-[200px]">
                      {order.shipping_address}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className={`badge capitalize ${STATUS_STYLES[order.status]}`}>
                    {order.status}
                  </span>
                  <span className="font-display font-semibold text-neutral-900">
                    {formatCurrency(order.total)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 px-5 py-4">
                <ul className="lg:col-span-3 divide-y divide-neutral-100">
                  {order.order_items?.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm">
                      <div className="flex-1 min-w-0">
                        <p className="text-neutral-900 line-clamp-1">{item.name}</p>
                        <p className="text-xs text-neutral-500">Qty {item.quantity} · {formatCurrency(item.price)}</p>
                      </div>
                      <span className="text-neutral-900 font-medium">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="lg:col-span-2 lg:border-l lg:border-neutral-100 lg:pl-4">
                  <label className="block text-xs font-medium uppercase tracking-wide text-neutral-500 mb-2">
                    Update status
                  </label>
                  <div className="relative">
                    <select
                      value={order.status}
                      onChange={(e) => updateStatus(order.id, e.target.value as OrderStatus)}
                      disabled={updating === order.id}
                      className="input appearance-none pr-9 capitalize text-sm"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s} className="capitalize">
                          {s}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 pointer-events-none" />
                  </div>
                  <p className="mt-2 text-xs text-neutral-400">
                    {updating === order.id ? 'Saving…' : 'Changes apply instantly.'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
