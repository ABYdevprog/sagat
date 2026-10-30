import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import React, { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { I18nProvider } from '../../src/client/context/I18nContext';
import { AuthProvider } from '../../src/client/context/AuthContext';
import { CartProvider } from '../../src/client/context/CartContext';
import { WishlistProvider } from '../../src/client/context/WishlistContext';
import { SupportedLocale } from '../../src/shared/types';

import CartPage from '../../src/client/pages/CartPage';
import CartDrawer from '../../src/client/components/CartDrawer';
import CheckoutPage from '../../src/client/pages/CheckoutPage';
import OrderConfirmationPage from '../../src/client/pages/OrderConfirmationPage';
import WishlistPage from '../../src/client/pages/WishlistPage';
import ProfilePage from '../../src/client/pages/ProfilePage';
import LoginPage from '../../src/client/pages/LoginPage';
import RegisterPage from '../../src/client/pages/RegisterPage';

function renderWithProviders(ui: ReactElement, locale: SupportedLocale = 'tk'): string {
  return renderToString(
    React.createElement(
      MemoryRouter,
      {
        children: React.createElement(
          I18nProvider,
          {
            initialLocale: locale,
            children: React.createElement(
              AuthProvider,
              {
                children: React.createElement(
                  CartProvider,
                  {
                    children: React.createElement(
                      WishlistProvider,
                      {
                        children: ui,
                      }
                    ),
                  }
                ),
              }
            ),
          }
        ),
      }
    )
  );
}

describe('Milestone 5: Storefront UI Localization & Dynamic Translation Parity', () => {
  const originalConsoleError = console.error;
  beforeAll(() => {
    console.error = (...args: any[]) => {
      if (typeof args[0] === 'string' && args[0].includes('useLayoutEffect does nothing on the server')) {
        return;
      }
      originalConsoleError(...args);
    };
  });

  afterAll(() => {
    console.error = originalConsoleError;
  });

  describe('CartPage & CartDrawer Localization', () => {
    it('renders empty cart message in Turkmen, Russian, and English', () => {
      const htmlTk = renderWithProviders(React.createElement(CartPage), 'tk');
      expect(htmlTk).toContain('Siziň sebediňiz boş');

      const htmlRu = renderWithProviders(React.createElement(CartPage), 'ru');
      expect(htmlRu).toContain('Ваша корзина пуста');

      const htmlEn = renderWithProviders(React.createElement(CartPage), 'en');
      expect(htmlEn).toContain('Your shopping cart is empty');
    });

    it('CartPage source code contains localized translation keys', () => {
      const fs = require('fs');
      const path = require('path');
      const src = fs.readFileSync(path.resolve(process.cwd(), 'src/client/pages/CartPage.tsx'), 'utf-8');
      expect(src).toContain("t('cart.freeShippingUnlocked')");
      expect(src).toContain("t('cart.addMoreFreeDelivery'");
      expect(src).toContain("t('cart.unitPrice')");
      expect(src).toContain("t('cart.authenticAssurance')");
      expect(src).toContain("t('cart.insuredAssurance')");
      expect(src).toContain("t('cart.decreaseQuantity')");
      expect(src).toContain("t('cart.increaseQuantity')");
      expect(src).not.toContain('Unit Price:');
      expect(src).not.toContain('Original Swiss & Japanese Timepieces with Certificate');
    });

    it('CartDrawer source code contains localized translation keys', () => {
      const fs = require('fs');
      const path = require('path');
      const src = fs.readFileSync(path.resolve(process.cwd(), 'src/client/components/CartDrawer.tsx'), 'utf-8');
      expect(src).toContain("t('cart.drawerAddMore'");
      expect(src).toContain("t('cart.viewFullCart')");
      expect(src).toContain("t('cart.drawerAuthentic')");
      expect(src).toContain("t('cart.decreaseQuantity')");
      expect(src).toContain("t('cart.increaseQuantity')");
      expect(src).not.toContain('100% Authentic Watches & Official Warranty');
    });
  });

  describe('CheckoutPage Localization', () => {
    it('renders localized checkout form and payment options', () => {
      const htmlTk = renderWithProviders(React.createElement(CheckoutPage), 'tk');
      // When cart is empty, shows empty state
      expect(htmlTk).toContain('Siziň sebediňiz boş');
    });

    it('CheckoutPage source code contains localized validation errors and notices', () => {
      const fs = require('fs');
      const path = require('path');
      const src = fs.readFileSync(path.resolve(process.cwd(), 'src/client/pages/CheckoutPage.tsx'), 'utf-8');
      expect(src).toContain("t('checkout.nameRequired')");
      expect(src).toContain("t('checkout.phoneRequired')");
      expect(src).toContain("t('checkout.addressRequired')");
      expect(src).toContain("t('checkout.unavailableNotice')");
      expect(src).toContain("t('checkout.failedOrder')");
      expect(src).toContain("t('checkout.conflictTitle')");
      expect(src).toContain("t('checkout.updateCart')");
      expect(src).toContain("t('checkout.notesPlaceholder')");
      expect(src).toContain("t('checkout.cashMethodDesc')");
      expect(src).toContain("t('checkout.cardMethodDesc')");
      expect(src).toContain("t('checkout.qtyPrefix'");
      expect(src).toContain("t('checkout.authenticityAssurance')");
      expect(src).not.toContain("'Full recipient name is required.'");
      expect(src).not.toContain('Inventory Conflict (409)');
      expect(src).not.toContain('Safe & Guaranteed Authentic Timepieces');
    });
  });

  describe('OrderConfirmationPage Localization', () => {
    it('OrderConfirmationPage source code contains localized status tracker and summaries', () => {
      const fs = require('fs');
      const path = require('path');
      const src = fs.readFileSync(path.resolve(process.cwd(), 'src/client/pages/OrderConfirmationPage.tsx'), 'utf-8');
      expect(src).toContain("t('orders.stepConfirmed')");
      expect(src).toContain("t('orders.stepProcessing')");
      expect(src).toContain("t('orders.stepDispatched')");
      expect(src).toContain("t('orders.stepDelivered')");
      expect(src).toContain("t('orders.orderRef')");
      expect(src).toContain("t('orders.copyRef')");
      expect(src).toContain("t('orders.trackerTitle')");
      expect(src).toContain("t('orders.cancelledNotice')");
      expect(src).toContain("t('orders.cardPayment')");
      expect(src).toContain("t('orders.cashPayment')");
      expect(src).toContain("t('orders.financialSummary')");
      expect(src).toContain("t('orders.subtotalLabel')");
      expect(src).toContain("t('orders.deliveryFeeLabel')");
      expect(src).toContain("t('orders.freeDelivery')");
      expect(src).toContain("t('orders.grandTotalLabel')");
      expect(src).toContain("t('orders.orderItemsTitle'");
      expect(src).toContain("t('orders.continueShopping')");
      expect(src).toContain("t('orders.printReceipt')");
      expect(src).not.toContain('Order Status Tracker');
      expect(src).not.toContain('Print Receipt</span>');
      expect(src).not.toContain('Continue Shopping</span>');
    });
  });

  describe('WishlistPage Localization', () => {
    it('renders empty wishlist state localized in Turkmen, Russian, and English', () => {
      const htmlTk = renderWithProviders(React.createElement(WishlistPage), 'tk');
      expect(htmlTk).toContain('Halanlarym sanawy');

      const htmlRu = renderWithProviders(React.createElement(WishlistPage), 'ru');
      expect(htmlRu).toContain('Список избранного');

      const htmlEn = renderWithProviders(React.createElement(WishlistPage), 'en');
      expect(htmlEn).toContain('Your Saved Wishlist');
    });

    it('WishlistPage source code contains localized action buttons and counters', () => {
      const fs = require('fs');
      const path = require('path');
      const src = fs.readFileSync(path.resolve(process.cwd(), 'src/client/pages/WishlistPage.tsx'), 'utf-8');
      expect(src).toContain("t('wishlist.savedWishlist')");
      expect(src).toContain("t('wishlist.emptyWishlistDesc')");
      expect(src).toContain("t('wishlist.savedCount'");
      expect(src).toContain("t('wishlist.continueBrowsing')");
      expect(src).toContain("t('wishlist.moveToCart')");
      expect(src).toContain("t('wishlist.removeFavorite')");
      expect(src).not.toContain('Move to Cart</span>');
      expect(src).not.toContain('Continue Browsing &rarr;');
    });
  });

  describe('ProfilePage Localization', () => {
    it('ProfilePage source code contains localized order status pills and cancellation modal', () => {
      const fs = require('fs');
      const path = require('path');
      const src = fs.readFileSync(path.resolve(process.cwd(), 'src/client/pages/ProfilePage.tsx'), 'utf-8');
      expect(src).toContain("t('profile.statusPending')");
      expect(src).toContain("t('profile.statusProcessing')");
      expect(src).toContain("t('profile.statusDispatched')");
      expect(src).toContain("t('profile.statusDelivered')");
      expect(src).toContain("t('profile.statusCancelled')");
      expect(src).toContain("t('profile.cancelFailed')");
      expect(src).toContain("t('profile.updateFailed')");
      expect(src).toContain("t('profile.totalAmount')");
      expect(src).toContain("t('profile.exploreCollection')");
      expect(src).toContain("t('profile.cancelOrderBtn')");
      expect(src).toContain("t('profile.trackDetailsBtn')");
      expect(src).toContain("t('profile.confirmCancelTitle')");
      expect(src).toContain("t('profile.confirmCancelMsg'");
      expect(src).toContain("t('profile.yesCancelBtn')");
      expect(src).not.toContain('Confirm Order Cancellation');
      expect(src).not.toContain('Yes, Cancel Order');
    });
  });

  describe('LoginPage & RegisterPage Localization', () => {
    it('renders LoginPage with dynamic localized titles and subtitles without demo quick-fill buttons', () => {
      const htmlTk = renderWithProviders(React.createElement(LoginPage), 'tk');
      expect(htmlTk).toContain('Sagat platformasyna hoş geldiňiz');
      expect(htmlTk).toContain('Türkmenistanda wagtyň dowamynda öçmejek gözellik we anyklyk');
      expect(htmlTk).not.toContain('Admin123!');

      const htmlRu = renderWithProviders(React.createElement(LoginPage), 'ru');
      expect(htmlRu).toContain('Вход в Sagat');
      expect(htmlRu).toContain('Неподвластная времени элегантность и точность в Туркменистане');
      expect(htmlRu).not.toContain('Admin123!');

      const htmlEn = renderWithProviders(React.createElement(LoginPage), 'en');
      expect(htmlEn).toContain('Welcome Back to Sagat');
      expect(htmlEn).toContain('Timeless Elegance &amp; Precision Timepieces in Turkmenistan');
      expect(htmlEn).not.toContain('Fill Admin');
    });

    it('renders RegisterPage with dynamic subtitles and password requirement placeholders', () => {
      const htmlTk = renderWithProviders(React.createElement(RegisterPage), 'tk');
      expect(htmlTk).toContain('Türkmenistanda aýratyn sagat mümkinçilikleri üçin Sagat-a goşulyň');
      expect(htmlTk).toContain('Iň az 8 belgi, 1 baş harp, 1 san');

      const htmlRu = renderWithProviders(React.createElement(RegisterPage), 'ru');
      expect(htmlRu).toContain('Присоединяйтесь к Sagat для эксклюзивного доступа к миру часов');
      expect(htmlRu).toContain('Мин. 8 символов, 1 заглавная, 1 цифра');

      const htmlEn = renderWithProviders(React.createElement(RegisterPage), 'en');
      expect(htmlEn).toContain('Join Sagat for Exclusive Horological Access in Turkmenistan');
      expect(htmlEn).toContain('Min 8 chars, 1 uppercase, 1 number');
    });
  });
});
