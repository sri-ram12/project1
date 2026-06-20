import { createContext, useContext, useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'post'; slug: string }
  | { name: 'editor' }
  | { name: 'editor-edit'; id: number }
  | { name: 'my-posts' }
  | { name: 'login' }
  | { name: 'signup' };

function parseHash(): Route {
  const hash = window.location.hash.replace(/^#/, '');
  const parts = hash.split('/').filter(Boolean);
  if (parts.length === 0) return { name: 'home' };
  switch (parts[0]) {
    case 'post':
      return parts[1] ? { name: 'post', slug: parts.slice(1).join('/') } : { name: 'home' };
    case 'editor':
      return parts[1] ? { name: 'editor-edit', id: Number(parts[1]) } : { name: 'editor' };
    case 'my-posts':
      return { name: 'my-posts' };
    case 'login':
      return { name: 'login' };
    case 'signup':
      return { name: 'signup' };
    default:
      return { name: 'home' };
  }
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'post':
      return `#/post/${route.slug}`;
    case 'editor':
      return '#/editor';
    case 'editor-edit':
      return `#/editor/${route.id}`;
    case 'my-posts':
      return '#/my-posts';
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
  window.scrollTo({ top: 0 });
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
