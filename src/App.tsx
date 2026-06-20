import { Lock } from 'lucide-react';
import { AuthProvider, useAuth } from './lib/auth';
import { RouterProvider, useRouter } from './lib/router';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { LoadingScreen } from './components/ui';
import { HomePage } from './pages/HomePage';
import { PostPage } from './pages/PostPage';
import { EditorPage } from './pages/EditorPage';
import { MyPostsPage } from './pages/MyPostsPage';
import { AuthPage } from './pages/AuthPage';

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { navigate } = useRouter();
  if (loading) return <LoadingScreen label="Loading…" />;
  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center shadow-sm">
          <div className="mx-auto grid place-items-center h-14 w-14 rounded-2xl bg-stone-100 text-stone-400">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-stone-900">Please sign in</h2>
          <p className="mt-2 text-sm text-stone-500">You need an account to continue.</p>
          <div className="mt-6 flex justify-center gap-2">
            <button onClick={() => navigate({ name: 'login' })} className="btn-primary">Sign in</button>
            <button onClick={() => navigate({ name: 'signup' })} className="btn-secondary">Sign up</button>
          </div>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

function Routes() {
  const { route } = useRouter();

  const render = () => {
    switch (route.name) {
      case 'home':
        return <HomePage />;
      case 'post':
        return <PostPage slug={route.slug} />;
      case 'editor':
        return <AuthGuard><EditorPage /></AuthGuard>;
      case 'editor-edit':
        return <AuthGuard><EditorPage editId={route.id} /></AuthGuard>;
      case 'my-posts':
        return <AuthGuard><MyPostsPage /></AuthGuard>;
      case 'login':
        return <AuthPage mode="login" />;
      case 'signup':
        return <AuthPage mode="signup" />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 animate-fade-in">{render()}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <Routes />
      </AuthProvider>
    </RouterProvider>
  );
}
