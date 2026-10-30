import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  LogOut,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useI18n } from '../context/I18nContext';
import LanguageSwitcher from './LanguageSwitcher';

export const Header: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const { wishlistCount } = useWishlist();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/catalog?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setIsMobileMenuOpen(false);
    }
  };

  const navCategories = [
    { label: t('nav.catalog'), path: '/catalog' },
    { label: t('nav.luxury'), path: '/catalog?category=LUXURY' },
    { label: t('nav.sports'), path: '/catalog?category=SPORTS' },
    { label: t('nav.dress'), path: '/catalog?category=DRESS' },
    { label: t('nav.daily'), path: '/catalog?category=DAILY' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-gold-500/15 bg-obsidian-950/90 backdrop-blur-md transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          
          {/* 1. Brand Logo */}
          <Link
            to="/"
            className="font-serif text-2xl font-black tracking-widest text-white hover:text-gold-300 transition flex-shrink-0"
          >
            SAGAT
          </Link>

          {/* 2. Desktop Navigation Categories */}
          <nav className="hidden lg:flex items-center gap-6">
            {navCategories.map((cat) => (
              <Link
                key={cat.path}
                to={cat.path}
                className="text-sm font-medium text-stone-300 hover:text-gold-400 transition"
              >
                {cat.label}
              </Link>
            ))}
          </nav>

          {/* 3. Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex items-center flex-1 max-w-xs relative"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('common.searchPlaceholder')}
              className="w-full bg-obsidian-900 border border-gold-500/20 rounded-full pl-9 pr-4 py-2 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-gold-400 focus:ring-1 focus:ring-gold-400 transition"
            />
            <Search className="w-4 h-4 text-stone-500 absolute left-3 top-2.5 pointer-events-none" />
          </form>

          {/* 4. Action Buttons */}
          <div className="flex items-center gap-3">
            {/* Language Switcher */}
            <LanguageSwitcher />

            {/* Wishlist Link */}
            <Link
              to="/wishlist"
              className="relative p-2 rounded-lg text-stone-300 hover:text-rose-400 hover:bg-obsidian-900 transition"
              title={t('nav.wishlist')}
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white font-mono text-[10px] font-bold h-4 min-w-[16px] px-1 rounded-full flex items-center justify-center shadow">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Cart Button */}
            <button
              onClick={openDrawer}
              className="relative p-2 rounded-lg text-stone-300 hover:text-gold-400 hover:bg-obsidian-900 transition"
              title={t('nav.cart')}
              aria-label={t('nav.cart')}
            >
              <ShoppingBag className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-gold-500 text-obsidian-950 font-mono text-[10px] font-bold h-4 min-w-[16px] px-1 rounded-full flex items-center justify-center shadow">
                  {itemCount}
                </span>
              )}
            </button>

            {/* Customer Auth / Profile Dropdown */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-lg border border-gold-500/20 bg-obsidian-900 hover:bg-obsidian-800 text-stone-200 text-xs transition"
                >
                  <div className="w-7 h-7 rounded-full bg-gold-500/20 text-gold-400 flex items-center justify-center font-bold">
                    <User className="w-4 h-4" />
                  </div>
                  <span className="hidden sm:inline font-medium max-w-[100px] truncate">
                    {user?.fullName || user?.name || t('common.customer')}
                  </span>
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-xl border border-gold-500/20 bg-obsidian-900 p-2 shadow-2xl backdrop-blur-md z-50">
                    <div className="px-3 py-2 border-b border-obsidian-800 mb-1">
                      <p className="text-xs font-semibold text-white truncate">
                        {user?.fullName || user?.name}
                      </p>
                      <p className="text-[10px] text-stone-400 truncate">{user?.email}</p>
                    </div>

                    <Link
                      to="/profile"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-stone-300 hover:bg-obsidian-800 hover:text-white transition"
                    >
                      <User className="w-3.5 h-3.5 text-gold-400" />
                      <span>{t('profile.title')}</span>
                    </Link>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-stone-300 hover:bg-obsidian-800 hover:text-gold-300 transition"
                      >
                        <Shield className="w-3.5 h-3.5 text-gold-400" />
                        <span>{t('nav.admin')}</span>
                      </Link>
                    )}

                    <button
                      onClick={() => {
                        logout();
                        setIsUserMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 transition mt-1"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t('nav.logout')}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-stone-300 hover:text-white hover:bg-obsidian-900 transition"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gold-500 hover:bg-gold-400 text-obsidian-950 transition shadow"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}

            {/* Mobile Menu Hamburger */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-stone-300 hover:bg-obsidian-900 transition"
              aria-label={isMobileMenuOpen ? t('common.close') : t('nav.catalog')}
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden border-t border-obsidian-800 py-4 space-y-4">
            {/* Mobile Search */}
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('common.searchPlaceholder')}
                className="w-full bg-obsidian-900 border border-gold-500/20 rounded-lg pl-9 pr-4 py-2 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-gold-400"
              />
              <Search className="w-4 h-4 text-stone-500 absolute left-3 top-2.5" />
            </form>

            <nav className="flex flex-col gap-2">
              {navCategories.map((cat) => (
                <Link
                  key={cat.path}
                  to={cat.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-stone-300 hover:bg-obsidian-900 hover:text-gold-400 transition"
                >
                  {cat.label}
                </Link>
              ))}

              {!isAuthenticated && (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-obsidian-800">
                  <Link
                    to="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="py-2 text-center rounded-lg text-xs font-semibold bg-obsidian-900 text-stone-200 border border-gold-500/20"
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="py-2 text-center rounded-lg text-xs font-semibold bg-gold-500 text-obsidian-950 font-bold"
                  >
                    {t('nav.register')}
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export const Navbar = Header;
export default Header;
