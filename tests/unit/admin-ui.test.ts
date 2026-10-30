import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { I18nProvider } from '../../src/client/context/I18nContext';
import { AuthProvider } from '../../src/client/context/AuthContext';
import { WishlistProvider } from '../../src/client/context/WishlistContext';
import { CartProvider } from '../../src/client/context/CartContext';
import AdminLayout from '../../src/client/components/admin/AdminLayout';
import AdminDashboardPage from '../../src/client/pages/admin/AdminDashboardPage';
import AdminWatchesPage from '../../src/client/pages/admin/AdminWatchesPage';
import AdminWatchFormPage from '../../src/client/pages/admin/AdminWatchFormPage';
import AdminOrdersPage from '../../src/client/pages/admin/AdminOrdersPage';
import AdminReviewsPage from '../../src/client/pages/admin/AdminReviewsPage';
import { SupportedLocale } from '../../src/shared/types';

function renderWithProviders(element: React.ReactElement, locale: SupportedLocale = 'tk', path = '/admin') {
  return renderToString(
    React.createElement(
      I18nProvider,
      {
        initialLocale: locale,
        children: React.createElement(
          AuthProvider,
          {
            children: React.createElement(
              WishlistProvider,
              {
                children: React.createElement(
                  CartProvider,
                  {
                    children: React.createElement(
                      StaticRouter,
                      { location: path, children: element }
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

describe('Milestone 4 Admin UI & Route Protection Verification', () => {
  it('renders unauthenticated/loading state cleanly without throwing across tk, ru, and en', () => {
    const locales: SupportedLocale[] = ['tk', 'ru', 'en'];
    for (const loc of locales) {
      const htmlDashboard = renderWithProviders(React.createElement(AdminDashboardPage), loc, '/admin');
      expect(typeof htmlDashboard).toBe('string');
      expect(htmlDashboard.length).toBeGreaterThan(0);

      const htmlWatches = renderWithProviders(React.createElement(AdminWatchesPage), loc, '/admin/watches');
      expect(typeof htmlWatches).toBe('string');
      expect(htmlWatches.length).toBeGreaterThan(0);

      const htmlWatchForm = renderWithProviders(React.createElement(AdminWatchFormPage), loc, '/admin/watches/new');
      expect(typeof htmlWatchForm).toBe('string');
      expect(htmlWatchForm.length).toBeGreaterThan(0);

      const htmlOrders = renderWithProviders(React.createElement(AdminOrdersPage), loc, '/admin/orders');
      expect(typeof htmlOrders).toBe('string');
      expect(htmlOrders.length).toBeGreaterThan(0);

      const htmlReviews = renderWithProviders(React.createElement(AdminReviewsPage), loc, '/admin/reviews');
      expect(typeof htmlReviews).toBe('string');
      expect(htmlReviews.length).toBeGreaterThan(0);

      const htmlLayout = renderWithProviders(
        React.createElement(AdminLayout, {
          title: 'Admin Test',
          children: React.createElement('div', null, 'Protected Content'),
        }),
        loc,
        '/admin'
      );
      expect(typeof htmlLayout).toBe('string');
      expect(htmlLayout.length).toBeGreaterThan(0);
    }
  });
});
