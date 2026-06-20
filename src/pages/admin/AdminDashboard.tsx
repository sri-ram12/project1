import { useEffect, useState } from 'react';
import { Package, Receipt, ShoppingBag, TrendingUp, DollarSign } from 'lucide-react';
import { supabase, type Order, type Product } from '../../lib/supabase';
import { useRouter } from '../../lib/router';
import { formatCurrency, formatDate } from '../../lib/format';
import { ErrorState, LoadingScreen } from '../../components/ui';

interface Stats {
  productCount: number;
  orderCount: number;
  revenue: number;
  pendingOrders: number;
}

export function AdminDashboard() {
  const { navigate } = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const [{ data: orders, error: oErr }, { data: products, error: pErr }] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(5),
      supabase.from('products').select('*').order('stock', { ascending: true }).limit(5),
    ]);
    if (oErr || pErr) {
      setError((oErr ?? pErr)!.message);
      setLoading(false);
      return;
    }
    const orderList = (orders ?? []) as Order[];
    const productList = (products ?? []) as Product[];
    setRecentOrders(orderList);
    setLowStock(productList.filter((p) => p.stock <= 10));

    const { count: productCount } = await supabase
      .from('products')
      .select('*', { count: 'exact', head: true });
    const { data: allOrders } = await supabase.from('orders').select('total, status');

    const orderRows = (allOrders ?? []) as { total: number; status: string }[];
    const revenue = orderRows
      .filter((o) => o.status !== 'cancelled')
      .reduce((s, o) => s + Number(o.total), 0);
    const pending = orderRows.filter(
      (o) => o.status === 'pending' || o.status === 'paid',
    ).length;

    setStats({
      productCount: productCount ?? 0,
      orderCount: orderRows.length,
      revenue,
      pendingOrders: pending,
    });
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingScreen label="Loading dashboard…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const cards = [
    { label: 'Total revenue', value: formatCurrency(stats?.revenue ?? 0), icon: DollarSign, accent: 'text-emerald-600 bg-emerald-50' },
    { label: 'Orders', value: String(stats?.orderCount ?? 0), icon: Receipt, accent: 'text-blue-600 bg-blue-50' },
    { label: 'Products', value: String(stats?.productCount ?? 0), icon: Package, accent: 'text-neutral-700 bg-neutral-100' },
    { label: 'Pending fulfillment', value: String(stats?.pendingOrders ?? 0), icon: TrendingUp, accent: 'text-amber-600 bg-amber-50' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-neutral-900">Dashboard</h1>
          <p className="text-sm text-neutral-500 mt-1">An overview of your store.</p>
        </div>
        <button onClick={() => navigate({ name: 'admin-products' })} className="btn-primary">
          Manage products
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="card p-5">
              <div className={`grid place-items-center h-10 w-10 rounded-xl ${c.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-4 text-sm text-neutral-500">{c.label}</p>
              <p className="font-display text-2xl font-semibold text-neutral-900">{c.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-lg text-neutral-900">Recent orders</h2>
            <button onClick={() => navigate({ name: 'admin-orders' })} className="text-sm text-neutral-500 hover:text-neutral-900">
              View all
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-neutral-500 py-6 text-center">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {recentOrders.map((o) => (
                <li key={o.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium text-neutral-900">Order #{o.id}</p>
                    <p className="text-xs text-neutral-500">{formatDate(o.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="badge capitalize bg-neutral-100 text-neutral-700">{o.status}</span>
                    <span className="font-medium text-neutral-900">{formatCurrency(o.total)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-lg text-neutral-900">Low stock</h2>
            <ShoppingBag className="h-4 w-4 text-neutral-300" />
          </div>
          {lowStock.length === 0 ? (
            <p className="text-sm text-neutral-500 py-6 text-center">All products are well stocked.</p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-3 text-sm">
                  <span className="text-neutral-900 line-clamp-1">{p.name}</span>
                  <span className={`badge ${p.stock === 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                    {p.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
