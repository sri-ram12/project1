import { createContext, useContext, useEffect, useState } from 'react';

export type Route =
  | { name: 'store' }
  | { name: 'product'; id: number }
  | { name: 'cart' }
  | { name: 'checkout' }
  | { name: 'orders' }
  | { name: 'admin' }
  | { name: 'admin-products' }
  | { name: 'admin-orders' }
  | { name: 'login' }
  | { name: 'signup' };

function parseHash(): Route {
  const hash = window.location.hash.replace(/^#/, '');
  const parts = hash.split('/').filter(Boolean);
  if (parts.length === 0) return { name: 'store' };
  const [first, second] = parts;
  switch (first) {
    case 'product':
      return second ? { name: 'product', id: Number(second) } : { name: 'store' };
    case 'cart':
      return { name: 'cart' };
    case 'checkout':
      return { name: 'checkout' };
    case 'orders':
      return { name: 'orders' };
    case 'admin':
      if (second === 'products') return { name: 'admin-products' };
      if (second === 'orders') return { name: 'admin-orders' };
      return { name: 'admin' };
    case 'login':
      return { name: 'login' };
    case 'signup':
      return { name: 'signup' };
    default:
      return { name: 'store' };
  }
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'store':
      return '#/';
    case 'product':
      return `#/product/${route.id}`;
    case 'cart':
      return '#/cart';
    case 'checkout':
      return '#/checkout';
    case 'orders':
      return '#/orders';
    case 'admin':
      return '#/admin';
    case 'admin-products':
      return '#/admin/products';
    case 'admin-orders':
      return '#/admin/orders';
    case 'login':
      return '#/login';
    case 'signup':
      return '#/signup';
  }
}

function navigate(route: Route, replace = false) {
  const hash = routeToHash(route);
  if (replace) {
    history.replaceState(null, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = hash;
  }
}

interface RouterContextValue {
  route: Route;
  navigate: (route: Route) => void;
  navigateReplace: (route: Route) => void;
}

const RouterContext = createContext<RouterContextValue | undefined>(undefined);

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<Route>(parseHash());

  useEffect(() => {
    const handler = () => setRoute(parseHash());
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  const value: RouterContextValue = {
    route,
    navigate: (r) => navigate(r, false),
    navigateReplace: (r) => navigate(r, true),
  };

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used within RouterProvider');
  return ctx;
}
