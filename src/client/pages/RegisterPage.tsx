import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, User, Phone, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { TURKMENISTAN_REGIONS } from '../../shared/constants';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '+993 ',
    city: 'Ashgabat',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.password.length < 8) {
      setError(t('errors.passwordMin'));
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError(t('errors.passwordsMustMatch'));
      return;
    }

    // Password strength matching backend rules (8+ chars, upper, lower, number)
    const hasUpper = /[A-Z]/.test(form.password);
    const hasLower = /[a-z]/.test(form.password);
    const hasNumber = /[0-9]/.test(form.password);
    if (!hasUpper || !hasLower || !hasNumber) {
      setError(t('auth.passwordComplexity'));
      return;
    }

    setLoading(true);

    try {
      await register({
        fullName: form.fullName.trim(),
        name: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        city: form.city,
      });
      navigate(redirect, { replace: true });
    } catch (err: any) {
      if (err.status === 409 || err.code === 'Conflict') {
        setError(t('auth.emailInUse'));
      } else {
        setError(err.message || t('errors.generic'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-obsidian-900 border border-gold-500/20 rounded-2xl p-8 shadow-2xl space-y-6">
        <div className="text-center">
          <h1 className="font-serif text-3xl font-bold text-white mb-2">{t('auth.signUpTitle')}</h1>
          <p className="text-xs text-stone-400">{t('auth.registerSubtitle')}</p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs text-stone-300 mb-1 font-medium">{t('auth.name')} *</label>
            <div className="relative">
              <User className="w-4 h-4 text-stone-500 absolute left-3.5 top-3" />
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder={t('checkout.fullNamePlaceholder')}
                required
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-stone-300 mb-1 font-medium">{t('auth.email')} *</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-500 absolute left-3.5 top-3" />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="customer@sagat.tm"
                required
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-stone-300 mb-1 font-medium">{t('checkout.phone')}</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-stone-500 absolute left-3.5 top-3" />
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+993 65 123456"
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg pl-10 pr-4 py-2 text-xs text-white font-mono focus:outline-none focus:border-gold-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-stone-300 mb-1 font-medium">{t('checkout.city')}</label>
            <select
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-4 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
            >
              {TURKMENISTAN_REGIONS.map((r) => (
                <option key={r.id} value={r.nameEn}>
                  {locale === 'tk' ? r.nameTk : locale === 'ru' ? r.nameRu : r.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-stone-300 mb-1 font-medium">{t('auth.password')} *</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-500 absolute left-3.5 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={t('auth.passwordPlaceholder')}
                required
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg pl-10 pr-10 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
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

          <div>
            <label className="block text-xs text-stone-300 mb-1 font-medium">{t('auth.confirmPassword')} *</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-500 absolute left-3.5 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="••••••••"
                required
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-xl transition shadow-lg flex items-center justify-center gap-2 mt-3 disabled:opacity-50 text-xs uppercase tracking-wider"
          >
            {loading ? <span>{t('common.loading')}</span> : <span>{t('auth.signUpButton')}</span>}
          </button>
        </form>

        <div className="text-center text-xs text-stone-400">
          <span>{t('auth.alreadyHaveAccount')} </span>
          <Link
            to={`/login?redirect=${encodeURIComponent(redirect)}`}
            className="text-gold-400 hover:underline font-semibold"
          >
            {t('nav.login')}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
