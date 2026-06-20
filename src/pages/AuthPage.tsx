import { useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';
import { useRouter } from '../lib/router';
import { Spinner } from '../components/ui';

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { signIn, signUp } = useAuth();
  const { navigate } = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isSignup = mode === 'signup';

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    if (isSignup) {
      const { error } = await signUp(email.trim(), password, fullName.trim() || undefined);
      setSubmitting(false);
      if (error) {
        setError(error);
        return;
      }
      navigate({ name: 'store' });
    } else {
      const { error } = await signIn(email.trim(), password);
      setSubmitting(false);
      if (error) {
        setError(error);
        return;
      }
      navigate({ name: 'store' });
    }
  };

  return (
    <div className="min-h-[80vh] grid place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8 animate-fade-in-up">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-neutral-900">
            {isSignup ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            {isSignup
              ? 'Sign up to place orders and track them.'
              : 'Sign in to your account to continue.'}
          </p>
        </div>

        <form onSubmit={onSubmit} className="card p-6 sm:p-8 space-y-4 animate-fade-in-up" style={{ animationDelay: '0.05s' }}>
          {isSignup && (
            <Field label="Full name (optional)">
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Doe"
                className="input"
                autoComplete="name"
              />
            </Field>
          )}
          <Field label="Email">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input"
              autoComplete="email"
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
            />
          </Field>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2.5">{error}</p>
          )}

          <button type="submit" disabled={submitting} className="btn-primary w-full h-11">
            {submitting && <Spinner className="h-4 w-4" />}
            {isSignup ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-neutral-500">
          {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            onClick={() => navigate({ name: isSignup ? 'login' : 'signup' })}
            className="font-medium text-neutral-900 hover:underline"
          >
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
      <span className="block text-sm font-medium text-neutral-700 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
