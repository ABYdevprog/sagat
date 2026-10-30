import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Review } from '../../shared/types';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { api } from '../utils/api';

export interface ReviewFormProps {
  watchId: string;
  onReviewSubmitted: (newReview: Review) => void;
}

export const ReviewForm: React.FC<ReviewFormProps> = ({ watchId, onReviewSubmitted }) => {
  const { t } = useI18n();
  const { user, isAuthenticated } = useAuth();

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [userName, setUserName] = useState(user?.fullName || user?.name || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900/60 p-6 text-center backdrop-blur-sm">
        <h4 className="font-serif text-base font-bold text-white mb-2">
          {t('reviews.writeReview')}
        </h4>
        <p className="text-xs text-stone-400 max-w-sm mx-auto mb-4">
          {t('reviews.guestSignInPrompt')}
        </p>
        <Link
          to={`/login?redirect=/watch/${watchId}`}
          className="inline-flex items-center gap-2 rounded-lg bg-gold-500 px-5 py-2 text-xs font-bold text-obsidian-950 hover:bg-gold-400 transition"
        >
          {t('nav.login')}
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsDuplicate(false);

    if (!rating || rating < 1 || rating > 5) {
      setErrorMessage(t('reviews.ratingRequired'));
      return;
    }

    if (!comment.trim()) {
      setErrorMessage(t('reviews.commentRequired'));
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post<Review>('/reviews', {
        watchId,
        rating,
        comment: comment.trim(),
        userName: userName.trim() || user?.fullName || user?.name || t('reviews.customerFallback'),
      });

      setSubmitSuccess(true);
      setComment('');
      onReviewSubmitted(res);
      setTimeout(() => setSubmitSuccess(false), 4000);
    } catch (err: any) {
      if (err.status === 409 || err.code === 'Conflict') {
        setIsDuplicate(true);
        setErrorMessage(
          err.message || t('reviews.alreadyReviewed')
        );
      } else {
        setErrorMessage(err.message || t('errors.generic'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-obsidian-800 bg-obsidian-900/60 p-6 md:p-8 space-y-5 backdrop-blur-sm"
    >
      <h3 className="font-serif text-lg font-bold text-white">
        {t('reviews.writeReview')}
      </h3>

      {submitSuccess && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{t('reviews.reviewSuccess')}</span>
        </div>
      )}

      {errorMessage && (
        <div
          className={`rounded-xl p-3.5 text-xs border flex items-center gap-2 ${
            isDuplicate
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 1-5 Star Interactive Selector */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-2">
          {t('reviews.yourRating')}
        </label>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              type="button"
              key={star}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              onClick={() => setRating(star)}
              className="p-1 text-stone-600 transition-transform hover:scale-110"
              aria-label={t('reviews.rateStarAria', { count: star })}
            >
              <Star
                className={`w-6 h-6 ${
                  (hoverRating || rating) >= star
                    ? 'fill-amber-400 text-amber-400'
                    : 'fill-none text-stone-600'
                }`}
              />
            </button>
          ))}
          <span className="ml-3 text-xs font-mono font-semibold text-stone-300">
            {t('reviews.stars', { count: hoverRating || rating })}
          </span>
        </div>
      </div>

      {/* Author Name */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
          {t('reviews.reviewAuthor')}
        </label>
        <input
          type="text"
          value={userName}
          onChange={(e) => setUserName(e.target.value)}
          placeholder={t('reviews.authorPlaceholder')}
          className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-gold-500 focus:outline-none"
        />
      </div>

      {/* Comment Body */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
          {t('reviews.yourReview')} *
        </label>
        <textarea
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t('reviews.reviewPlaceholder')}
          required
          className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3.5 py-2.5 text-xs text-white placeholder-stone-500 focus:border-gold-500 focus:outline-none leading-relaxed"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-lg bg-gold-500 px-6 py-2.5 text-xs font-bold text-obsidian-950 transition-colors hover:bg-gold-400 disabled:opacity-50 shadow-md"
      >
        {isSubmitting ? t('reviews.submitting') : t('reviews.submitReview')}
      </button>
    </form>
  );
};

export default ReviewForm;
