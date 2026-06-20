import { useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';
import { useRouter } from '../lib/router';
import { Spinner } from '../components/ui';

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { signIn, signUp } = useAuth();
  const { navigate } = useRouter();
  const isSignup = mode === 'signup';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error } = isSignup
      ? await signUp(email.trim(), password, name.trim() || undefined)
      : await signIn(email.trim(), password);
    setBusy(false);
    if (error) {
      setError(error);
      return;
    }
    navigate({ name: 'home' });
  };

  return (
    <div className="min-h-[78vh] grid place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8 animate-fade-in-up">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900">
            {isSignup ? 'Start writing today' : 'Welcome back'}
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            {isSignup ? 'Create an account to write and comment.' : 'Sign in to your Inkwell account.'}
          </p>
        </div>

        <form onSubmit={submit} className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-4 shadow-sm" style={{ animationDelay: '0.05s' }}>
          {isSignup && (
            <Field label="Display name (optional)">
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Writer" autoComplete="name" />
            </Field>
          )}
          <Field label="Email">
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
          </Field>
          <Field label="Password">
            <input className="input" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete={isSignup ? 'new-password' : 'current-password'} />
          </Field>

          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2.5">{error}</p>}

          <button type="submit" disabled={busy} className="btn-primary w-full h-11">
            {busy && <Spinner className="h-4 w-4" />}
            {isSignup ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-stone-500">
          {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button onClick={() => navigate({ name: isSignup ? 'login' : 'signup' })} className="font-medium text-stone-900 hover:underline">
            {isSignup ? 'Sign in' : 'Sign up'}
          </button>
        </p>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-stone-700 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
