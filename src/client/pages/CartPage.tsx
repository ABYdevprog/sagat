import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ArrowRight, ShieldCheck, ShoppingBag, Truck, ChevronRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useI18n } from '../context/I18nContext';
import { formatTMT } from '../utils/formatters';
import { FREE_SHIPPING_THRESHOLD_TMT } from '../../shared/constants';

export const CartPage: React.FC = () => {
  const {
    items,
    subtotalTMT,
    shippingFeeTMT,
    grandTotalTMT,
    freeShippingEligible,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { t } = useI18n();
  const navigate = useNavigate();

  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotalTMT / FREE_SHIPPING_THRESHOLD_TMT) * 100)
  );
  const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_TMT - subtotalTMT);

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-20 h-20 rounded-full bg-obsidian-900 border border-gold-500/20 flex items-center justify-center mx-auto mb-4 text-gold-400">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h1 className="font-serif text-3xl font-bold text-white mb-2">{t('cart.empty')}</h1>
        <p className="text-stone-400 max-w-md mx-auto text-xs sm:text-sm">{t('cart.emptySubtitle')}</p>
        <Link
          to="/catalog"
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-xl transition shadow-xl text-xs sm:text-sm"
        >
          <span>{t('cart.startShopping')}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-400 font-mono">
        <Link to="/" className="hover:text-gold-400 transition">{t('nav.home')}</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-gold-400">{t('cart.title')}</span>
      </nav>

      <div className="flex items-center justify-between border-b border-obsidian-800 pb-4">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-wide">
          {t('cart.title')} ({items.length})
        </h1>
        <button
          onClick={clearCart}
          className="text-xs text-stone-400 hover:text-rose-400 transition underline underline-offset-4"
        >
          {t('common.reset')}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left 2 Columns: Items List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Free Shipping Alert Banner */}
          <div className="bg-obsidian-900 border border-gold-500/20 rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="flex items-center gap-2 text-stone-200">
                <Truck className="w-4 h-4 text-gold-400" />
                {freeShippingEligible ? (
                  <span className="text-emerald-400 font-medium">
                    {t('cart.freeShippingUnlocked')}
                  </span>
                ) : (
                  <span>
                    {t('cart.addMoreFreeDelivery', { amount: formatTMT(amountToFreeShipping) })}
                  </span>
                )}
              </span>
              <span className="font-mono text-stone-400 text-[11px]">{freeShippingProgress}%</span>
            </div>
            <div className="w-full bg-obsidian-950 h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-gold-600 to-gold-400 h-full transition-all duration-300 rounded-full"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Line Items Card List */}
          <div className="bg-obsidian-900/60 border border-obsidian-800 rounded-2xl divide-y divide-obsidian-800 overflow-hidden">
            {items.map((item) => (
              <div
                key={item.id || item.watchId}
                className="p-5 flex flex-col sm:flex-row gap-5 items-center sm:items-start"
              >
                <img
                  src={item.thumbnailUrl || '/images/watch-placeholder.svg'}
                  alt={item.modelName}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/images/watch-placeholder.svg';
                  }}
                  className="w-24 h-24 object-contain rounded-xl bg-obsidian-950 border border-obsidian-800 flex-shrink-0 p-2"
                />

                <div className="flex-1 min-w-0 text-center sm:text-left">
                  <span className="text-[10px] uppercase tracking-widest text-gold-400 font-semibold block">
                    {item.brand}
                  </span>
                  <Link
                    to={`/watch/${item.watchId}`}
                    className="font-serif text-base sm:text-lg font-bold text-white hover:text-gold-300 transition block mb-1"
                  >
                    {item.modelName}
                  </Link>
                  <span className="text-xs text-stone-400 font-mono block mb-3">
                    Ref: {item.referenceNumber}
                  </span>

                  <div className="flex items-center justify-center sm:justify-start gap-2">
                    <span className="text-xs text-stone-400">{t('cart.unitPrice')}</span>
                    <span className="text-xs font-mono font-semibold text-stone-200">
                      {formatTMT(item.unitPriceTMT)}
                    </span>
                  </div>
                </div>

                {/* Quantity Controls & Line Total */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-4">
                  <div className="flex items-center border border-obsidian-700 rounded-lg bg-obsidian-950">
                    <button
                      onClick={() => updateQuantity(item.watchId, item.quantity - 1)}
                      className="p-1.5 text-stone-400 hover:text-white transition"
                      aria-label={t('cart.decreaseQuantity')}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-xs font-mono text-white font-medium">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.watchId, item.quantity + 1)}
                      disabled={item.quantity >= item.availableStock}
                      className="p-1.5 text-stone-400 hover:text-white disabled:opacity-30 disabled:hover:text-stone-400 transition"
                      title={
                        item.quantity >= item.availableStock
                          ? t('cart.stockLimitReached', { count: item.availableStock })
                          : t('cart.increaseQuantity')
                      }
                      aria-label={t('cart.increaseQuantity')}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    <span className="text-base font-mono font-bold text-gold-400 block">
                      {formatTMT(item.itemTotalTMT || item.unitPriceTMT * item.quantity)}
                    </span>
                    <button
                      onClick={() => removeItem(item.watchId)}
                      className="text-xs text-stone-500 hover:text-rose-400 transition inline-flex items-center gap-1 mt-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('cart.remove')}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-2">
            <Link
              to="/catalog"
              className="text-xs text-gold-400 hover:text-gold-300 transition font-medium inline-flex items-center gap-1.5"
            >
              <span>&larr; {t('cart.continueShopping')}</span>
            </Link>
          </div>
        </div>

        {/* Right Column: Order Financial Summary Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-obsidian-900 border border-gold-500/20 rounded-2xl p-6 sticky top-28 space-y-6">
            <h2 className="font-serif text-lg font-bold text-white border-b border-obsidian-800 pb-3">
              {t('checkout.orderSummary')}
            </h2>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between text-stone-400">
                <span>{t('cart.subtotal')}</span>
                <span className="font-mono text-white text-sm">{formatTMT(subtotalTMT)}</span>
              </div>
              <div className="flex justify-between text-stone-400">
                <span>{t('cart.shipping')}</span>
                <span className="font-mono text-white text-sm">
                  {freeShippingEligible ? (
                    <span className="text-emerald-400">{t('cart.freeShipping')}</span>
                  ) : (
                    formatTMT(shippingFeeTMT)
                  )}
                </span>
              </div>
              <div className="pt-3 border-t border-obsidian-800 flex justify-between items-baseline text-white">
                <span className="font-semibold text-sm">{t('cart.grandTotal')}</span>
                <span className="font-mono text-2xl font-bold text-gold-400">
                  {formatTMT(grandTotalTMT)}
                </span>
              </div>
            </div>

            <button
              onClick={() => navigate('/checkout')}
              className="w-full py-3.5 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-xl transition shadow-xl flex items-center justify-center gap-2 text-xs uppercase tracking-wider"
            >
              <span>{t('cart.proceedCheckout')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="space-y-2 pt-2 border-t border-obsidian-800 text-[11px] text-stone-400">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-gold-400 flex-shrink-0" />
                <span>{t('cart.authenticAssurance')}</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-gold-400 flex-shrink-0" />
                <span>{t('cart.insuredAssurance')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
