import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import React, { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { I18nProvider } from '../../src/client/context/I18nContext';
import { AuthProvider } from '../../src/client/context/AuthContext';
import { CartProvider } from '../../src/client/context/CartContext';
import { WishlistProvider } from '../../src/client/context/WishlistContext';
import { SupportedLocale, Watch, Review } from '../../src/shared/types';

import SpecsTable from '../../src/client/components/SpecsTable';
import WatchCard from '../../src/client/components/WatchCard';
import FilterSidebar from '../../src/client/components/FilterSidebar';
import ReviewList from '../../src/client/components/ReviewList';
import ReviewForm from '../../src/client/components/ReviewForm';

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

const mockWatch: Watch = {
  id: 'watch-mock-1',
  modelName: 'Submariner Date 41mm',
  brand: 'Rolex',
  referenceNumber: '126610LN',
  category: 'SPORTS',
  gender: 'UNISEX',
  priceTMT: 185000,
  originalPriceTMT: 195000,
  stockCount: 2,
  isFeatured: true,
  descriptionEn: 'The archetypal diver watch.',
  descriptionTk: 'Nusgawy suwa çümmek sagady.',
  descriptionRu: 'Эталонные часы для дайвинга.',
  thumbnailUrl: '/images/rolex-submariner.png',
  imageUrls: ['/images/rolex-submariner.png'],
  movement: 'AUTOMATIC',
  caliber: '3235',
  powerReserve: '70 hours',
  caseMaterial: '',
  caseDiameter: 41,
  caseThickness: 12.3,
  lugWidth: 21,
  lugToLug: 48.1,
  waterResistanceATM: 30,
  waterResistanceMeters: 300,
  dialColor: 'Black',
  crystalType: 'SAPPHIRE',
  caseback: 'Solid',
  bezelType: 'Cerachrom Ceramic Uni-directional',
  strapMaterial: 'STEEL',
  strapColor: 'Silver',
  claspType: 'Oysterlock Safety Clasp',
  functions: [],
  warrantyYears: 5,
  countryOfOrigin: 'Switzerland',
  averageRating: 4.9,
  reviewCount: 14,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('Milestone 4: Catalog, PDP, Specs & Reviews Localization', () => {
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

  describe('SpecsTable Localization', () => {
    it('renders localized technical spec headings in Turkmen', () => {
      const html = renderWithProviders(React.createElement(SpecsTable, { watch: mockWatch }), 'tk');
      expect(html).toContain('Mehanizm we kalibr');
      expect(html).toContain('Korpus we ölçegler');
      expect(html).toContain('Siferblat we aýna');
      expect(html).toContain('Gaýyş we gulplama');
      expect(html).toContain('Aýratynlyklar we funksiýalar');
      expect(html).toContain('Poslamaýan polat'); // material fallback
      expect(html).toContain('Wagt ölçeýiş'); // dial/functions fallback
      expect(html).toContain('5 ýyl resmi kepillik'); // officialGuarantee
    });

    it('renders localized technical spec headings in Russian', () => {
      const html = renderWithProviders(React.createElement(SpecsTable, { watch: mockWatch }), 'ru');
      expect(html).toContain('Механизм и калибр');
      expect(html).toContain('Корпус и размеры');
      expect(html).toContain('Циферблат и стекло');
      expect(html).toContain('Ремешок и застежка');
      expect(html).toContain('Функции и характеристики');
      expect(html).toContain('Нержавеющая сталь');
      expect(html).toContain('Базовая индикация времени');
      expect(html).toContain('5 лет официальной гарантии');
    });

    it('renders localized technical spec headings in English', () => {
      const html = renderWithProviders(React.createElement(SpecsTable, { watch: mockWatch }), 'en');
      expect(html).toContain('Movement &amp; Caliber');
      expect(html).toContain('Case &amp; Dimensions');
      expect(html).toContain('Dial &amp; Crystal');
      expect(html).toContain('Strap &amp; Clasp');
      expect(html).toContain('Performance &amp; Functions');
      expect(html).toContain('Stainless Steel');
      expect(html).toContain('Timekeeping');
      expect(html).toContain('5 Years Official Guarantee');
    });
  });

  describe('WatchCard Localization', () => {
    it('renders low stock warning, movement and wishlist aria labels dynamically', () => {
      const htmlTk = renderWithProviders(React.createElement(WatchCard, { watch: mockWatch }), 'tk');
      expect(htmlTk).toContain('Diňe 2 sany galdy!');
      expect(htmlTk).toContain('Awtomatik');
      expect(htmlTk).toContain('Halananlara goş');

      const htmlRu = renderWithProviders(React.createElement(WatchCard, { watch: mockWatch }), 'ru');
      expect(htmlRu).toContain('Осталось всего 2 шт.!');
      expect(htmlRu).toContain('Автоматический');
      expect(htmlRu).toContain('В избранное');
    });
  });

  describe('FilterSidebar Localization', () => {
    it('renders localized filter placeholders and drawer title across locales', () => {
      const filters = { inStockOnly: true };
      const htmlTk = renderWithProviders(
        React.createElement(FilterSidebar, {
          filters,
          onFilterChange: () => {},
          onReset: () => {},
          isOpenOnMobile: true,
        }),
        'tk'
      );

      expect(htmlTk).toContain('Iň pes TMT');
      expect(htmlTk).toContain('Iň ýokary TMT');
      expect(htmlTk).toContain('Iň pes (mm)');
      expect(htmlTk).toContain('Iň ýokary (mm)');
      expect(htmlTk).toContain('Süzgüç sazlamalary');
      expect(htmlTk).toContain('Diňe ammarda barlar');

      const htmlRu = renderWithProviders(
        React.createElement(FilterSidebar, {
          filters,
          onFilterChange: () => {},
          onReset: () => {},
          isOpenOnMobile: true,
        }),
        'ru'
      );

      expect(htmlRu).toContain('Мин. TMT');
      expect(htmlRu).toContain('Макс. TMT');
      expect(htmlRu).toContain('Мин (мм)');
      expect(htmlRu).toContain('Макс (мм)');
      expect(htmlRu).toContain('Параметры фильтрации');
      expect(htmlRu).toContain('Только в наличии');
    });
  });

  describe('ReviewList & ReviewForm Localization', () => {
    it('renders review star breakdown and verified collector fallback dynamically', () => {
      const mockReview: Review = {
        id: 'rev-1',
        watchId: 'watch-mock-1',
        userId: 'usr-1',
        userName: '',
        rating: 5,
        comment: 'Great craftsmanship!',
        createdAt: '2026-03-01T12:00:00Z',
        updatedAt: '2026-03-01T12:00:00Z',
      };

      const htmlTk = renderWithProviders(
        React.createElement(ReviewList, { reviews: [mockReview], averageRating: 5.0, reviewCount: 1 }),
        'tk'
      );
      expect(htmlTk).toContain('5 ýyldyz');
      expect(htmlTk).toContain('Barlanylan kolleksioner');

      const htmlRu = renderWithProviders(
        React.createElement(ReviewList, { reviews: [mockReview], averageRating: 5.0, reviewCount: 1 }),
        'ru'
      );
      expect(htmlRu).toContain('5 звезд');
      expect(htmlRu).toContain('Проверенный покупатель');
    });

    it('renders guest sign-in prompt in ReviewForm when not logged in', () => {
      const htmlTk = renderWithProviders(
        React.createElement(ReviewForm, { watchId: 'watch-mock-1', onReviewSubmitted: () => {} }),
        'tk'
      );
      expect(htmlTk).toContain('Bu sagat barada öz täsirleriňizi we synyňyzy paýlaşmak üçin ulgama giriň.');

      const htmlRu = renderWithProviders(
        React.createElement(ReviewForm, { watchId: 'watch-mock-1', onReviewSubmitted: () => {} }),
        'ru'
      );
      expect(htmlRu).toContain('Пожалуйста, войдите в систему, чтобы оставить отзыв об этой модели.');
    });
  });
});
