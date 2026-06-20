import { ShoppingBag } from 'lucide-react';
import { useRouter } from '../lib/router';

export function Footer() {
  const { navigate } = useRouter();
  return (
    <footer className="mt-auto border-t border-neutral-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <button onClick={() => navigate({ name: 'store' })} className="flex items-center gap-2.5">
            <div className="grid place-items-center h-8 w-8 rounded-lg bg-neutral-900 text-white">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <span className="font-display font-semibold text-neutral-900">Loom Store</span>
          </button>
          <p className="text-xs text-neutral-400">
            Built with Supabase, React & TypeScript. A demo storefront.
          </p>
        </div>
      </div>
    </footer>
  );
}
