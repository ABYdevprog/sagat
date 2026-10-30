import React, { useEffect, useState, useCallback } from 'react';
import {
  UserPlus,
  ShieldCheck,
  User as UserIcon,
  KeyRound,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../utils/api';
import { formatDate } from '../../utils/formatters';
import { UserRole } from '../../../shared/types';

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: UserRole;
  createdAt?: string;
}

export const AdminUsersPage: React.FC = () => {
  const { t, locale } = useI18n();
  const { user: currentUser, isAuthenticated, isAdmin } = useAuth();

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create account form state
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [role, setRole] = useState<UserRole>('ADMIN');
  const [creating, setCreating] = useState<boolean>(false);

  const loadUsers = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ users: AdminUserRow[]; items: AdminUserRow[] }>('/admin/users');
      setUsers(res.users || res.items || []);
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isAdmin, t]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const showTemporaryFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      await api.post('/admin/users', {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
        role,
      });
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setRole('ADMIN');
      showTemporaryFeedback(t('admin.userCreatedSuccess'));
      await loadUsers();
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setCreating(false);
    }
  };

  const handleToggleRole = async (target: AdminUserRow) => {
    const nextRole: UserRole = target.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN';
    setError(null);
    try {
      await api.patch(`/admin/users/${target.id}/role`, { role: nextRole });
      await loadUsers();
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    }
  };

  const handleResetPassword = async (target: AdminUserRow) => {
    const newPassword = window.prompt(t('admin.resetPasswordPrompt'));
    if (!newPassword) return;
    setError(null);
    try {
      await api.patch(`/admin/users/${target.id}/password`, { newPassword });
      showTemporaryFeedback(t('admin.passwordResetSuccess'));
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    }
  };

  const handleDeleteUser = async (target: AdminUserRow) => {
    const confirmed = window.confirm(
      t('admin.confirmDeleteUser', { email: target.email })
    );
    if (!confirmed) return;

    setError(null);
    try {
      await api.delete(`/admin/users/${target.id}`);
      await loadUsers();
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    }
  };

  return (
    <AdminLayout
      title={t('admin.manageUsers')}
      actions={
        <button
          onClick={loadUsers}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-gold-500/25 bg-obsidian-900 hover:bg-obsidian-800 text-xs font-semibold text-stone-200 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-gold-400 ${loading ? 'animate-spin' : ''}`} />
          <span>{t('common.apply')}</span>
        </button>
      }
    >
      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {feedback && (
        <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-300">
          {feedback}
        </div>
      )}

      <div className="space-y-8">
        {/* 1. Create New Admin / Staff Form */}
        <form
          onSubmit={handleCreateUser}
          className="rounded-2xl border border-gold-500/20 bg-obsidian-900 p-6 shadow-xl space-y-4"
        >
          <div className="flex items-center gap-2 text-gold-400">
            <UserPlus className="w-4 h-4" />
            <h2 className="font-serif text-base font-bold text-white">
              {t('admin.addAdminTitle')}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                {t('auth.name')} *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                {t('auth.email')} *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                {t('checkout.phone')}
              </label>
              <input
                type="text"
                placeholder="+993 65 000000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                {t('auth.password')} *
              </label>
              <input
                type="password"
                required
                minLength={8}
                placeholder={t('auth.passwordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                {t('admin.roleLabel')}
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
              >
                <option value="ADMIN">{t('admin.roleAdmin')}</option>
                <option value="CUSTOMER">{t('admin.roleCustomer')}</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 disabled:opacity-50 text-obsidian-950 font-bold text-xs transition"
            >
              <UserPlus className="w-4 h-4" />
              <span>{creating ? t('common.loading') : t('admin.createUserBtn')}</span>
            </button>
          </div>
        </form>

        {/* 2. Users & Administrators Directory Table */}
        <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900 overflow-hidden shadow-xl">
          {loading ? (
            <div className="py-16 text-center text-stone-400 text-xs">{t('common.loading')}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-obsidian-800 bg-obsidian-950/60 text-[11px] uppercase tracking-wider text-stone-400">
                    <th className="py-3.5 px-4">{t('auth.name')}</th>
                    <th className="py-3.5 px-4">{t('auth.email')}</th>
                    <th className="py-3.5 px-4">{t('checkout.phone')}</th>
                    <th className="py-3.5 px-4">{t('admin.roleLabel')}</th>
                    <th className="py-3.5 px-4">{t('orders.date')}</th>
                    <th className="py-3.5 px-4 text-right">{t('admin.table.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-obsidian-800 text-xs">
                  {users.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    const isUserAdmin = u.role === 'ADMIN';

                    return (
                      <tr key={u.id} className="hover:bg-obsidian-800/40 transition">
                        <td className="py-3.5 px-4 font-semibold text-white">
                          <div className="flex items-center gap-2">
                            <span>{u.fullName}</span>
                            {isSelf && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold-500/20 text-gold-300 border border-gold-500/30">
                                {t('admin.currentAccountBadge')}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-stone-300 font-mono">{u.email}</td>
                        <td className="py-3.5 px-4 text-stone-400 font-mono">{u.phone || '—'}</td>
                        <td className="py-3.5 px-4">
                          {isUserAdmin ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-gold-500/15 text-gold-300 border border-gold-500/30">
                              <ShieldCheck className="w-3 h-3" />
                              <span>{t('admin.roleAdmin')}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-obsidian-800 text-stone-300 border border-obsidian-700">
                              <UserIcon className="w-3 h-3" />
                              <span>{t('admin.roleCustomer')}</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-stone-400 font-mono">
                          {u.createdAt ? formatDate(u.createdAt, locale) : '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-2">
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => handleToggleRole(u)}
                                className="px-2.5 py-1.5 rounded-lg border border-obsidian-700 hover:border-gold-500/40 text-stone-200 hover:text-gold-300 text-[11px] font-semibold transition"
                              >
                                {isUserAdmin ? t('admin.demoteToCustomer') : t('admin.promoteToAdmin')}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleResetPassword(u)}
                              className="p-1.5 rounded-lg border border-obsidian-700 hover:border-gold-500/40 text-stone-300 hover:text-gold-300 transition"
                              title={t('admin.resetPasswordBtn')}
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                className="p-1.5 rounded-lg border border-rose-500/25 hover:bg-rose-500/15 text-rose-400 transition"
                                title={t('common.delete')}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminUsersPage;
