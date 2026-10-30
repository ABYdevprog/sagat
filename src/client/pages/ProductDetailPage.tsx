import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Heart,
  ShoppingBag,
  Check,
  Star,
  Truck,
  ShieldCheck,
  Award,
  Plus,
  Minus,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import { Watch, Review } from '../../shared/types';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useI18n } from '../context/I18nContext';
import { formatTMT } from '../utils/formatters';
import { api } from '../utils/api';
import ImageGallery from '../components/ImageGallery';
import SpecsTable from '../components/SpecsTable';
import ReviewList from '../components/ReviewList';
import ReviewForm from '../components/ReviewForm';
import WatchCard from '../components/WatchCard';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t, locale } = useI18n();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const [watch, setWatch] = useState<Watch | null>(null);
  const [relatedWatches, setRelatedWatches] = useState<Watch[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!id) return;
    let isCancelled = false;
    setIsLoading(true);
    setQuantity(1);

    // Fetch watch details
    api
      .get<any>(`/watches/${id}`)
      .then((res) => {
        if (isCancelled) return;
        const watchData: Watch = res.watch || res;
        setWatch(watchData);
        if (res.relatedWatches) {
          setRelatedWatches(res.relatedWatches);
        } else {
          // Fetch related watches
          api
            .get<any>(`/watches/${id}/related`)
            .then((r) => {
              if (!isCancelled) setRelatedWatches(r.watches || r.items || []);
            })
            .catch(() => {});
        }
      })
      .catch((err) => console.error('Failed to load watch:', err))
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    // Fetch reviews
    api
      .get<any>(`/reviews/watch/${id}`)
      .then((res) => {
        if (!isCancelled) {
          const list = res.reviews || res.items || (Array.isArray(res) ? res : []);
          setReviews(list);
        }
      })
      .catch(() => {});

    return () => {
      isCancelled = true;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <div className="animate-spin w-10 h-10 border-2 border-gold-400 border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-xs font-mono text-stone-400">{t('common.loading')}</p>
      </div>
    );
  }

  if (!watch) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="font-serif text-2xl font-bold text-white">{t('product.watchNotFound')}</h2>
        <p className="text-xs text-stone-400">
          {t('product.watchNotFoundDesc')}
        </p>
        <Link
          to="/catalog"
          className="inline-block px-6 py-2.5 bg-gold-500 text-obsidian-950 font-bold text-xs rounded-lg hover:bg-gold-400 transition"
        >
          {t('product.returnToCatalog')}
        </Link>
      </div>
    );
  }

  const isFavorited = isInWishlist(watch.id);
  const isOutOfStock = watch.stockCount <= 0;
  const isLowStock = watch.stockCount > 0 && watch.stockCount <= 3;
  const discountPercent =
    watch.originalPriceTMT && watch.originalPriceTMT > watch.priceTMT
      ? Math.round(((watch.originalPriceTMT - watch.priceTMT) / watch.originalPriceTMT) * 100)
      : null;

  // Localized description resolution
  const description =
    locale === 'tk' && watch.descriptionTk
      ? watch.descriptionTk
      : locale === 'ru' && watch.descriptionRu
      ? watch.descriptionRu
      : watch.descriptionEn || '';

  const handleAddToCart = async () => {
    if (isOutOfStock || isAdding) return;
    setIsAdding(true);
    try {
      await addToCart(watch, quantity);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 2000);
    } catch (err) {
      console.error('Add to cart failed:', err);
    } finally {
      setIsAdding(false);
    }
  };

  const handleReviewSubmitted = (newReview: Review) => {
    setReviews((prev) => [newReview, ...prev]);
    // Recalculate watch rating
    if (watch) {
      const newCount = (watch.reviewCount || 0) + 1;
      const newAvg = Number(
        (((watch.averageRating || 5) * (watch.reviewCount || 0) + newReview.rating) / newCount).toFixed(1)
      );
      setWatch({
        ...watch,
        averageRating: newAvg,
        reviewCount: newCount,
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-16">
      {/* 1. Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-stone-400 font-mono">
        <Link to="/" className="hover:text-gold-400 transition">{t('nav.home')}</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/catalog" className="hover:text-gold-400 transition">{t('nav.catalog')}</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to={`/catalog?brand=${encodeURIComponent(watch.brand)}`} className="hover:text-gold-400 transition">
          {watch.brand}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-gold-400 truncate max-w-[200px]">{watch.modelName}</span>
      </nav>

      {/* 2. Main 2-Column Product Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
        {/* Left: Image Gallery */}
        <ImageGallery
          images={watch.imageUrls}
          thumbnailUrl={watch.thumbnailUrl}
          watchName={`${watch.brand} ${watch.modelName}`}
        />

        {/* Right: Technical Details & Actions */}
        <div className="space-y-6">
          {/* Brand & Reference */}
          <div>
            <div className="flex items-center justify-between">
              <span className="font-semibold uppercase tracking-widest text-gold-400 text-xs">
                {watch.brand}
              </span>
              <span className="rounded bg-obsidian-800 border border-obsidian-700 px-2.5 py-1 text-[11px] font-mono text-stone-300">
                {t(`catalog.categories.${watch.category}`) !== `catalog.categories.${watch.category}`
                  ? t(`catalog.categories.${watch.category}`)
                  : watch.category}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white mt-1.5 leading-tight">
              {watch.modelName}
            </h1>
            <p className="font-mono text-xs text-stone-400 mt-1">
              Ref. {watch.referenceNumber}
            </p>
          </div>

          {/* Rating Summary */}
          <div className="flex items-center gap-3 text-xs border-y border-obsidian-800 py-3">
            <div className="flex items-center text-amber-400">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-4 h-4 ${
                    (watch.averageRating || 5) >= star
                      ? 'fill-amber-400 text-amber-400'
                      : 'fill-none text-stone-600'
                  }`}
                />
              ))}
              <span className="ml-2 font-bold text-white font-mono">
                {watch.averageRating ? watch.averageRating.toFixed(1) : '5.0'}
              </span>
            </div>
            <span className="text-stone-500">•</span>
            <span className="text-stone-300">
              {t('product.reviewsCount', { count: watch.reviewCount || 0 })}
            </span>
          </div>

          {/* Price Section */}
          <div className="flex items-baseline gap-3">
            <span className="font-serif text-3xl sm:text-4xl font-black text-gold-400 font-mono">
              {formatTMT(watch.priceTMT)}
            </span>
            {watch.originalPriceTMT && watch.originalPriceTMT > watch.priceTMT && (
              <span className="text-base text-stone-500 line-through font-mono">
                {formatTMT(watch.originalPriceTMT)}
              </span>
            )}
            {discountPercent && (
              <span className="rounded bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
                {t('product.saveDiscount', { percent: discountPercent })}
              </span>
            )}
          </div>

          {/* Description */}
          <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
            {description}
          </p>

          {/* Stock Status Indicator */}
          <div className="p-4 rounded-xl border border-obsidian-800 bg-obsidian-900/60 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-400 font-medium">{t('product.availability')}</span>
              {isOutOfStock ? (
                <span className="font-semibold text-rose-400">{t('common.outOfStock')}</span>
              ) : isLowStock ? (
                <span className="font-semibold text-amber-400">
                  {t('common.lowStock', { count: watch.stockCount })}
                </span>
              ) : (
                <span className="font-semibold text-emerald-400">
                  {t('common.inStock')} {t('product.vaultCount', { count: watch.stockCount })}
                </span>
              )}
            </div>
            {isLowStock && (
              <p className="text-[11px] text-amber-300/80">
                {t('product.limitedStockNotice')}
              </p>
            )}
          </div>

          {/* Quantity Selector & Action Buttons */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-4">
              {/* Quantity */}
              {!isOutOfStock && (
                <div className="flex items-center border border-obsidian-700 rounded-xl bg-obsidian-900 p-1">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="p-2 text-stone-400 hover:text-white disabled:opacity-30 transition"
                    aria-label={t('product.decreaseQty')}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-mono font-bold text-white">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(watch.stockCount, q + 1))}
                    disabled={quantity >= watch.stockCount}
                    className="p-2 text-stone-400 hover:text-white disabled:opacity-30 transition"
                    aria-label={t('product.increaseQty')}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Add to Cart Button */}
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock || isAdding}
                className={`flex-1 py-3.5 px-6 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-xl ${
                  isOutOfStock
                    ? 'cursor-not-allowed bg-obsidian-800 text-stone-500 border border-obsidian-700'
                    : justAdded
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 active:scale-95 shadow-gold-500/15'
                }`}
              >
                {justAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{t('product.addedToCartSuccess')}</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>{t('product.addToCart')}</span>
                  </>
                )}
              </button>

              {/* Wishlist Button */}
              <button
                onClick={() => toggleWishlist(watch)}
                className={`p-3.5 rounded-xl border transition-all ${
                  isFavorited
                    ? 'border-rose-500/50 bg-rose-500/10 text-rose-500'
                    : 'border-obsidian-700 bg-obsidian-900 text-stone-300 hover:border-gold-500 hover:text-rose-400'
                }`}
                title={isFavorited ? t('product.removeFromWishlist') : t('product.addToWishlist')}
              >
                <Heart className={`w-5 h-5 ${isFavorited ? 'fill-rose-500' : 'fill-none'}`} />
              </button>
            </div>
          </div>

          {/* Boutique Assurances */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-obsidian-800 text-stone-400 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-gold-400 flex-shrink-0" />
              <span>{t('product.authenticCertificate')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-gold-400 flex-shrink-0" />
              <span>{t('product.insuredDelivery')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-gold-400 flex-shrink-0" />
              <span>{t('product.warrantyGuarantee', { years: watch.warrantyYears })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Complete Technical Specifications Table */}
      <SpecsTable watch={watch} />

      {/* 4. Customer Reviews & Ratings Section */}
      <div className="space-y-8">
        <ReviewList
          reviews={reviews}
          averageRating={watch.averageRating}
          reviewCount={watch.reviewCount}
        />
        <ReviewForm watchId={watch.id} onReviewSubmitted={handleReviewSubmitted} />
      </div>

      {/* 5. Related Timepieces Grid */}
      {relatedWatches.length > 0 && (
        <div className="space-y-6 pt-8 border-t border-obsidian-800">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold text-white">
              {t('product.relatedWatches')}
            </h2>
            <Link
              to={`/catalog?brand=${encodeURIComponent(watch.brand)}`}
              className="text-xs font-semibold text-gold-400 hover:underline"
            >
              {t('product.moreFromBrand', { brand: watch.brand })} &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedWatches.slice(0, 4).map((rel) => (
              <WatchCard key={rel.id} watch={rel} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetailPage;
