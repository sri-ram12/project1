import { PenLine } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-stone-200">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-stone-500">
          <span className="grid place-items-center h-7 w-7 rounded-lg bg-stone-900 text-white">
            <PenLine className="h-3.5 w-3.5" />
          </span>
          <span className="font-display font-semibold text-stone-900">Inkwell</span>
        </div>
        <p className="text-xs text-stone-400">A small place for thoughtful writing. Built with React, Supabase & TypeScript.</p>
      </div>
    </footer>
  );
}
