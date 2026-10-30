import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email.trim(), password);
      navigate(redirect, { replace: true });
    } catch (err: any) {
      setError(err.message || t('auth.invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-obsidian-900 border border-gold-500/20 rounded-2xl p-8 shadow-2xl relative">
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl font-bold text-white mb-2">{t('auth.signInTitle')}</h1>
          <p className="text-xs text-stone-400">{t('auth.loginSubtitle')}</p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-stone-300 mb-1.5 font-medium">{t('auth.email')}</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-500 absolute left-3.5 top-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-gold-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-stone-300 mb-1.5 font-medium">{t('auth.password')}</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-500 absolute left-3.5 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg pl-10 pr-10 py-2.5 text-xs text-white focus:outline-none focus:border-gold-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3 text-stone-500 hover:text-stone-300"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-xl transition shadow-lg flex items-center justify-center gap-2 mt-2 disabled:opacity-50 text-xs uppercase tracking-wider"
          >
            {loading ? <span>{t('common.loading')}</span> : <span>{t('auth.signInButton')}</span>}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-obsidian-800 text-center text-xs text-stone-400">
          <span>{t('auth.dontHaveAccount')} </span>
          <Link
            to={`/register?redirect=${encodeURIComponent(redirect)}`}
            className="text-gold-400 hover:underline font-semibold"
          >
            {t('nav.register')}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
