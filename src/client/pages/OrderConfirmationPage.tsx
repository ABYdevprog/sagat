import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { CheckCircle2, Copy, Check, Clock, Truck, Home, ArrowRight, Printer } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { formatTMT } from '../utils/formatters';
import { api } from '../utils/api';

export const OrderConfirmationPage: React.FC = () => {
  const params = useParams<{ orderNumber?: string; id?: string }>();
  const orderIdentifier = params.orderNumber || params.id;
  const location = useLocation();
  const { t } = useI18n();

  const [order, setOrder] = useState<any>(location.state?.order || null);
  const [loading, setLoading] = useState(!order && Boolean(orderIdentifier));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!order && orderIdentifier) {
      api
        .get<any>(`/orders/track?orderNumber=${encodeURIComponent(orderIdentifier)}`)
        .then((res) => setOrder(res))
        .catch(() => {
          // Fallback to direct get
          api
            .get<any>(`/orders/${encodeURIComponent(orderIdentifier)}`)
            .then((r) => setOrder(r))
            .catch((err) => console.error('Failed to load order:', err));
        })
        .finally(() => setLoading(false));
    }
  }, [order, orderIdentifier]);

  const copyToClipboard = () => {
    const ref = order?.orderReference || order?.orderNumber || orderIdentifier;
    if (ref && typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(ref);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <div className="animate-spin w-10 h-10 border-2 border-gold-400 border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-stone-400 font-mono text-xs">{t('common.loading')}</p>
      </div>
    );
  }

  const orderRef = order?.orderReference || order?.orderNumber || orderIdentifier || 'SAGAT-XXXXXX';
  const status = (order?.status || 'PENDING').toUpperCase();

  const steps = [
    { key: 'PENDING', label: t('orders.stepConfirmed'), icon: CheckCircle2 },
    { key: 'PROCESSING', label: t('orders.stepProcessing'), icon: Clock },
    { key: 'SHIPPED', label: t('orders.stepDispatched'), icon: Truck },
    { key: 'DELIVERED', label: t('orders.stepDelivered'), icon: Home },
  ];

  const statusIndexMap: Record<string, number> = {
    PENDING: 0,
    PROCESSING: 1,
    SHIPPED: 2,
    DELIVERED: 3,
    CANCELLED: -1,
  };

  const currentStep = statusIndexMap[status] ?? 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* 1. Celebratory Header */}
      <div className="text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400 shadow-xl shadow-emerald-500/10">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white tracking-wide">
          {t('checkout.orderPlacedSuccess')}
        </h1>
        <p className="text-stone-400 text-xs sm:text-sm max-w-lg mx-auto">
          {t('checkout.keepReference')}
        </p>

        {/* Monospace Reference Code Card */}
        <div className="inline-flex items-center gap-3 px-6 py-3.5 bg-obsidian-900 border border-gold-500/30 rounded-2xl shadow-2xl">
          <span className="text-xs uppercase text-stone-400 tracking-wider">{t('orders.orderRef')}</span>
          <span className="font-mono text-xl sm:text-2xl font-bold text-gold-400 tracking-widest">
            {orderRef}
          </span>
          <button
            onClick={copyToClipboard}
            className="p-1.5 rounded-lg text-stone-400 hover:text-gold-300 hover:bg-obsidian-800 transition"
            title={t('orders.copyRef')}
            aria-label={t('orders.copyRef')}
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 2. 4-Stage Status Tracker */}
      <div className="bg-obsidian-900/60 border border-gold-500/20 rounded-2xl p-6 sm:p-8">
        <h2 className="font-serif text-xs uppercase tracking-wider text-gold-400 font-semibold mb-6">
          {t('orders.trackerTitle')}
        </h2>

        {status === 'CANCELLED' ? (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-center font-medium text-xs">
            {t('orders.cancelledNotice')}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              const isPast = idx <= currentStep;
              const isCurrent = idx === currentStep;

              return (
                <div key={step.key} className="flex flex-col items-center text-center">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center mb-2.5 transition-all ${
                      isCurrent
                        ? 'bg-gold-500 text-obsidian-950 ring-4 ring-gold-500/20 shadow-lg scale-105'
                        : isPast
                        ? 'bg-gold-500/20 text-gold-300 border border-gold-500/40'
                        : 'bg-obsidian-950 text-stone-600 border border-obsidian-800'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={`text-xs font-semibold ${isPast ? 'text-white' : 'text-stone-500'}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Delivery Details */}
        <div className="bg-obsidian-900/60 border border-obsidian-800 rounded-2xl p-6 space-y-3">
          <h3 className="font-serif text-sm font-bold text-white border-b border-obsidian-800 pb-2">
            {t('orders.deliveryAndRecipient')}
          </h3>
          <div className="text-xs space-y-2 text-stone-300">
            <p>
              <strong className="text-stone-400">{t('auth.name')}:</strong>{' '}
              {order?.shippingAddress?.fullName || order?.customerName || t('common.customer')}
            </p>
            <p>
              <strong className="text-stone-400">{t('checkout.phone')}:</strong>{' '}
              {order?.shippingAddress?.phone || order?.customerPhone || '+993'}
            </p>
            <p>
              <strong className="text-stone-400">{t('checkout.city')}:</strong>{' '}
              {order?.shippingAddress?.city || order?.deliveryCity || t('checkout.cities.ashgabat')}
            </p>
            <p>
              <strong className="text-stone-400">{t('checkout.address')}:</strong>{' '}
              {order?.shippingAddress?.addressLine || order?.deliveryAddress || '—'}
            </p>
            <p>
              <strong className="text-stone-400">{t('checkout.paymentMethod')}:</strong>{' '}
              {order?.paymentMethod === 'CARD' ? t('orders.cardPayment') : t('orders.cashPayment')}
            </p>
          </div>
        </div>

        {/* Financial Summary */}
        <div className="bg-obsidian-900/60 border border-obsidian-800 rounded-2xl p-6 space-y-3">
          <h3 className="font-serif text-sm font-bold text-white border-b border-obsidian-800 pb-2">
            {t('orders.financialSummary')}
          </h3>
          <div className="text-xs space-y-2 text-stone-300">
            <div className="flex justify-between">
              <span>{t('orders.subtotalLabel')}</span>
              <span className="font-mono text-white">
                {formatTMT(order?.subtotalTMT || order?.totalAmountTMT)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>{t('orders.deliveryFeeLabel')}</span>
              <span className="font-mono text-white">
                {order?.shippingFeeTMT === 0 ? (
                  <span className="text-emerald-400">{t('orders.freeDelivery')}</span>
                ) : (
                  formatTMT(order?.shippingFeeTMT)
                )}
              </span>
            </div>
            <div className="pt-2 border-t border-obsidian-800 flex justify-between font-bold text-sm text-white">
              <span>{t('orders.grandTotalLabel')}</span>
              <span className="font-mono text-gold-400 text-lg">
                {formatTMT(order?.totalAmountTMT || order?.totalTMT)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Ordered Items */}
      {order?.items && order.items.length > 0 && (
        <div className="bg-obsidian-900/60 border border-obsidian-800 rounded-2xl p-6">
          <h3 className="font-serif text-sm font-bold text-white mb-4">
            {t('orders.orderItemsTitle', { count: order.items.length })}
          </h3>
          <div className="divide-y divide-obsidian-800">
            {order.items.map((item: any) => (
              <div key={item.id || item.watchId} className="py-3 first:pt-0 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={item.mainImage || item.thumbnailUrl || '/images/watch-placeholder.svg'}
                    alt={item.model || item.modelName}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/images/watch-placeholder.svg';
                    }}
                    className="w-12 h-12 object-contain rounded-lg bg-obsidian-950 border border-obsidian-800 p-1"
                  />
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-gold-400 font-semibold block">
                      {item.brand}
                    </span>
                    <span className="text-xs font-semibold text-white">
                      {item.model || item.modelName}
                    </span>
                    <span className="text-[11px] text-stone-400 font-mono block">
                      {t('checkout.qtyPrefix', { count: item.quantity })}
                    </span>
                  </div>
                </div>
                <span className="font-mono font-bold text-gold-400 text-xs sm:text-sm">
                  {formatTMT(item.subtotalTMT || item.totalPriceTMT || item.unitPriceTMT * item.quantity)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
        <Link
          to="/catalog"
          className="w-full sm:w-auto px-6 py-3 bg-gold-500 hover:bg-gold-400 text-obsidian-950 font-bold rounded-xl transition shadow-lg flex items-center justify-center gap-2 text-xs uppercase tracking-wider"
        >
          <span>{t('orders.continueShopping')}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
        <button
          onClick={() => window.print()}
          className="w-full sm:w-auto px-6 py-3 border border-gold-500/30 text-gold-300 hover:bg-gold-500/10 rounded-xl transition flex items-center justify-center gap-2 text-xs font-semibold"
        >
          <Printer className="w-4 h-4" />
          <span>{t('orders.printReceipt')}</span>
        </button>
      </div>
    </div>
  );
};

export default OrderConfirmationPage;
