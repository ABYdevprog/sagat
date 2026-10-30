import React, { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Clock,
  Package,
  MessageSquare,
  Users,
  PlusCircle,
  ShieldAlert,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';

interface AdminLayoutProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  children,
  title,
  subtitle,
  actions,
}) => {
  const { isAuthenticated, isAdmin, isLoading, user } = useAuth();
  const { t } = useI18n();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <div className="inline-block w-10 h-10 border-2 border-gold-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-stone-400 text-sm">{t('common.loading')}</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="rounded-2xl border border-gold-500/20 bg-obsidian-900 p-8 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-white mb-2">
            401 — {t('errors.unauthorized')}
          </h1>
          <p className="text-sm text-stone-400 mb-6">{t('auth.signInTitle')}</p>
          <div className="flex items-center justify-center gap-3">
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-obsidian-950 font-bold text-sm transition"
            >
              {t('nav.login')}
            </Link>
            <Link
              to="/"
              className="px-5 py-2.5 rounded-xl border border-obsidian-700 hover:border-gold-500/40 text-stone-300 text-sm transition"
            >
              {t('common.back')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="rounded-2xl border border-rose-500/30 bg-obsidian-900 p-8 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-white mb-2">
            403 — {t('errors.forbidden')}
          </h1>
          <p className="text-sm text-stone-400 mb-6">
            {user?.email} ({user?.role})
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-obsidian-950 font-bold text-sm transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('nav.home')}</span>
          </Link>
        </div>
      </div>
    );
  }

  const navItems = [
    {
      path: '/admin',
      label: t('admin.analytics'),
      icon: BarChart3,
      exact: true,
    },
    {
      path: '/admin/watches',
      label: t('admin.manageWatches'),
      icon: Clock,
      exact: false,
    },
    {
      path: '/admin/orders',
      label: t('admin.manageOrders'),
      icon: Package,
      exact: false,
    },
    {
      path: '/admin/reviews',
      label: t('admin.manageReviews'),
      icon: MessageSquare,
      exact: false,
    },
    {
      path: '/admin/users',
      label: t('admin.manageUsers'),
      icon: Users,
      exact: false,
    },
  ];

  const isActive = (path: string, exact: boolean) => {
    if (exact) return location.pathname === path;
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Admin Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-gold-500/15">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-gold-400 font-semibold mb-1">
            <span>{t('admin.dashboard')}</span>
            <span>•</span>
            <span>{user?.email}</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white">
            {title || t('admin.dashboard')}
          </h1>
          {subtitle && <p className="text-sm text-stone-400 mt-1">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {actions}
          <Link
            to="/admin/watches/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-obsidian-950 font-bold text-xs transition shadow-lg shadow-gold-500/10"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t('admin.addNewWatch')}</span>
          </Link>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto py-4 mb-6 border-b border-obsidian-800">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path, item.exact);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                active
                  ? 'bg-gold-500 text-obsidian-950 shadow-md shadow-gold-500/20'
                  : 'bg-obsidian-900 text-stone-300 border border-obsidian-800 hover:border-gold-500/30 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Main Content */}
      <div>{children}</div>
    </div>
  );
};

export default AdminLayout;
