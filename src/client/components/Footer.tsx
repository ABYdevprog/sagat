import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, Award, MapPin, Phone, Mail } from 'lucide-react';
import { useI18n } from '../context/I18nContext';

export const Footer: React.FC = () => {
  const { t } = useI18n();

  return (
    <footer className="border-t border-gold-500/15 bg-obsidian-950 text-stone-300">
      {/* Horological Pillars / Value Propositions */}
      <div className="border-b border-obsidian-800 bg-obsidian-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center md:text-left">
            <div className="flex items-center gap-4 justify-center md:justify-start">
              <div className="w-12 h-12 rounded-xl bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400 flex-shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-serif text-sm font-bold text-white">{t('footer.pillar1Title')}</h4>
                <p className="text-xs text-stone-400 mt-0.5">{t('footer.pillar1Desc')}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 justify-center md:justify-start">
              <div className="w-12 h-12 rounded-xl bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400 flex-shrink-0">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-serif text-sm font-bold text-white">{t('footer.pillar2Title')}</h4>
                <p className="text-xs text-stone-400 mt-0.5">{t('footer.pillar2Desc')}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 justify-center md:justify-start">
              <div className="w-12 h-12 rounded-xl bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400 flex-shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-serif text-sm font-bold text-white">{t('footer.pillar3Title')}</h4>
                <p className="text-xs text-stone-400 mt-0.5">{t('footer.pillar3Desc')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Column 1: Brand Info */}
          <div className="space-y-4 md:col-span-1">
            <Link
              to="/"
              className="inline-block font-serif text-xl font-bold tracking-widest text-white hover:text-gold-300 transition"
            >
              SAGAT
            </Link>
            <p className="text-xs text-stone-400 leading-relaxed">
              {t('footer.brandAbout')}
            </p>
            <div className="pt-2 text-xs text-gold-400 font-serif">
              {t('footer.brandMotto')}
            </div>
          </div>

          {/* Column 2: Collections */}
          <div>
            <h3 className="font-serif text-xs font-bold uppercase tracking-wider text-white mb-4">
              {t('nav.catalog')}
            </h3>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/catalog?category=LUXURY" className="hover:text-gold-400 transition">
                  {t('nav.luxury')}
                </Link>
              </li>
              <li>
                <Link to="/catalog?category=SPORTS" className="hover:text-gold-400 transition">
                  {t('nav.sports')}
                </Link>
              </li>
              <li>
                <Link to="/catalog?category=DRESS" className="hover:text-gold-400 transition">
                  {t('nav.dress')}
                </Link>
              </li>
              <li>
                <Link to="/catalog?category=DAILY" className="hover:text-gold-400 transition">
                  {t('nav.daily')}
                </Link>
              </li>
              <li>
                <Link to="/catalog" className="hover:text-gold-400 transition">
                  {t('common.viewAll')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Client Services */}
          <div>
            <h3 className="font-serif text-xs font-bold uppercase tracking-wider text-white mb-4">
              {t('footer.careTitle')}
            </h3>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/profile" className="hover:text-gold-400 transition">
                  {t('profile.title')}
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-gold-400 transition">
                  {t('nav.wishlist')}
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-gold-400 transition">
                  {t('nav.cart')}
                </Link>
              </li>
              <li>
                <Link to="/order-confirmation" className="hover:text-gold-400 transition">
                  {t('footer.trackOrder')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Boutique Details */}
          <div className="space-y-3">
            <h3 className="font-serif text-xs font-bold uppercase tracking-wider text-white mb-4">
              {t('footer.boutiqueTitle')}
            </h3>
            <div className="space-y-2 text-xs text-stone-400">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-gold-400 flex-shrink-0 mt-0.5" />
                <span>{t('footer.addressLine')}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-gold-400 flex-shrink-0" />
                <span>+993 (12) 48-00-00</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-gold-400 flex-shrink-0" />
                <span>concierge@sagat.tm</span>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-obsidian-800 text-center sm:text-left text-xs text-stone-400">
          <p>© {new Date().getFullYear()} {t('footer.copyrightBrand')} {t('footer.allRightsReserved')}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
