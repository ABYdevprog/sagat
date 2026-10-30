import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  ShoppingBag,
  AlertTriangle,
  Award,
  RefreshCw,
  Edit,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../utils/api';
import { formatTMT } from '../../utils/formatters';
import { Watch, OrderStatus } from '../../../shared/types';

interface AnalyticsPayload {
  totalRevenueTMT: number;
  totalOrders: number;
  averageOrderValueTMT: number;
  lowStockCount: number;
  statusBreakdown: Record<string, number>;
  lowStockAlerts: Watch[];
  topSellers: {
    watchId: string;
    brand: string;
    modelName: string;
    referenceNumber: string;
    thumbnailUrl: string;
    unitsSold: number;
    revenueTMT: number;
  }[];
}

export const AdminDashboardPage: React.FC = () => {
  const { t } = useI18n();
  const { isAdmin, isAuthenticated } = useAuth();

  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<AnalyticsPayload>('/admin/analytics');
      setAnalytics(data);
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isAdmin, t]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const statuses: OrderStatus[] = [
    'PENDING',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
  ];

  const statusColorMap: Record<OrderStatus, string> = {
    PENDING: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    PROCESSING: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    SHIPPED: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    DELIVERED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    CANCELLED: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  };

  return (
    <AdminLayout
      title={t('admin.dashboard')}
      subtitle={t('admin.analytics')}
      actions={
        <button
          onClick={fetchAnalytics}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-gold-500/25 bg-obsidian-900 hover:bg-obsidian-800 text-xs font-semibold text-stone-200 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-gold-400 ${loading ? 'animate-spin' : ''}`} />
          <span>{t('common.apply')}</span>
        </button>
      }
    >
      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {loading && !analytics ? (
        <div className="py-16 text-center text-stone-400 text-sm">{t('common.loading')}</div>
      ) : (
        <div className="space-y-8">
          {/* 1. Executive Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Revenue */}
            <div className="rounded-2xl border border-gold-500/20 bg-obsidian-900 p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-stone-400">
                  {t('admin.totalRevenue')}
                </span>
                <div className="w-9 h-9 rounded-xl bg-gold-500/15 text-gold-400 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <p className="font-mono text-2xl font-bold text-gold-400">
                {formatTMT(analytics?.totalRevenueTMT ?? 0)}
              </p>
              <p className="text-[11px] text-stone-500 mt-1">{t('common.currency')}</p>
            </div>

            {/* Total Orders */}
            <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900 p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-stone-400">
                  {t('admin.totalOrders')}
                </span>
                <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
              </div>
              <p className="font-mono text-2xl font-bold text-white">
                {analytics?.totalOrders ?? 0}
              </p>
              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-1 text-[11px] text-gold-400 hover:text-gold-300 mt-1"
              >
                <span>{t('admin.manageOrders')}</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>

            {/* Average Order Value */}
            <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900 p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-stone-400">
                  {t('admin.averageOrderValue')}
                </span>
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </div>
              </div>
              <p className="font-mono text-2xl font-bold text-white">
                {formatTMT(analytics?.averageOrderValueTMT ?? 0)}
              </p>
              <p className="text-[11px] text-stone-500 mt-1">{t('common.currency')}</p>
            </div>

            {/* Low Stock Alerts */}
            <div className="rounded-2xl border border-rose-500/25 bg-obsidian-900 p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-stone-400">
                  {t('admin.lowStockAlerts')}
                </span>
                <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <p className="font-mono text-2xl font-bold text-rose-400">
                {analytics?.lowStockCount ?? analytics?.lowStockAlerts?.length ?? 0}
              </p>
              <Link
                to="/admin/watches?lowStock=true"
                className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200 mt-1"
              >
                <span>{t('admin.manageWatches')}</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* 2. Order Status Breakdown */}
          <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900 p-6 shadow-xl">
            <h2 className="font-serif text-lg font-bold text-white mb-4">
              {t('orders.status')}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {statuses.map((st) => {
                const count =
                  analytics?.statusBreakdown?.[st] ??
                  analytics?.statusBreakdown?.[st.toLowerCase()] ??
                  0;
                return (
                  <Link
                    key={st}
                    to={`/admin/orders?status=${st}`}
                    className={`rounded-xl border p-4 transition hover:scale-[1.01] ${statusColorMap[st]}`}
                  >
                    <div className="text-[11px] font-semibold uppercase tracking-wider opacity-85">
                      {t(`orders.statuses.${st}`)}
                    </div>
                    <div className="font-mono text-2xl font-bold mt-1">{count}</div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* 3. Top Performing Watches & Low Stock Alerts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Performing Watches */}
            <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900 p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-lg font-bold text-white">
                  {t('admin.topSelling')}
                </h2>
                <Link
                  to="/admin/watches"
                  className="text-xs text-gold-400 hover:text-gold-300 font-semibold"
                >
                  {t('common.viewAll')}
                </Link>
              </div>

              {!analytics?.topSellers || analytics.topSellers.length === 0 ? (
                <div className="py-10 text-center text-xs text-stone-500">
                  {t('orders.noOrders')}
                </div>
              ) : (
                <div className="divide-y divide-obsidian-800">
                  {analytics.topSellers.map((item, idx) => (
                    <div
                      key={item.watchId || idx}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-gold-500/15 text-gold-400 font-mono text-xs font-bold flex items-center justify-center flex-shrink-0">
                          {idx + 1}
                        </span>
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.modelName}
                            className="w-10 h-10 rounded-lg object-cover bg-obsidian-800 flex-shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-obsidian-800 flex items-center justify-center text-stone-500 flex-shrink-0">
                            <Clock className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {item.brand} — {item.modelName}
                          </p>
                          <p className="text-[11px] text-stone-400 font-mono">
                            {item.referenceNumber} • {item.unitsSold}×
                          </p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-mono text-xs font-bold text-gold-400">
                          {formatTMT(item.revenueTMT)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Low Stock Alerts */}
            <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900 p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-lg font-bold text-white">
                  {t('admin.lowStockAlerts')}
                </h2>
                <Link
                  to="/admin/watches"
                  className="text-xs text-gold-400 hover:text-gold-300 font-semibold"
                >
                  {t('admin.manageWatches')}
                </Link>
              </div>

              {!analytics?.lowStockAlerts || analytics.lowStockAlerts.length === 0 ? (
                <div className="py-10 text-center text-xs text-emerald-400">
                  {t('common.inStock')}
                </div>
              ) : (
                <div className="divide-y divide-obsidian-800">
                  {analytics.lowStockAlerts.slice(0, 6).map((watch) => (
                    <div
                      key={watch.id}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={watch.thumbnailUrl}
                          alt={watch.modelName}
                          className="w-10 h-10 rounded-lg object-cover bg-obsidian-800 flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {watch.brand} — {watch.modelName}
                          </p>
                          <p className="text-[11px] text-stone-400 font-mono">
                            {watch.referenceNumber} • {formatTMT(watch.priceTMT)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span
                          className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-bold ${
                            watch.stockCount === 0
                              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {watch.stockCount === 0
                            ? t('common.outOfStock')
                            : t('common.lowStock', { count: watch.stockCount })}
                        </span>
                        <Link
                          to={`/admin/watches/${watch.id}/edit`}
                          className="p-1.5 rounded-lg bg-obsidian-800 hover:bg-gold-500 hover:text-obsidian-950 text-stone-300 transition"
                          title={t('admin.editWatch')}
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminDashboardPage;
