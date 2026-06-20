import { useState } from 'react';
import { PenLine, LogOut, FileText, Menu, X } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useRouter, type Route } from '../lib/router';
import { Avatar } from './ui';

export function Header() {
  const { user, profile, signOut } = useAuth();
  const { route, navigate } = useRouter();
  const [open, setOpen] = useState(false);

  const isActive = (r: Route) => JSON.stringify(r) === JSON.stringify(route);
  const go = (r: Route) => { navigate(r); setOpen(false); };

  return (
    <header className="sticky top-0 z-40 bg-stone-50/85 backdrop-blur-xl border-b border-stone-200/70">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 h-16 flex items-center justify-between">
        <button onClick={() => go({ name: 'home' })} className="flex items-center gap-2.5 group">
          <span className="grid place-items-center h-9 w-9 rounded-xl bg-stone-900 text-white group-hover:scale-105 transition-transform">
            <PenLine className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-semibold text-stone-900 tracking-tight">Inkwell</span>
        </button>

        <nav className="hidden sm:flex items-center gap-1">
          <NavLink label="Stories" route={{ name: 'home' }} active={isActive({ name: 'home' })} onClick={go} />
          {user && (
            <NavLink label="My posts" route={{ name: 'my-posts' }} active={isActive({ name: 'my-posts' })} onClick={go} />
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <button onClick={() => go({ name: 'editor' })} className="btn-primary !py-2 !px-4">
              <PenLine className="h-4 w-4" />
              <span className="hidden sm:inline">Write</span>
            </button>
          ) : (
            <button onClick={() => go({ name: 'login' })} className="btn-primary !py-2 !px-4 hidden sm:inline-flex">Sign in</button>
          )}

          {user && (
            <button onClick={() => signOut()} className="hidden sm:grid place-items-center h-9 w-9 rounded-full text-stone-600 hover:bg-stone-200/70 transition-colors" title={`Signed in as ${user.email}`}>
              <Avatar name={profile?.display_name ?? null} email={user.email ?? null} size="sm" />
            </button>
          )}

          <button onClick={() => setOpen((o) => !o)} className="sm:hidden grid place-items-center h-9 w-9 rounded-xl text-stone-700 hover:bg-stone-200/70" aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="sm:hidden border-t border-stone-200 bg-white animate-fade-in">
          <nav className="px-4 py-3 flex flex-col gap-1">
            <MobileLink icon={<FileText className="h-4 w-4" />} label="Stories" onClick={() => go({ name: 'home' })} />
            {user && <MobileLink icon={<FileText className="h-4 w-4" />} label="My posts" onClick={() => go({ name: 'my-posts' })} />}
            {user && <MobileLink icon={<PenLine className="h-4 w-4" />} label="Write a post" onClick={() => go({ name: 'editor' })} />}
            <div className="pt-2 mt-1 border-t border-stone-100">
              {user ? (
                <button onClick={() => { signOut(); setOpen(false); }} className="w-full btn-secondary">
                  <LogOut className="h-4 w-4" /> Sign out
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

function NavLink({ label, route, active, onClick }: { label: string; route: Route; active: boolean; onClick: (r: Route) => void }) {
  return (
    <button
      onClick={() => onClick(route)}
      className={`px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
        active ? 'text-stone-900 bg-stone-200/70' : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/50'
      }`}
    >
      {label}
    </button>
  );
}

function MobileLink({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-stone-700 hover:bg-stone-100">
      {icon} {label}
    </button>
  );
}
