import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Clock, Award, Sparkles, Compass } from 'lucide-react';
import { Watch } from '../../shared/types';
import { useI18n } from '../context/I18nContext';
import { api } from '../utils/api';
import WatchCard from '../components/WatchCard';

export const HomePage: React.FC = () => {
  const { t } = useI18n();
  const [featuredWatches, setFeaturedWatches] = useState<Watch[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    api
      .get<any>('/watches', { limit: 8 })
      .then((res) => {
        if (!isMounted) return;
        const list: Watch[] = res.watches || res.items || [];
        // Sort or filter featured watches first
        const featured = list.filter((w) => w.isFeatured);
        setFeaturedWatches(featured.length > 0 ? featured : list.slice(0, 8));
      })
      .catch((err) => console.error('Failed to load featured watches:', err))
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const curatedBrands = [
    { name: 'Rolex', origin: t('home.brandRolexOrigin'), count: t('home.brandRolexTagline') },
    { name: 'Omega', origin: t('home.brandOmegaOrigin'), count: t('home.brandOmegaTagline') },
    { name: 'Cartier', origin: t('home.brandCartierOrigin'), count: t('home.brandCartierTagline') },
    { name: 'Seiko', origin: t('home.brandGrandSeikoOrigin'), count: t('home.brandGrandSeikoTagline') },
    { name: 'Tissot', origin: t('home.brandTissotOrigin'), count: t('home.brandTissotTagline') },
    { name: 'Casio', origin: t('home.brandCasioOrigin'), count: t('home.brandCasioTagline') },
  ];

  const categoryTiers = [
    {
      id: 'LUXURY',
      title: t('nav.luxury'),
      desc: t('home.categoryLuxuryDesc'),
      link: '/catalog?category=LUXURY',
      image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',
    },
    {
      id: 'SPORTS',
      title: t('nav.sports'),
      desc: t('home.categorySportsDesc'),
      link: '/catalog?category=SPORTS',
      image: 'https://images.unsplash.com/photo-1547996160-71dfabb1a7b1?w=800&auto=format&fit=crop&q=80',
    },
    {
      id: 'DRESS',
      title: t('nav.dress'),
      desc: t('home.categoryDressDesc'),
      link: '/catalog?category=DRESS',
      image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800&auto=format&fit=crop&q=80',
    },
    {
      id: 'DAILY',
      title: t('nav.daily'),
      desc: t('home.categoryDailyDesc'),
      link: '/catalog?category=DAILY',
      image: 'https://images.unsplash.com/photo-1533139502658-0198f920d8e8?w=800&auto=format&fit=crop&q=80',
    },
  ];

  return (
    <div className="space-y-20 pb-20">
      
      {/* 1. Hero Section */}
      <section className="relative min-h-[580px] lg:min-h-[680px] flex items-center justify-center overflow-hidden border-b border-gold-500/15 bg-radial-gradient">
        {/* Background Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian-950/60 via-obsidian-950/90 to-obsidian-950 pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-gold-900/20 via-obsidian-950/50 to-obsidian-950 pointer-events-none" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-gold-500/30 bg-gold-500/10 text-gold-300 text-xs font-semibold tracking-wider uppercase mb-2">
            <Sparkles className="w-3.5 h-3.5 text-gold-400" />
            <span>{t('home.boutiqueBadge')}</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight">
            {t('home.heroTitle')}
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-stone-300 leading-relaxed">
            {t('home.heroSubtitle')}
          </p>

          <div className="flex items-center justify-center pt-4">
            <Link
              to="/catalog"
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold text-sm tracking-wide transition shadow-xl shadow-gold-500/20 flex items-center justify-center gap-2 group"
            >
              <span>{t('home.shopNow')}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 max-w-lg mx-auto pt-8 border-t border-obsidian-800 text-center">
            <div>
              <span className="font-serif text-xl sm:text-2xl font-bold text-gold-400">
                {t('home.metric1Title')}
              </span>
              <p className="text-[11px] text-stone-400">
                {t('home.metric1Subtitle')}
              </p>
            </div>
            <div>
              <span className="font-serif text-xl sm:text-2xl font-bold text-gold-400">
                {t('home.metric2Title')}
              </span>
              <p className="text-[11px] text-stone-400">
                {t('home.metric2Subtitle')}
              </p>
            </div>
            <div>
              <span className="font-serif text-xl sm:text-2xl font-bold text-gold-400">
                {t('home.metric3Title')}
              </span>
              <p className="text-[11px] text-stone-400">
                {t('home.metric3Subtitle')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Timepieces Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-8 gap-4 border-b border-obsidian-800 pb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-gold-400">
              {t('home.curatedSelection')}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white mt-1">
              {t('home.featuredCollection')}
            </h2>
          </div>
          <Link
            to="/catalog"
            className="text-xs font-semibold text-gold-400 hover:text-gold-300 transition flex items-center gap-1.5"
          >
            <span>{t('common.viewAll')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-96 rounded-2xl bg-obsidian-900 border border-obsidian-800 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredWatches.map((watch) => (
              <WatchCard key={watch.id} watch={watch} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Category Tiers Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-10">
          <span className="text-xs font-semibold uppercase tracking-widest text-gold-400">
            {t('home.archetypes')}
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white mt-1">
            {t('home.byPurpose')}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categoryTiers.map((cat) => (
            <Link
              key={cat.id}
              to={cat.link}
              className="group relative overflow-hidden rounded-2xl border border-obsidian-800 bg-obsidian-900/60 p-6 flex flex-col justify-between hover:border-gold-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-gold-500/5 min-h-[220px]"
            >
              <div>
                <span className="font-serif text-lg font-bold text-white group-hover:text-gold-300 transition">
                  {cat.title}
                </span>
                <p className="text-xs text-stone-400 mt-2 leading-relaxed">
                  {cat.desc}
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold text-gold-400 pt-4 group-hover:translate-x-1 transition-transform">
                <span>{t('home.exploreCollection')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Curated Brands Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900/40 p-8 md:p-12 backdrop-blur-sm">
          <div className="text-center max-w-xl mx-auto mb-8">
            <span className="text-xs font-semibold uppercase tracking-widest text-gold-400">
              {t('home.distinction')}
            </span>
            <h2 className="font-serif text-2xl font-bold text-white mt-1">
              {t('home.curatedWatchmakers')}
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {curatedBrands.map((b) => (
              <Link
                key={b.name}
                to={`/catalog?brand=${encodeURIComponent(b.name)}`}
                className="group p-5 rounded-xl border border-obsidian-800 bg-obsidian-950/80 hover:border-gold-500/40 text-center transition-all hover:scale-[1.02]"
              >
                <h3 className="font-serif text-base font-bold text-white group-hover:text-gold-300 transition">
                  {b.name}
                </h3>
                <p className="text-[11px] text-stone-400 mt-1">{b.origin}</p>
                <span className="text-[10px] text-gold-500 font-mono mt-1 block">
                  {b.count}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
};

export default HomePage;
