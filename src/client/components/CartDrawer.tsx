import React, { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, ShieldCheck, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useI18n } from '../context/I18nContext';
import { formatTMT } from '../utils/formatters';
import { FREE_SHIPPING_THRESHOLD_TMT } from '../../shared/constants';

export const CartDrawer: React.FC = () => {
  const {
    isDrawerOpen,
    closeDrawer,
    items,
    subtotalTMT,
    shippingFeeTMT,
    grandTotalTMT,
    freeShippingEligible,
    updateQuantity,
    removeItem,
  } = useCart();
  const { t } = useI18n();
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDrawerOpen) closeDrawer();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotalTMT / FREE_SHIPPING_THRESHOLD_TMT) * 100)
  );
  const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_TMT - subtotalTMT);

  const handleCheckoutClick = () => {
    closeDrawer();
    navigate('/checkout');
  };

  const handleViewCartClick = () => {
    closeDrawer();
    navigate('/cart');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-obsidian-900 border-l border-gold-500/20 shadow-2xl flex flex-col transform transition-transform ease-in-out">
          {/* Drawer Header */}
          <div className="p-5 border-b border-obsidian-800 flex items-center justify-between bg-obsidian-950/60">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-gold-400" />
              <h2 className="font-serif text-base font-bold text-white tracking-wide">
                {t('cart.title')}
              </h2>
              <span className="bg-gold-500/20 text-gold-300 text-xs px-2 py-0.5 rounded-full font-mono font-semibold">
                {items.length}
              </span>
            </div>
            <button
              onClick={closeDrawer}
              className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-obsidian-800 transition"
              aria-label={t('common.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress Indicator */}
          <div className="bg-obsidian-950 px-5 py-3 border-b border-obsidian-800">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1.5 text-stone-300">
                <Truck className="w-3.5 h-3.5 text-gold-400" />
                {freeShippingEligible ? (
                  <span className="text-emerald-400 font-medium">
                    {t('cart.freeShippingUnlocked')}
                  </span>
                ) : (
                  <span>
                    {t('cart.drawerAddMore', { amount: formatTMT(amountToFreeShipping) })}
                  </span>
                )}
              </span>
              <span className="font-mono text-stone-400 text-[11px]">{freeShippingProgress}%</span>
            </div>
            <div className="w-full bg-obsidian-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-gold-600 to-gold-400 h-full transition-all duration-300 rounded-full"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 divide-y divide-obsidian-800">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 rounded-full bg-obsidian-800 border border-gold-500/20 flex items-center justify-center mb-4 text-gold-400">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="font-serif text-base font-medium text-white mb-1">
                  {t('cart.empty')}
                </h3>
                <p className="text-xs text-stone-400 max-w-xs mb-6">
                  {t('cart.emptySubtitle')}
                </p>
                <button
                  onClick={() => {
                    closeDrawer();
                    navigate('/catalog');
                  }}
                  className="px-5 py-2.5 bg-gold-500 hover:bg-gold-400 text-obsidian-950 font-bold rounded-lg transition shadow-lg text-xs"
                >
                  {t('cart.startShopping')}
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id || item.watchId} className="pt-4 first:pt-0 flex gap-4">
                  {/* Thumbnail */}
                  <div className="w-16 h-16 rounded-xl bg-obsidian-950 border border-obsidian-800 overflow-hidden flex-shrink-0 p-1">
                    <img
                      src={item.thumbnailUrl || '/images/watch-placeholder.svg'}
                      alt={item.modelName}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/images/watch-placeholder.svg';
                      }}
                      className="w-full h-full object-contain"
                      loading="lazy"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] uppercase tracking-widest text-gold-400 font-semibold block">
                      {item.brand}
                    </span>
                    <Link
                      to={`/watch/${item.watchId}`}
                      onClick={closeDrawer}
                      className="text-xs font-semibold text-white hover:text-gold-300 transition truncate block"
                    >
                      {item.modelName}
                    </Link>
                    <span className="text-[11px] text-stone-400 font-mono block mb-2">
                      {item.referenceNumber}
                    </span>

                    <div className="flex items-center justify-between mt-auto">
                      {/* Quantity Controls */}
                      <div className="flex items-center border border-obsidian-700 rounded-md bg-obsidian-950">
                        <button
                          onClick={() => updateQuantity(item.watchId, item.quantity - 1)}
                          className="p-1 text-stone-400 hover:text-white transition"
                          aria-label={t('cart.decreaseQuantity')}
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 text-xs font-mono text-white font-medium">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.watchId, item.quantity + 1)}
                          disabled={item.quantity >= item.availableStock}
                          className="p-1 text-stone-400 hover:text-white disabled:opacity-30 disabled:hover:text-stone-400 transition"
                          title={
                            item.quantity >= item.availableStock
                              ? t('cart.stockLimitReached', { count: item.availableStock })
                              : t('cart.increaseQuantity')
                          }
                          aria-label={t('cart.increaseQuantity')}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Line Total & Remove */}
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono font-bold text-gold-400">
                          {formatTMT(item.itemTotalTMT || item.unitPriceTMT * item.quantity)}
                        </span>
                        <button
                          onClick={() => removeItem(item.watchId)}
                          className="text-stone-500 hover:text-rose-400 transition p-1"
                          aria-label={t('cart.remove')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Financial Summary */}
          {items.length > 0 && (
            <div className="p-5 border-t border-obsidian-800 bg-obsidian-950 space-y-3">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-stone-400">
                  <span>{t('cart.subtotal')}</span>
                  <span className="font-mono text-white">{formatTMT(subtotalTMT)}</span>
                </div>
                <div className="flex justify-between text-stone-400">
                  <span>{t('cart.shipping')}</span>
                  <span className="font-mono text-white">
                    {freeShippingEligible ? (
                      <span className="text-emerald-400">{t('cart.freeShipping')}</span>
                    ) : (
                      formatTMT(shippingFeeTMT)
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-white pt-2 border-t border-obsidian-800">
                  <span>{t('cart.grandTotal')}</span>
                  <span className="font-mono text-gold-400 font-bold">{formatTMT(grandTotalTMT)}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <button
                  onClick={handleCheckoutClick}
                  className="w-full py-3 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-lg transition shadow-lg flex items-center justify-center gap-2 text-xs"
                >
                  <span>{t('cart.proceedCheckout')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={handleViewCartClick}
                  className="w-full py-2 border border-gold-500/20 text-gold-300 hover:bg-gold-500/10 rounded-lg transition text-xs font-medium"
                >
                  {t('cart.viewFullCart')}
                </button>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[10px] text-stone-400 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
                <span>{t('cart.drawerAuthentic')}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CartDrawer;
