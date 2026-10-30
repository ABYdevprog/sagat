import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { User, Package, MapPin, Mail, AlertTriangle, ChevronRight, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { TURKMENISTAN_REGIONS } from '../../shared/constants';
import { formatTMT, formatDate } from '../utils/formatters';
import { api } from '../utils/api';

export const ProfilePage: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { t, locale } = useI18n();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'orders' | 'settings'>('orders');
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [cancelModalOrder, setCancelModalOrder] = useState<any | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Profile Edit State
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || user?.name || '',
    phone: user?.phone || '',
    city: user?.city || 'Ashgabat',
    address: user?.address || '',
  });
  const [profileSuccess, setProfileSuccess] = useState(false);

  // Password Change State
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login?redirect=/profile');
      return;
    }

    // Fetch order history
    api
      .get<any[]>('/orders/my-orders')
      .then((res) => setOrders(Array.isArray(res) ? res : []))
      .catch((err) => console.error('Failed to load orders:', err))
      .finally(() => setLoadingOrders(false));
  }, [isAuthenticated, navigate]);

  const handleCancelOrder = async () => {
    if (!cancelModalOrder) return;
    setCancelling(true);
    try {
      await api.patch<any>(`/orders/${cancelModalOrder.id}/cancel`, {});
      // Update local status in real-time
      setOrders((prev) =>
        prev.map((o) => (o.id === cancelModalOrder.id ? { ...o, status: 'CANCELLED' } : o))
      );
      setCancelModalOrder(null);
    } catch (err: any) {
      alert(err.message || t('profile.cancelFailed'));
    } finally {
      setCancelling(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', profileForm);
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      alert(err.message || t('profile.updateFailed'));
    }
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError(t('errors.passwordsMustMatch'));
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/auth/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordSuccess(true);
      setTimeout(() => setPasswordSuccess(false), 4000);
    } catch (err: any) {
      setPasswordError(err.message || t('profile.passwordUpdateFailed'));
    } finally {
      setSavingPassword(false);
    }
  };

  const getStatusPill = (status: string) => {
    const s = (status || 'PENDING').toUpperCase();
    switch (s) {
      case 'PENDING':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            {t('profile.statusPending')}
          </span>
        );
      case 'PROCESSING':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/30">
            {t('profile.statusProcessing')}
          </span>
        );
      case 'SHIPPED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
            {t('profile.statusDispatched')}
          </span>
        );
      case 'DELIVERED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            {t('profile.statusDelivered')}
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
            {t('profile.statusCancelled')}
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-obsidian-800 text-stone-300">
            {s}
          </span>
        );
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* 1. Customer Header */}
      <div className="bg-obsidian-900 border border-gold-500/20 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gold-500/10 border-2 border-gold-500/30 flex items-center justify-center text-gold-400 shadow-lg">
            <User className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-2xl font-bold text-white">
                {user?.fullName || user?.name || t('common.customer')}
              </h1>
              <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded bg-gold-500/20 text-gold-300 border border-gold-500/30">
                {user?.role}
              </span>
            </div>
            <p className="text-xs text-stone-400 flex items-center gap-2 mt-1">
              <Mail className="w-3.5 h-3.5" />
              <span>{user?.email}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {user?.role === 'ADMIN' && (
            <Link
              to="/admin"
              className="px-4 py-2 text-xs bg-gold-500/15 border border-gold-500/35 text-gold-300 hover:bg-gold-500/25 rounded-lg transition font-semibold flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t('admin.dashboard')}</span>
            </Link>
          )}
          <button
            onClick={logout}
            className="px-4 py-2 text-xs border border-obsidian-700 text-stone-300 hover:text-white hover:bg-obsidian-800 rounded-lg transition"
          >
            {t('nav.logout')}
          </button>
        </div>
      </div>

      {/* 2. Tabs */}
      <div className="flex border-b border-obsidian-800 gap-8">
        <button
          onClick={() => setActiveTab('orders')}
          className={`pb-3 font-serif text-sm tracking-wide font-semibold transition border-b-2 flex items-center gap-2 ${
            activeTab === 'orders'
              ? 'border-gold-400 text-gold-400'
              : 'border-transparent text-stone-400 hover:text-white'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>{t('orders.myOrders')} ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`pb-3 font-serif text-sm tracking-wide font-semibold transition border-b-2 flex items-center gap-2 ${
            activeTab === 'settings'
              ? 'border-gold-400 text-gold-400'
              : 'border-transparent text-stone-400 hover:text-white'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>{t('profile.personalInfo')}</span>
        </button>
      </div>

      {/* Tab 1: Orders History */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {loadingOrders ? (
            <div className="text-center py-12 text-stone-400 font-mono text-xs">
              {t('common.loading')}
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-obsidian-900 border border-obsidian-800 rounded-2xl p-12 text-center space-y-3">
              <Package className="w-12 h-12 text-gold-500/30 mx-auto mb-2" />
              <p className="text-stone-400 text-xs">{t('orders.noOrders')}</p>
              <Link
                to="/catalog"
                className="inline-block px-5 py-2.5 bg-gold-500 text-obsidian-950 font-bold rounded-lg text-xs hover:bg-gold-400 transition"
              >
                {t('profile.exploreCollection')}
              </Link>
            </div>
          ) : (
            orders.map((ord) => {
              const canCancel = ord.status === 'PENDING' || ord.status === 'PROCESSING';

              return (
                <div
                  key={ord.id}
                  className="bg-obsidian-900/60 border border-obsidian-800 rounded-2xl p-5 hover:border-gold-500/30 transition space-y-4"
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-obsidian-800 pb-4">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm sm:text-base font-bold text-gold-400 tracking-wider">
                        {ord.orderReference || ord.orderNumber}
                      </span>
                      {getStatusPill(ord.status)}
                    </div>
                    <span className="text-xs text-stone-400 font-mono">
                      {formatDate(ord.createdAt, locale)}
                    </span>
                  </div>

                  {/* Items in this order */}
                  <div className="space-y-2">
                    {ord.items?.map((item: any) => (
                      <div key={item.id} className="flex justify-between items-center text-xs">
                        <span className="text-stone-300">
                          {item.brand} {item.model || item.modelName} (x{item.quantity})
                        </span>
                        <span className="font-mono text-white">
                          {formatTMT(item.subtotalTMT || item.unitPriceTMT * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-3 border-t border-obsidian-800">
                    <div>
                      <span className="text-xs text-stone-400 mr-2">{t('profile.totalAmount')}</span>
                      <span className="font-mono text-base font-bold text-gold-400">
                        {formatTMT(ord.totalAmountTMT || ord.totalTMT)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {canCancel && (
                        <button
                          onClick={() => setCancelModalOrder(ord)}
                          className="px-3 py-1.5 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/30 rounded-lg transition"
                        >
                          {t('profile.cancelOrderBtn')}
                        </button>
                      )}
                      <Link
                        to={`/order-confirmation/${ord.orderReference || ord.orderNumber}`}
                        className="px-3 py-1.5 text-xs bg-gold-500/20 text-gold-300 hover:bg-gold-500/30 rounded-lg transition font-medium flex items-center gap-1"
                      >
                        <span>{t('profile.trackDetailsBtn')}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Settings & Security Forms */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleProfileSave}
            className="bg-obsidian-900 border border-gold-500/20 rounded-2xl p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-serif text-lg font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-gold-400" />
              <span>{t('profile.personalInfo')}</span>
            </h2>

            {profileSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs rounded-lg">
                {t('profile.updateSuccess')}
              </div>
            )}

            <div>
              <label className="block text-xs text-stone-300 mb-1.5">{t('auth.name')}</label>
              <input
                type="text"
                value={profileForm.fullName}
                onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="block text-xs text-stone-300 mb-1.5">{t('checkout.phone')}</label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="block text-xs text-stone-300 mb-1.5">{t('checkout.city')}</label>
              <select
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
              >
                {TURKMENISTAN_REGIONS.map((r) => (
                  <option key={r.id} value={r.nameEn}>
                    {locale === 'tk' ? r.nameTk : locale === 'ru' ? r.nameRu : r.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-stone-300 mb-1.5">{t('checkout.address')}</label>
              <input
                type="text"
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 bg-gold-500 hover:bg-gold-400 text-obsidian-950 font-bold rounded-lg transition text-xs"
            >
              {t('common.save')}
            </button>
          </form>

          <form
            onSubmit={handlePasswordSave}
            className="bg-obsidian-900 border border-obsidian-800 rounded-2xl p-6 sm:p-8 space-y-4 h-fit"
          >
            <h2 className="font-serif text-lg font-bold text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-gold-400" />
              <span>{t('profile.securityTitle')}</span>
            </h2>

            {passwordSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs rounded-lg">
                {t('profile.passwordUpdateSuccess')}
              </div>
            )}

            {passwordError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-lg">
                {passwordError}
              </div>
            )}

            <div>
              <label className="block text-xs text-stone-300 mb-1.5">{t('profile.currentPassword')}</label>
              <input
                type="password"
                required
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="block text-xs text-stone-300 mb-1.5">{t('profile.newPassword')}</label>
              <input
                type="password"
                required
                minLength={8}
                placeholder={t('auth.passwordPlaceholder')}
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="block text-xs text-stone-300 mb-1.5">{t('profile.confirmNewPassword')}</label>
              <input
                type="password"
                required
                minLength={8}
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                className="w-full bg-obsidian-950 border border-obsidian-700 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="px-6 py-2.5 bg-obsidian-800 hover:bg-gold-500 hover:text-obsidian-950 border border-gold-500/30 text-gold-300 font-bold rounded-lg transition text-xs disabled:opacity-50"
            >
              {savingPassword ? t('common.loading') : t('profile.updatePasswordBtn')}
            </button>
          </form>
        </div>
      )}

      {/* Cancellation Confirmation Modal */}
      {cancelModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-obsidian-900 border border-gold-500/20 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="font-serif text-base font-bold text-white">{t('profile.confirmCancelTitle')}</h3>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              {t('profile.confirmCancelMsg', {
                orderRef: cancelModalOrder.orderReference || cancelModalOrder.orderNumber,
              })}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setCancelModalOrder(null)}
                className="px-4 py-2 text-xs border border-obsidian-700 text-stone-300 rounded-lg hover:bg-obsidian-800"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleCancelOrder}
                disabled={cancelling}
                className="px-5 py-2 text-xs bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-lg transition"
              >
                {cancelling ? t('common.loading') : t('profile.yesCancelBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
