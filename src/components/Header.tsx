import { useState } from 'react';
import { ShoppingBag, ShoppingCart, User as UserIcon, LogOut, Shield, Package, Receipt, Menu, X } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';
import { useRouter, type Route } from '../lib/router';

const NAV: { label: string; route: Route; icon: typeof ShoppingBag }[] = [
  { label: 'Shop', route: { name: 'store' }, icon: ShoppingBag },
  { label: 'Orders', route: { name: 'orders' }, icon: Receipt },
];

export function Header() {
  const { user, profile, signOut } = useAuth();
  const { count } = useCart();
  const { route, navigate } = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const go = (r: Route) => {
    navigate(r);
    setMenuOpen(false);
  };

  const isActive = (r: Route) => JSON.stringify(r) === JSON.stringify(route);

  return (
    <header className="sticky top-0 z-40 bg-neutral-50/80 backdrop-blur-xl border-b border-neutral-200/70">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <button
            onClick={() => go({ name: 'store' })}
            className="flex items-center gap-2.5 group"
          >
            <div className="grid place-items-center h-9 w-9 rounded-xl bg-neutral-900 text-white group-hover:scale-105 transition-transform">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div className="flex flex-col leading-none text-left">
              <span className="font-display font-semibold text-[15px] text-neutral-900">Loom</span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-neutral-400">Store</span>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((item) => (
              <button
                key={item.label}
                onClick={() => go(item.route)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(item.route)
                    ? 'text-neutral-900 bg-neutral-100'
                    : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100/60'
                }`}
              >
                {item.label}
              </button>
            ))}
            {profile?.role === 'admin' && (
              <button
                onClick={() => go({ name: 'admin' })}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  route.name.startsWith('admin')
                    ? 'text-neutral-900 bg-neutral-100'
                    : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100/60'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                Admin
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => go({ name: 'cart' })}
              className="relative grid place-items-center h-10 w-10 rounded-xl text-neutral-700 hover:bg-neutral-100 transition-colors"
              aria-label="Cart"
            >
              <ShoppingCart className="h-5 w-5" />
              {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 grid place-items-center rounded-full bg-neutral-900 text-white text-[10px] font-bold animate-scale-in">
                  {count}
                </span>
              )}
            </button>

            {user ? (
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  onClick={() => signOut()}
                  className="btn-secondary !py-2 !px-3"
                  title={`Signed in as ${user.email}`}
                >
                  <UserIcon className="h-4 w-4" />
                  <span className="text-xs max-w-[120px] truncate">{user.email}</span>
                  <LogOut className="h-3.5 w-3.5 ml-1 text-neutral-400" />
                </button>
              </div>
            ) : (
              <button onClick={() => go({ name: 'login' })} className="btn-primary !py-2 !px-4 hidden sm:inline-flex">
                Sign in
              </button>
            )}

            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="md:hidden grid place-items-center h-10 w-10 rounded-xl text-neutral-700 hover:bg-neutral-100 transition-colors"
              aria-label="Menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-neutral-200 bg-white animate-fade-in">
          <nav className="px-4 py-3 flex flex-col gap-1">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={() => go(item.route)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-700 hover:bg-neutral-100"
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
            {profile?.role === 'admin' && (
              <button
                onClick={() => go({ name: 'admin' })}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-700 hover:bg-neutral-100"
              >
                <Shield className="h-4 w-4" />
                Admin
              </button>
            )}
            <div className="pt-2 mt-1 border-t border-neutral-100">
              {user ? (
                <button onClick={() => { signOut(); setMenuOpen(false); }} className="w-full btn-secondary">
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              ) : (
                <div className="flex gap-2">
                  <button onClick={() => go({ name: 'login' })} className="flex-1 btn-primary">Sign in</button>
                  <button onClick={() => go({ name: 'signup' })} className="flex-1 btn-secondary">Sign up</button>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

export { Package };
