import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Star, Trash2, RefreshCw, ExternalLink } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../utils/api';
import { formatDateTime } from '../../utils/formatters';

interface AdminReviewRow {
  id: string;
  watchId: string;
  watchModel?: string;
  userId?: string;
  userName: string;
  userEmail?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export const AdminReviewsPage: React.FC = () => {
  const { t, locale } = useI18n();
  const { isAuthenticated, isAdmin } = useAuth();

  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [ratingFilter, setRatingFilter] = useState<string>('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ reviews?: AdminReviewRow[]; items?: AdminReviewRow[] }>(
        '/admin/reviews',
        {
          rating: ratingFilter || undefined,
          limit: 100,
        }
      );
      setReviews(res.reviews || res.items || []);
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isAdmin, ratingFilter, t]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleDeleteReview = async (reviewId: string) => {
    setDeletingId(reviewId);
    setError(null);
    try {
      await api.delete(`/admin/reviews/${reviewId}`);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminLayout
      title={t('admin.manageReviews')}
      subtitle={t('reviews.basedOnReviews', { count: reviews.length })}
    >
      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2">
          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            aria-label={t('reviews.yourRating')}
            className="rounded-xl bg-obsidian-900 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2.5 text-xs text-stone-200"
          >
            <option value="">{t('common.all')}</option>
            {[5, 4, 3, 2, 1].map((stars) => (
              <option key={stars} value={String(stars)}>
                {t('reviews.stars', { count: stars })}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={fetchReviews}
          className="p-2.5 rounded-xl bg-obsidian-900 border border-obsidian-800 hover:border-gold-500/30 text-stone-300 transition"
          title={t('common.apply')}
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-gold-400' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        {loading && reviews.length === 0 ? (
          <div className="py-16 text-center text-stone-400 text-sm">{t('common.loading')}</div>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900 py-14 text-center text-xs text-stone-500">
            {t('reviews.noReviews')}
          </div>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-2xl border border-obsidian-800 bg-obsidian-900 p-5 shadow-xl flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-bold text-white">{rev.userName}</span>
                  {rev.userEmail && (
                    <span className="text-[11px] text-stone-500">({rev.userEmail})</span>
                  )}
                  <div className="flex items-center gap-0.5 text-gold-400">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${
                          idx < rev.rating
                            ? 'fill-gold-400 text-gold-400'
                            : 'text-obsidian-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-stone-500">
                    {formatDateTime(rev.createdAt, locale)}
                  </span>
                </div>

                {rev.watchModel && (
                  <Link
                    to={`/watch/${rev.watchId}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gold-400 hover:text-gold-300"
                  >
                    <span>{rev.watchModel}</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                )}

                <p className="text-xs text-stone-300 leading-relaxed">{rev.comment}</p>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                <button
                  onClick={() => handleDeleteReview(rev.id)}
                  disabled={deletingId === rev.id}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t('admin.deleteReview')}</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminReviewsPage;
