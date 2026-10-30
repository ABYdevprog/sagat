import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, CreditCard, Banknote, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { TURKMENISTAN_REGIONS } from '../../shared/constants';
import { formatTMT } from '../utils/formatters';
import { api } from '../utils/api';

export const CheckoutPage: React.FC = () => {
  const { items, subtotalTMT, shippingFeeTMT, grandTotalTMT, freeShippingEligible, clearCart } = useCart();
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const navigate = useNavigate();

  // Form State initialized with authenticated user data if available
  const [formData, setFormData] = useState({
    fullName: user?.fullName || user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '+993 ',
    city: user?.city || 'Ashgabat',
    addressLine: user?.address || '',
    postalCode: '744000',
    deliveryNotes: '',
    paymentMethod: 'CASH_ON_DELIVERY' as 'CASH_ON_DELIVERY' | 'CARD',
  });

  const [loading, setLoading] = useState(false);
  const [stockConflictError, setStockConflictError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="font-serif text-2xl font-bold text-white mb-2">{t('cart.empty')}</h2>
        <p className="text-stone-400 text-xs sm:text-sm mb-6">{t('cart.emptySubtitle')}</p>
        <Link
          to="/catalog"
          className="inline-block px-6 py-3 bg-gold-500 text-obsidian-950 font-bold rounded-xl text-xs uppercase tracking-wider"
        >
          {t('cart.startShopping')}
        </Link>
      </div>
    );
  }

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setValidationError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setStockConflictError(null);

    // Client-side validation
    if (!formData.fullName.trim()) {
      setValidationError(t('checkout.nameRequired'));
      return;
    }
    if (!formData.phone.trim() || formData.phone.trim().length < 8) {
      setValidationError(t('checkout.phoneRequired'));
      return;
    }
    if (!formData.addressLine.trim()) {
      setValidationError(t('checkout.addressRequired'));
      return;
    }

    setLoading(true);

    try {
      const payload = {
        customer: {
          fullName: formData.fullName.trim(),
          email: formData.email.trim() || 'customer@sagat.tm',
          phone: formData.phone.trim(),
        },
        shippingAddress: {
          fullName: formData.fullName.trim(),
          phone: formData.phone.trim(),
          city: formData.city,
          addressLine: formData.addressLine.trim(),
          postalCode: formData.postalCode.trim() || '744000',
        },
        paymentMethod: formData.paymentMethod,
        notes: formData.deliveryNotes.trim() || undefined,
      };

      // Atomic Checkout Endpoint
      const response = await api.post<any>('/checkout', payload);

      if (response && (response.orderReference || response.orderNumber || response.id)) {
        const orderRef = response.orderReference || response.orderNumber || response.id;
        await clearCart();
        navigate(`/order-confirmation/${orderRef}`, { state: { order: response } });
      }
    } catch (err: any) {
      if (err.status === 409 || err.code === 'INSUFFICIENT_STOCK' || err.code === 'Conflict') {
        // Inventory conflict recovery without losing entered data
        setStockConflictError(
          err.message || t('checkout.unavailableNotice')
        );
      } else {
        setValidationError(err.message || t('checkout.failedOrder'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <h1 className="font-serif text-3xl font-bold text-white tracking-wide">
        {t('checkout.title')}
      </h1>

      {/* Stock Conflict Recovery Banner */}
      {stockConflictError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400 mt-0.5" />
            <div>
              <h4 className="font-semibold text-rose-200 text-sm">{t('checkout.conflictTitle')}</h4>
              <p className="text-xs mt-0.5">{stockConflictError}</p>
            </div>
          </div>
          <Link
            to="/cart"
            className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('checkout.updateCart')}</span>
          </Link>
        </div>
      )}

      {/* Validation Error Banner */}
      {validationError && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-3 text-xs">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-amber-400" />
          <span className="font-medium">{validationError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left 2 Columns: Delivery & Payment Details */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Section 1: Recipient & Address */}
          <div className="bg-obsidian-900/60 border border-gold-500/20 rounded-2xl p-6 md:p-8 space-y-4">
            <h2 className="font-serif text-base font-bold text-white flex items-center gap-2 border-b border-obsidian-800 pb-3">
              <span className="w-6 h-6 rounded-full bg-gold-500 text-obsidian-950 text-xs flex items-center justify-center font-bold">1</span>
              <span>{t('checkout.deliveryDetails')}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-stone-300 mb-1.5 font-medium">
                  {t('checkout.fullName')} *
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder={t('checkout.fullNamePlaceholder')}
                  required
                  className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-xs text-stone-300 mb-1.5 font-medium">
                  {t('checkout.phone')} *
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="+993 65 123456"
                  required
                  className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-xs text-stone-300 mb-1.5 font-medium">
                  {t('auth.email')}
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="customer@sagat.tm"
                  className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-xs text-stone-300 mb-1.5 font-medium">
                  {t('checkout.city')} *
                </label>
                <select
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
                >
                  {TURKMENISTAN_REGIONS.map((r) => {
                    const label = locale === 'tk' ? r.nameTk : locale === 'ru' ? r.nameRu : r.nameEn;
                    return (
                      <option key={r.id} value={r.nameEn}>
                        {label}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-stone-300 mb-1.5 font-medium">
                  {t('checkout.address')} *
                </label>
                <input
                  type="text"
                  name="addressLine"
                  value={formData.addressLine}
                  onChange={handleInputChange}
                  placeholder={t('checkout.addressPlaceholder')}
                  required
                  className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-stone-300 mb-1.5 font-medium">
                  {t('checkout.deliveryNotes')}
                </label>
                <textarea
                  name="deliveryNotes"
                  value={formData.deliveryNotes}
                  onChange={handleInputChange}
                  rows={2}
                  placeholder={t('checkout.notesPlaceholder')}
                  className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Payment Method */}
          <div className="bg-obsidian-900/60 border border-gold-500/20 rounded-2xl p-6 md:p-8 space-y-4">
            <h2 className="font-serif text-base font-bold text-white flex items-center gap-2 border-b border-obsidian-800 pb-3">
              <span className="w-6 h-6 rounded-full bg-gold-500 text-obsidian-950 text-xs flex items-center justify-center font-bold">2</span>
              <span>{t('checkout.paymentMethod')}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label
                className={`p-4 rounded-xl border cursor-pointer transition flex items-start gap-3.5 ${
                  formData.paymentMethod === 'CASH_ON_DELIVERY'
                    ? 'border-gold-500 bg-gold-500/10'
                    : 'border-obsidian-800 bg-obsidian-950 hover:border-gold-500/30'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="CASH_ON_DELIVERY"
                  checked={formData.paymentMethod === 'CASH_ON_DELIVERY'}
                  onChange={handleInputChange}
                  className="mt-1 accent-gold-500"
                />
                <div>
                  <div className="flex items-center gap-2 font-medium text-white text-xs mb-1">
                    <Banknote className="w-4 h-4 text-gold-400" />
                    <span>{t('checkout.payments.cod')}</span>
                  </div>
                  <p className="text-[11px] text-stone-400">
                    {t('checkout.cashMethodDesc')}
                  </p>
                </div>
              </label>

              <label
                className={`p-4 rounded-xl border cursor-pointer transition flex items-start gap-3.5 ${
                  formData.paymentMethod === 'CARD'
                    ? 'border-gold-500 bg-gold-500/10'
                    : 'border-obsidian-800 bg-obsidian-950 hover:border-gold-500/30'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="CARD"
                  checked={formData.paymentMethod === 'CARD'}
                  onChange={handleInputChange}
                  className="mt-1 accent-gold-500"
                />
                <div>
                  <div className="flex items-center gap-2 font-medium text-white text-xs mb-1">
                    <CreditCard className="w-4 h-4 text-gold-400" />
                    <span>{t('checkout.payments.card')}</span>
                  </div>
                  <p className="text-[11px] text-stone-400">
                    {t('checkout.cardMethodDesc')}
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Order Review Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-obsidian-900 border border-gold-500/20 rounded-2xl p-6 sticky top-28 space-y-5">
            <h3 className="font-serif text-base font-bold text-white border-b border-obsidian-800 pb-3">
              {t('checkout.orderSummary')} ({items.length})
            </h3>

            {/* Compact items list */}
            <div className="max-h-60 overflow-y-auto space-y-3 pr-1 divide-y divide-obsidian-800">
              {items.map((item) => (
                <div key={item.id || item.watchId} className="pt-3 first:pt-0 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={item.thumbnailUrl || '/images/watch-placeholder.svg'}
                      alt={item.modelName}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/images/watch-placeholder.svg';
                      }}
                      className="w-10 h-10 object-contain rounded-lg bg-obsidian-950 border border-obsidian-800 flex-shrink-0 p-1"
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-white truncate">{item.modelName}</p>
                      <p className="text-stone-400 font-mono text-[11px]">{t('checkout.qtyPrefix', { count: item.quantity })}</p>
                    </div>
                  </div>
                  <span className="font-mono text-gold-400 font-semibold ml-2">
                    {formatTMT(item.itemTotalTMT || item.unitPriceTMT * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-obsidian-800 space-y-2 text-xs">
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
              <div className="pt-2 border-t border-obsidian-800 flex justify-between items-baseline text-white">
                <span className="font-semibold">{t('cart.grandTotal')}</span>
                <span className="font-mono text-xl font-bold text-gold-400">
                  {formatTMT(grandTotalTMT)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-xl transition shadow-xl flex items-center justify-center gap-2 disabled:opacity-50 text-xs uppercase tracking-wider"
            >
              {loading ? (
                <span>{t('common.loading')}</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t('checkout.placeOrder')}</span>
                </>
              )}
            </button>

            <div className="text-[10px] text-stone-400 text-center flex items-center justify-center gap-1.5 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
              <span>{t('checkout.authenticityAssurance')}</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CheckoutPage;
