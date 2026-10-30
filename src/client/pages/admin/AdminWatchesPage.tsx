import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Edit,
  Trash2,
  AlertTriangle,
  Check,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../utils/api';
import { formatTMT } from '../../utils/formatters';
import { Watch } from '../../../shared/types';

export const AdminWatchesPage: React.FC = () => {
  const { t } = useI18n();
  const { isAuthenticated, isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [watches, setWatches] = useState<Watch[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>(searchParams.get('search') || '');
  const [lowStockOnly, setLowStockOnly] = useState<boolean>(
    searchParams.get('lowStock') === 'true'
  );

  // Inline quick-edit state for stock & priceTMT
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState<string>('');
  const [editStock, setEditStock] = useState<string>('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchWatches = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ items?: Watch[]; watches?: Watch[] }>('/admin/watches', {
        search: search.trim() || undefined,
        lowStock: lowStockOnly ? 'true' : undefined,
        limit: 100,
      });
      setWatches(res.watches || res.items || []);
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isAdmin, search, lowStockOnly, t]);

  useEffect(() => {
    fetchWatches();
  }, [fetchWatches]);

  const handleToggleLowStock = () => {
    const next = !lowStockOnly;
    setLowStockOnly(next);
    const params = new URLSearchParams(searchParams);
    if (next) params.set('lowStock', 'true');
    else params.delete('lowStock');
    setSearchParams(params);
  };

  const startQuickEdit = (watch: Watch) => {
    setEditingRowId(watch.id);
    setEditPrice(String(watch.priceTMT));
    setEditStock(String(watch.stockCount));
  };

  const handleQuickSave = async (watchId: string) => {
    const numericPrice = Number(editPrice);
    const numericStock = Number(editStock);
    if (isNaN(numericPrice) || numericPrice < 0 || isNaN(numericStock) || numericStock < 0) {
      return;
    }

    setSavingId(watchId);
    try {
      await api.patch(`/admin/watches/${watchId}/inventory`, {
        priceTMT: numericPrice,
        stockCount: Math.floor(numericStock),
      });
      setWatches((prev) =>
        prev.map((w) =>
          w.id === watchId
            ? { ...w, priceTMT: numericPrice, stockCount: Math.floor(numericStock) }
            : w
        )
      );
      setEditingRowId(null);
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteWatch = async (watch: Watch) => {
    if (typeof window !== 'undefined' && !window.confirm(t('admin.confirmDelete'))) {
      return;
    }
    try {
      await api.delete(`/admin/watches/${watch.id}`);
      setWatches((prev) => prev.filter((w) => w.id !== watch.id));
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    }
  };

  return (
    <AdminLayout
      title={t('admin.manageWatches')}
      subtitle={t('common.itemsCount', { count: watches.length })}
    >
      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('common.searchPlaceholder')}
            className="w-full rounded-xl bg-obsidian-900 border border-obsidian-800 focus:border-gold-500 pl-9 pr-4 py-2.5 text-xs text-white placeholder-stone-500 focus:outline-none"
          />
          <Search className="w-4 h-4 text-stone-500 absolute left-3 top-2.5" />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleLowStock}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition ${
              lowStockOnly
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                : 'bg-obsidian-900 border-obsidian-800 text-stone-300 hover:border-gold-500/30'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{t('admin.lowStockAlerts')}</span>
          </button>

          <button
            onClick={fetchWatches}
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

      {/* Watches Table */}
      <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-obsidian-800 bg-obsidian-950/60 text-[11px] uppercase tracking-wider text-stone-400">
                <th className="py-3.5 px-4 font-semibold">{t('admin.table.image')}</th>
                <th className="py-3.5 px-4 font-semibold">{t('admin.table.model')}</th>
                <th className="py-3.5 px-4 font-semibold">{t('admin.table.ref')}</th>
                <th className="py-3.5 px-4 font-semibold">{t('admin.table.category')}</th>
                <th className="py-3.5 px-4 font-semibold">{t('admin.table.movement')}</th>
                <th className="py-3.5 px-4 font-semibold">{t('admin.table.price')}</th>
                <th className="py-3.5 px-4 font-semibold">{t('admin.table.stock')}</th>
                <th className="py-3.5 px-4 font-semibold text-right">
                  {t('admin.table.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-obsidian-800 text-xs">
              {loading && watches.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-stone-400">
                    {t('common.loading')}
                  </td>
                </tr>
              ) : watches.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-stone-500">
                    {t('catalog.noResults')}
                  </td>
                </tr>
              ) : (
                watches.map((watch) => {
                  const isEditing = editingRowId === watch.id;
                  return (
                    <tr
                      key={watch.id}
                      className="hover:bg-obsidian-800/40 transition"
                    >
                      <td className="py-3 px-4">
                        <img
                          src={watch.thumbnailUrl}
                          alt={watch.modelName}
                          className="w-12 h-12 rounded-xl object-cover bg-obsidian-800 border border-obsidian-700"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-white">{watch.brand}</div>
                        <div className="text-stone-300">{watch.modelName}</div>
                        <div className="text-[11px] text-stone-500">
                          {watch.caseDiameter} mm • {watch.waterResistanceATM} ATM
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-stone-400">
                        {watch.referenceNumber}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-obsidian-800 text-stone-200 text-[11px] font-medium">
                          {t(`catalog.categories.${watch.category}`)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-stone-300">
                        {t(`catalog.movements.${watch.movement}`)}
                      </td>
                      <td className="py-3 px-4 font-mono">
                        {isEditing ? (
                          <input
                            type="number"
                            min={0}
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="w-28 rounded-lg bg-obsidian-950 border border-gold-500/40 px-2 py-1 text-xs text-gold-400 font-mono"
                          />
                        ) : (
                          <span
                            onClick={() => startQuickEdit(watch)}
                            className="font-bold text-gold-400 cursor-pointer hover:underline"
                            title={t('common.edit')}
                          >
                            {formatTMT(watch.priceTMT)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              value={editStock}
                              onChange={(e) => setEditStock(e.target.value)}
                              className="w-20 rounded-lg bg-obsidian-950 border border-gold-500/40 px-2 py-1 text-xs text-white font-mono"
                            />
                            <button
                              onClick={() => handleQuickSave(watch.id)}
                              disabled={savingId === watch.id}
                              className="p-1.5 rounded-lg bg-emerald-500 text-obsidian-950 hover:bg-emerald-400 transition"
                              title={t('common.save')}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span
                            onClick={() => startQuickEdit(watch)}
                            className={`px-2.5 py-1 rounded-full font-bold text-[11px] cursor-pointer ${
                              watch.stockCount === 0
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                : watch.stockCount <= 3
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                            }`}
                            title={t('common.edit')}
                          >
                            {watch.stockCount}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/watch/${watch.id}`}
                            className="p-2 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 text-stone-300 transition"
                            title={t('orders.viewDetails')}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                          <Link
                            to={`/admin/watches/${watch.id}/edit`}
                            className="p-2 rounded-lg bg-obsidian-800 hover:bg-gold-500 hover:text-obsidian-950 text-stone-200 transition"
                            title={t('admin.editWatch')}
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() => handleDeleteWatch(watch)}
                            className="p-2 rounded-lg bg-obsidian-800 hover:bg-rose-500/20 text-rose-400 transition"
                            title={t('admin.deleteWatch')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminWatchesPage;
