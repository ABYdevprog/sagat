import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Check, Star } from 'lucide-react';
import { Watch } from '../../shared/types';
import { formatTMT } from '../utils/formatters';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useI18n } from '../context/I18nContext';

export interface WatchCardProps {
  watch: Watch;
}

export const WatchCard: React.FC<WatchCardProps> = ({ watch }) => {
  const { t } = useI18n();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();

  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [imgSrc, setImgSrc] = useState(
    watch.thumbnailUrl || (watch.imageUrls && watch.imageUrls[0]) || ''
  );

  const isFavorited = isInWishlist(watch.id);
  const isOutOfStock = watch.stockCount <= 0;
  const isLowStock = watch.stockCount > 0 && watch.stockCount <= 3;
  const discountPercent =
    watch.originalPriceTMT && watch.originalPriceTMT > watch.priceTMT
      ? Math.round(((watch.originalPriceTMT - watch.priceTMT) / watch.originalPriceTMT) * 100)
      : null;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock || isAdding) return;

    setIsAdding(true);
    try {
      await addToCart(watch, 1);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1800);
    } catch (err) {
      console.error('Failed to add to cart:', err);
    } finally {
      setIsAdding(false);
    }
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(watch);
  };

  return (
    <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-obsidian-800 bg-obsidian-900/80 transition-all duration-300 hover:border-gold-500/40 hover:shadow-2xl hover:shadow-gold-500/10">
      
      {/* 1. Media Container */}
      <Link to={`/watch/${watch.id}`} className="relative block aspect-square overflow-hidden bg-obsidian-950">
        <img
          src={imgSrc}
          alt={`${watch.brand} ${watch.modelName}`}
          onError={() => setImgSrc('/images/watch-placeholder.svg')}
          className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
          loading="lazy"
        />

        {/* Badges: Discount / Stock */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5 z-10">
          {discountPercent && (
            <span className="rounded bg-rose-600/90 px-2 py-0.5 text-[11px] font-bold text-white shadow backdrop-blur-sm">
              -{discountPercent}%
            </span>
          )}
          {isLowStock && (
            <span className="rounded bg-amber-500/90 px-2 py-0.5 text-[11px] font-semibold text-obsidian-950 shadow backdrop-blur-sm">
              {t('common.lowStock', { count: watch.stockCount })}
            </span>
          )}
          {isOutOfStock && (
            <span className="rounded bg-stone-700/90 px-2 py-0.5 text-[11px] font-semibold text-stone-200 shadow backdrop-blur-sm">
              {t('common.outOfStock')}
            </span>
          )}
        </div>

        {/* Wishlist Heart Button */}
        <button
          onClick={handleWishlistToggle}
          title={isFavorited ? t('product.removeFromWishlist') : t('product.addToWishlist')}
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-obsidian-700 bg-obsidian-900/80 text-stone-300 backdrop-blur-md transition-all hover:border-gold-500 hover:text-rose-500 hover:scale-105"
          aria-label={isFavorited ? t('product.removeFromWishlist') : t('product.addToWishlist')}
        >
          <Heart
            className={`h-4 w-4 transition-transform ${
              isFavorited ? 'fill-rose-500 text-rose-500' : 'fill-none'
            }`}
          />
        </button>
      </Link>

      {/* 2. Content Container */}
      <div className="flex flex-1 flex-col p-5">
        {/* Brand & Reference */}
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="font-semibold uppercase tracking-widest text-gold-400">
            {watch.brand}
          </span>
          <span className="font-mono text-stone-400 text-[11px]">
            {watch.referenceNumber}
          </span>
        </div>

        {/* Model Title */}
        <Link to={`/watch/${watch.id}`}>
          <h3 className="line-clamp-1 font-serif text-base font-bold text-white transition-colors group-hover:text-gold-200">
            {watch.modelName}
          </h3>
        </Link>

        {/* Rating preview */}
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-stone-400">
          <div className="flex items-center text-amber-400">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="ml-1 font-semibold text-stone-200">
              {watch.averageRating ? watch.averageRating.toFixed(1) : '5.0'}
            </span>
          </div>
          <span>•</span>
          <span>({watch.reviewCount || 0})</span>
        </div>

        {/* Horological Specs Badges */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="rounded bg-obsidian-800 border border-obsidian-700 px-2 py-0.5 text-[11px] font-medium text-stone-300">
            {t(`catalog.movements.${watch.movement}`) || watch.movement}
          </span>
          <span className="rounded bg-obsidian-800 border border-obsidian-700 px-2 py-0.5 text-[11px] font-medium text-stone-300">
            {watch.caseDiameter} mm
          </span>
          <span className="rounded bg-obsidian-800 border border-obsidian-700 px-2 py-0.5 text-[11px] font-medium text-stone-300">
            {watch.waterResistanceATM} ATM
          </span>
        </div>

        {/* Price & Action Button */}
        <div className="mt-5 flex items-center justify-between border-t border-obsidian-800 pt-4">
          <div className="flex flex-col">
            {watch.originalPriceTMT && watch.originalPriceTMT > watch.priceTMT && (
              <span className="text-xs text-stone-500 line-through">
                {formatTMT(watch.originalPriceTMT)}
              </span>
            )}
            <span className="font-serif text-lg font-bold text-gold-400 font-mono">
              {formatTMT(watch.priceTMT)}
            </span>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock || isAdding}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              isOutOfStock
                ? 'cursor-not-allowed bg-obsidian-800 text-stone-500 border border-obsidian-700'
                : justAdded
                ? 'bg-emerald-600 text-white shadow'
                : 'bg-gold-500 text-obsidian-950 hover:bg-gold-400 active:scale-95 shadow-md shadow-gold-500/10'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" />
                <span>{t('product.added')}</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                <span>{t('product.addToCart')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default WatchCard;
