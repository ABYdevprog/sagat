import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  MapPin,
  Phone,
  Mail,
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../utils/api';
import { formatTMT, formatDateTime, formatRegionName } from '../../utils/formatters';
import { Order, OrderStatus } from '../../../shared/types';

export const AdminOrdersPage: React.FC = () => {
  const { t, locale } = useI18n();
  const { isAuthenticated, isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get('status') || ''
  );
  const [search, setSearch] = useState<string>(searchParams.get('search') || '');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ orders?: Order[]; items?: Order[] }>('/admin/orders', {
        status: statusFilter || undefined,
        search: search.trim() || undefined,
        limit: 100,
      });
      setOrders(res.orders || res.items || []);
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isAdmin, statusFilter, search, t]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleStatusFilterChange = (newStatus: string) => {
    setStatusFilter(newStatus);
    const params = new URLSearchParams(searchParams);
    if (newStatus) params.set('status', newStatus);
    else params.delete('status');
    setSearchParams(params);
  };

  const handleStatusUpdate = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    setError(null);
    try {
      const updated = await api.patch<Order>(`/admin/orders/${orderId}/status`, {
        status: nextStatus,
      });
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: updated.status || nextStatus } : o
        )
      );
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setUpdatingId(null);
    }
  };

  const allStatuses: OrderStatus[] = [
    'PENDING',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
  ];

  const badgeColors: Record<OrderStatus, string> = {
    PENDING: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    PROCESSING: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
    SHIPPED: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    DELIVERED: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    CANCELLED: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  };

  return (
    <AdminLayout
      title={t('admin.manageOrders')}
      subtitle={`${orders.length} ${t('orders.items')}`}
    >
      {/* Search & Status Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('common.search')}
            className="w-full rounded-xl bg-obsidian-900 border border-obsidian-800 focus:border-gold-500 pl-9 pr-4 py-2.5 text-xs text-white placeholder-stone-500 focus:outline-none"
          />
          <Search className="w-4 h-4 text-stone-500 absolute left-3 top-2.5" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => handleStatusFilterChange(e.target.value)}
            aria-label={t('admin.filterOrders')}
            className="rounded-xl bg-obsidian-900 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2.5 text-xs text-stone-200"
          >
            <option value="">{t('common.all')}</option>
            {allStatuses.map((st) => (
              <option key={st} value={st}>
                {t(`orders.statuses.${st}`)}
              </option>
            ))}
          </select>

          <button
            onClick={fetchOrders}
            className="p-2.5 rounded-xl bg-obsidian-900 border border-obsidian-800 hover:border-gold-500/30 text-stone-300 transition"
            title={t('common.apply')}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-gold-400' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Orders List */}
      <div className="space-y-4">
        {loading && orders.length === 0 ? (
          <div className="py-16 text-center text-stone-400 text-sm">{t('common.loading')}</div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900 py-14 text-center text-xs text-stone-500">
            {t('orders.noOrders')}
          </div>
        ) : (
          orders.map((order) => {
            const orderRef =
              (order as any).orderNumber || order.orderReference || order.id;
            const totalTMT =
              (order as any).totalTMT ?? order.totalAmountTMT ?? 0;
            const isExpanded = expandedOrderId === order.id;

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-obsidian-800 bg-obsidian-900 overflow-hidden shadow-xl"
              >
                {/* Summary Row */}
                <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div>
                      <span className="font-mono text-sm font-bold text-gold-400">
                        {orderRef}
                      </span>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        {formatDateTime(order.createdAt, locale)}
                      </p>
                    </div>

                    <div className="border-l border-obsidian-800 pl-4">
                      <p className="text-xs font-semibold text-white">
                        {order.customerName}
                      </p>
                      <p className="text-[11px] text-stone-400">
                        {order.customerPhone} • {formatRegionName(order.deliveryCity || '', locale)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
                    <div className="text-right mr-2">
                      <span className="text-[10px] uppercase tracking-wider text-stone-500 block">
                        {t('orders.totalAmount')}
                      </span>
                      <span className="font-mono text-sm font-bold text-gold-400">
                        {formatTMT(totalTMT)}
                      </span>
                    </div>

                    {/* Status Pill + Selector */}
                    <select
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e) =>
                        handleStatusUpdate(order.id, e.target.value as OrderStatus)
                      }
                      aria-label={t('admin.orderStatus')}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold focus:outline-none ${
                        badgeColors[order.status] || badgeColors.PENDING
                      }`}
                    >
                      {allStatuses.map((st) => (
                        <option
                          key={st}
                          value={st}
                          className="bg-obsidian-900 text-stone-100"
                        >
                          {t(`orders.statuses.${st}`)}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() =>
                        setExpandedOrderId(isExpanded ? null : order.id)
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 text-xs text-stone-200 transition"
                    >
                      <span>{t('orders.viewDetails')}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded Line Items & Delivery Info */}
                {isExpanded && (
                  <div className="border-t border-obsidian-800 bg-obsidian-950/60 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
                    {/* Customer & Delivery Details */}
                    <div className="space-y-2">
                      <h4 className="font-serif font-bold text-gold-400 mb-2">
                        {t('checkout.deliveryDetails')}
                      </h4>
                      <div className="flex items-center gap-2 text-stone-300">
                        <Phone className="w-3.5 h-3.5 text-stone-500" />
                        <span>{order.customerPhone}</span>
                      </div>
                      {order.customerEmail && (
                        <div className="flex items-center gap-2 text-stone-300">
                          <Mail className="w-3.5 h-3.5 text-stone-500" />
                          <span>{order.customerEmail}</span>
                        </div>
                      )}
                      <div className="flex items-start gap-2 text-stone-300">
                        <MapPin className="w-3.5 h-3.5 text-stone-500 mt-0.5" />
                        <span>
                          {formatRegionName(order.deliveryCity || '', locale)} —{' '}
                          {order.deliveryAddress || (order as any).shippingAddress}
                        </span>
                      </div>
                    </div>

                    {/* Line Items */}
                    <div className="lg:col-span-2">
                      <h4 className="font-serif font-bold text-gold-400 mb-2">
                        {t('orders.items')} ({order.items?.length || 0})
                      </h4>
                      <div className="divide-y divide-obsidian-800 rounded-xl border border-obsidian-800 bg-obsidian-900 px-4">
                        {(order.items || []).map((item: any, idx: number) => (
                          <div
                            key={item.id || idx}
                            className="py-2.5 flex items-center justify-between gap-4"
                          >
                            <div>
                              <span className="font-semibold text-white">
                                {item.brand ? `${item.brand} — ` : ''}
                                {item.modelName || item.watch?.modelName || item.watchId}
                              </span>
                              <span className="text-stone-400 ml-2 font-mono">
                                × {item.quantity}
                              </span>
                            </div>
                            <span className="font-mono font-semibold text-gold-400">
                              {formatTMT(
                                item.subtotalTMT ??
                                  item.totalPriceTMT ??
                                  (item.unitPriceTMT || 0) * (item.quantity || 1)
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminOrdersPage;
