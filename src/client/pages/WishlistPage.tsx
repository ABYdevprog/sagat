import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2, ArrowRight } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useI18n } from '../context/I18nContext';
import { formatTMT } from '../utils/formatters';

export const WishlistPage: React.FC = () => {
  const { wishlistWatches, removeFromWishlist, wishlistCount } = useWishlist();
  const { addToCart } = useCart();
  const { t } = useI18n();

  const handleMoveToCart = async (watch: any) => {
    await addToCart(watch, 1);
    await removeFromWishlist(watch.id);
  };

  if (wishlistWatches.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-18 h-18 rounded-full bg-obsidian-900 border border-gold-500/20 flex items-center justify-center mx-auto mb-4 text-gold-400">
          <Heart className="w-9 h-9" />
        </div>
        <h1 className="font-serif text-3xl font-bold text-white">{t('wishlist.savedWishlist')}</h1>
        <p className="text-xs sm:text-sm text-stone-400 max-w-md mx-auto">
          {t('wishlist.emptyWishlistDesc')}
        </p>
        <Link
          to="/catalog"
          className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-xl transition shadow-xl text-xs"
        >
          <span>{t('cart.startShopping')}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between border-b border-obsidian-800 pb-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-white">
            {t('nav.wishlist')}
          </h1>
          <p className="text-xs text-stone-400 mt-1">
            {t('wishlist.savedCount', { count: wishlistCount })}
          </p>
        </div>
        <Link
          to="/catalog"
          className="text-xs font-semibold text-gold-400 hover:underline"
        >
          {t('wishlist.continueBrowsing')}
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {wishlistWatches.map((watch) => {
          const isOutOfStock = (watch.stockCount ?? 1) <= 0;

          return (
            <div
              key={watch.id}
              className="flex flex-col justify-between rounded-2xl border border-obsidian-800 bg-obsidian-900/60 p-5 space-y-4 hover:border-gold-500/30 transition group shadow-lg"
            >
              <Link
                to={`/watch/${watch.id}`}
                className="aspect-square w-full rounded-xl bg-obsidian-950 overflow-hidden p-4 block"
              >
                <img
                  src={watch.thumbnailUrl || '/images/watch-placeholder.svg'}
                  alt={watch.modelName}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/images/watch-placeholder.svg';
                  }}
                  className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                />
              </Link>

              <div className="space-y-1">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-gold-400">
                  {watch.brand}
                </span>
                <Link
                  to={`/watch/${watch.id}`}
                  className="font-serif text-base font-bold text-white hover:text-gold-200 transition line-clamp-1 block"
                >
                  {watch.modelName}
                </Link>
                <span className="font-mono text-xs text-stone-400 block">
                  Ref. {watch.referenceNumber}
                </span>
                <span className="font-mono text-base font-bold text-gold-400 block pt-1">
                  {formatTMT(watch.priceTMT)}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-obsidian-800 flex items-center gap-2">
                <button
                  onClick={() => handleMoveToCart(watch)}
                  disabled={isOutOfStock}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    isOutOfStock
                      ? 'bg-obsidian-800 text-stone-500 cursor-not-allowed'
                      : 'bg-gold-500 hover:bg-gold-400 text-obsidian-950'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{t('wishlist.moveToCart')}</span>
                </button>
                <button
                  onClick={() => removeFromWishlist(watch.id)}
                  className="p-2 rounded-lg border border-obsidian-700 text-stone-400 hover:text-rose-400 hover:border-rose-500/40 transition"
                  title={t('wishlist.removeFavorite')}
                  aria-label={t('wishlist.removeFavorite')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default WishlistPage;
