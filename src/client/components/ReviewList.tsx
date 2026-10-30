import React from 'react';
import { Star, User, ShieldCheck } from 'lucide-react';
import { Review } from '../../shared/types';
import { useI18n } from '../context/I18nContext';
import { formatDate } from '../utils/formatters';

export interface ReviewListProps {
  reviews: Review[];
  averageRating?: number;
  reviewCount?: number;
}

export const ReviewList: React.FC<ReviewListProps> = ({
  reviews,
  averageRating = 5.0,
  reviewCount = 0,
}) => {
  const { t, locale } = useI18n();

  // Compute star distribution breakdown
  const distribution = React.useMemo(() => {
    const counts = [0, 0, 0, 0, 0]; // 1 to 5 stars
    reviews.forEach((r) => {
      const idx = Math.max(1, Math.min(5, Math.round(r.rating))) - 1;
      counts[idx]++;
    });
    const total = reviews.length || 1;
    return counts.map((count) => ({
      count,
      percentage: Math.round((count / total) * 100),
    }));
  }, [reviews]);

  return (
    <div className="space-y-8">
      {/* 1. Header Breakdown Matrix */}
      <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900/60 p-6 md:p-8 backdrop-blur-sm">
        <h3 className="font-serif text-xl font-bold text-white mb-6">
          {t('reviews.title')}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          {/* Average Rating Score */}
          <div className="flex flex-col items-center justify-center text-center p-4 border-b md:border-b-0 md:border-r border-obsidian-800">
            <span className="font-serif text-5xl font-black text-gold-400">
              {Number(averageRating || 5).toFixed(1)}
            </span>
            <div className="flex items-center gap-1 my-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-5 h-5 ${
                    (averageRating || 5) >= star
                      ? 'fill-amber-400 text-amber-400'
                      : (averageRating || 5) >= star - 0.5
                      ? 'fill-amber-400/50 text-amber-400'
                      : 'fill-none text-stone-600'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-stone-400">
              {t('reviews.basedOnReviews', { count: reviewCount || reviews.length })}
            </span>
          </div>

          {/* Star Distribution Bars */}
          <div className="md:col-span-2 space-y-2">
            {[5, 4, 3, 2, 1].map((stars) => {
              const data = distribution[stars - 1];
              return (
                <div key={stars} className="flex items-center gap-3 text-xs">
                  <span className="w-12 text-stone-400 text-right">{t('reviews.starsCount', { stars })}</span>
                  <div className="flex-1 h-2 rounded-full bg-obsidian-950 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-gold-600 to-gold-400 rounded-full transition-all duration-500"
                      style={{ width: `${data.percentage}%` }}
                    />
                  </div>
                  <span className="w-10 font-mono text-stone-500 text-right">
                    {data.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Reviews Feed */}
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <div className="rounded-xl border border-obsidian-800 bg-obsidian-900/40 p-8 text-center text-stone-400 text-sm">
            <p>{t('reviews.noReviews')}</p>
          </div>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-xl border border-obsidian-800 bg-obsidian-900/40 p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gold-500/10 border border-gold-500/20 text-gold-400 flex items-center justify-center font-bold text-xs">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white">
                        {rev.userName || t('reviews.verifiedCollector')}
                      </span>
                      <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                        <ShieldCheck className="w-3 h-3" />
                        <span>{t('reviews.verifiedPurchase')}</span>
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-stone-500">
                      {formatDate(rev.createdAt, locale)}
                    </span>
                  </div>
                </div>

                {/* Stars */}
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3.5 h-3.5 ${
                        rev.rating >= star
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-none text-stone-600'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                {rev.comment}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ReviewList;
