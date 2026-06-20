import { ShieldCheck, Lock } from 'lucide-react';
import { AuthProvider, useAuth } from './lib/auth';
import { CartProvider } from './lib/cart';
import { RouterProvider, useRouter } from './lib/router';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { LoadingScreen } from './components/ui';
import { StorePage } from './pages/StorePage';

import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrdersPage } from './pages/OrdersPage';
import { AuthPage } from './pages/AuthPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';


function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { navigate } = useRouter();
  if (loading) return <LoadingScreen label="Loading…" />;
  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-20">
        <div className="card p-8 text-center">
          <div className="mx-auto grid place-items-center h-14 w-14 rounded-2xl bg-neutral-100 text-neutral-400">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-neutral-900">
            Please sign in
          </h2>
          <p className="mt-2 text-sm text-neutral-500">
            You need an account to view this page.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <button onClick={() => navigate({ name: 'login' })} className="btn-primary">
              Sign in
            </button>
            <button onClick={() => navigate({ name: 'signup' })} className="btn-secondary">
              Sign up
            </button>
          </div>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();
  const { navigate } = useRouter();
  if (loading) return <LoadingScreen label="Loading…" />;
  if (!user) {
    navigate({ name: 'login' });
    return null;
  }
  if (profile?.role !== 'admin') {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-20">
        <div className="card p-8 text-center">
          <div className="mx-auto grid place-items-center h-14 w-14 rounded-2xl bg-red-50 text-red-500">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-neutral-900">
            Admin access required
          </h2>
          <p className="mt-2 text-sm text-neutral-500">
            Your account doesn't have admin permissions.
          </p>
          <button onClick={() => navigate({ name: 'store' })} className="btn-secondary mt-6">
            Back to shop
          </button>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

function AdminLayout() {
  const { route, navigate } = useRouter();
  const tabs = [
    { label: 'Dashboard', route: { name: 'admin' as const }, active: route.name === 'admin' },
    { label: 'Products', route: { name: 'admin-products' as const }, active: route.name === 'admin-products' },
    { label: 'Orders', route: { name: 'admin-orders' as const }, active: route.name === 'admin-orders' },
  ];
  return (
    <div>
      <div className="border-b border-neutral-200 bg-white sticky top-16 z-30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-1 -mb-px overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.label}
                onClick={() => navigate(t.route)}
                className={`px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  t.active
                    ? 'border-neutral-900 text-neutral-900'
                    : 'border-transparent text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}

function Routes() {
  const { route } = useRouter();

  const renderRoute = () => {
    switch (route.name) {
      case 'store':
        return <StorePage />;
      case 'product':
        return <ProductDetailPage id={route.id} />;
      case 'cart':
        return <CartPage />;
      case 'checkout':
        return (
          <AuthGuard>
            <CheckoutPage />
          </AuthGuard>
        );
      case 'orders':
        return (
          <AuthGuard>
            <OrdersPage />
          </AuthGuard>
        );
      case 'login':
        return <AuthPage mode="login" />;
      case 'signup':
        return <AuthPage mode="signup" />;
      case 'admin':
        return (
          <AdminGuard>
            <AdminLayout />
            <AdminDashboard />
          </AdminGuard>
        );
      case 'admin-products':
        return (
          <AdminGuard>
            <AdminLayout />
            <AdminProductsPage />
          </AdminGuard>
        );
      case 'admin-orders':
        return (
          <AdminGuard>
            <AdminLayout />
            <AdminOrdersPage />
          </AdminGuard>
        );
      default:
        return <StorePage />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 animate-fade-in">{renderRoute()}</main>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <CartProvider>
          <Routes />
        </CartProvider>
      </AuthProvider>
    </RouterProvider>
  );
}

export default App;
