'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { signIn, signInWithGoogle, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showResetForm, setShowResetForm] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);

  const handleGoogleLogin = async () => {
    setError('');
    setIsLoading(true);
    try {
      await signInWithGoogle();
      router.push('/dashboard');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Google bilan kirish muvaffaqiyatsiz';
      if (!errorMessage.includes('popup-closed-by-user')) {
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await signIn(email, password);
      router.push('/dashboard');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'kirish muvaffaqiyatsiz';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setIsLoading(true);

    try {
      await resetPassword(email);
      setMessage('tiklash emaili yuborildi');
      setShowResetForm(false);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'tiklash muvaffaqiyatsiz';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 backdrop-blur-md bg-zinc-950/80 border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className="text-lg font-mono font-bold flex items-center gap-2">
            <span className="text-2xl">🇺🇿</span> RentAOdam.uz <span className="text-xl">🤖</span>
          </Link>
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center px-4 pt-16">
        <div className="w-full max-w-sm">
          <div className="text-center mb-6">
            <h1 className="text-xl font-bold font-mono mb-1">xush kelibsiz</h1>
            <p className="text-zinc-500 text-sm">hisobingizga kiring</p>
          </div>

          {/* Error/Success Messages */}
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm font-mono">
              {error}
            </div>
          )}
          {message && (
            <div className="mb-4 p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400 text-sm font-mono">
              {message}
            </div>
          )}

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            {showResetForm ? (
              // Reset Password Form
              <div>
                <button
                  onClick={() => setShowResetForm(false)}
                  className="text-zinc-500 hover:text-white transition text-sm font-mono mb-4"
                >
                  ← orqaga
                </button>
                <h2 className="text-base font-semibold mb-4 font-mono">parolni tiklash</h2>
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1.5 font-mono">email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 focus:border-orange-500 focus:outline-none font-mono text-sm"
                      placeholder="siz@example.com"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || !email}
                    className="w-full bg-orange-500 hover:bg-orange-400 disabled:bg-zinc-700 text-black disabled:text-zinc-500 px-4 py-2.5 rounded-lg font-mono text-sm font-medium transition"
                  >
                    {isLoading ? 'yuborilmoqda...' : 'tiklash havolasini yuborish'}
                  </button>
                </form>
              </div>
            ) : showEmailForm ? (
              // Email/Password Login Form
              <div>
                <button
                  onClick={() => setShowEmailForm(false)}
                  className="text-zinc-500 hover:text-white transition text-sm font-mono mb-4"
                >
                  ← orqaga
                </button>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1.5 font-mono">email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 focus:border-orange-500 focus:outline-none font-mono text-sm"
                      placeholder="siz@example.com"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-zinc-500 mb-1.5 font-mono">parol</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 focus:border-orange-500 focus:outline-none font-mono text-sm"
                      placeholder="••••••••"
                      required
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowResetForm(true)}
                    className="text-xs text-orange-400 hover:text-orange-300 transition font-mono"
                  >
                    parolni unutdingizmi?
                  </button>

                  <button
                    type="submit"
                    disabled={isLoading || !email || !password}
                    className="w-full bg-orange-500 hover:bg-orange-400 disabled:bg-zinc-700 text-black disabled:text-zinc-500 px-4 py-2.5 rounded-lg font-mono text-sm font-medium transition"
                  >
                    {isLoading ? 'kirmoqda...' : 'kirish'}
                  </button>
                </form>
              </div>
            ) : (
              // OAuth buttons
              <div className="space-y-3">
                {/* Google */}
                <button
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-3 bg-white hover:bg-zinc-100 disabled:bg-zinc-300 text-black px-4 py-3 rounded-lg font-medium transition"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Google bilan davom eting
                </button>

                {/* Divider */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-zinc-700"></div>
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-2 bg-zinc-900 text-zinc-500 font-mono">yoki</span>
                  </div>
                </div>

                {/* Email option */}
                <button
                  onClick={() => setShowEmailForm(true)}
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-3 border border-zinc-700 hover:border-zinc-600 disabled:border-zinc-800 text-zinc-300 hover:text-white disabled:text-zinc-600 px-4 py-3 rounded-lg font-medium transition"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  Email bilan davom eting
                </button>
              </div>
            )}

            <div className="mt-5 pt-5 border-t border-zinc-800 text-center">
              <p className="text-zinc-500 text-sm">
                hisobingiz yo&apos;qmi?{' '}
                <Link href="/signup" className="text-orange-400 hover:text-orange-300 transition font-mono">
                  qo&apos;shilish
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
