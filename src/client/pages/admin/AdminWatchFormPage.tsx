import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Save, ArrowLeft, Upload, X, Image as ImageIcon } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../utils/api';
import {
  Watch,
  WatchCategory,
  MovementType,
  StrapMaterial,
  CrystalType,
  GenderTarget,
} from '../../../shared/types';

export const AdminWatchFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { t } = useI18n();
  const { isAuthenticated, isAdmin } = useAuth();

  const [loading, setLoading] = useState<boolean>(isEditMode);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [brand, setBrand] = useState<string>('');
  const [modelName, setModelName] = useState<string>('');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [category, setCategory] = useState<WatchCategory>('LUXURY');
  const [gender, setGender] = useState<GenderTarget>('UNISEX');
  const [movement, setMovement] = useState<MovementType>('AUTOMATIC');
  const [caliber, setCaliber] = useState<string>('Caliber 3235');
  const [powerReserve, setPowerReserve] = useState<string>('70 hours');
  const [caseMaterial, setCaseMaterial] = useState<string>('Stainless Steel');
  const [caseDiameter, setCaseDiameter] = useState<string>('40');
  const [caseThickness, setCaseThickness] = useState<string>('11.5');
  const [lugWidth, setLugWidth] = useState<string>('20');
  const [waterResistanceATM, setWaterResistanceATM] = useState<string>('10');
  const [dialColor, setDialColor] = useState<string>('Black');
  const [crystalType, setCrystalType] = useState<CrystalType>('SAPPHIRE');
  const [strapMaterial, setStrapMaterial] = useState<StrapMaterial>('STEEL');
  const [strapColor, setStrapColor] = useState<string>('Silver');
  const [warrantyYears, setWarrantyYears] = useState<string>('5');
  const [countryOfOrigin, setCountryOfOrigin] = useState<string>('Switzerland');
  const [priceTMT, setPriceTMT] = useState<string>('12500');
  const [originalPriceTMT, setOriginalPriceTMT] = useState<string>('');
  const [stockCount, setStockCount] = useState<string>('5');
  const [isFeatured, setIsFeatured] = useState<boolean>(false);
  const [thumbnailUrl, setThumbnailUrl] = useState<string>('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState<boolean>(false);
  const [descriptionTk, setDescriptionTk] = useState<string>('');
  const [descriptionRu, setDescriptionRu] = useState<string>('');
  const [descriptionEn, setDescriptionEn] = useState<string>('');

  useEffect(() => {
    if (!isEditMode || !id || !isAuthenticated || !isAdmin) return;

    let cancelled = false;
    const loadWatch = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<Watch & { watch?: Watch }>(`/watches/${id}`);
        const w: Watch = (res as any).watch || res;
        if (cancelled || !w) return;

        setBrand(w.brand || '');
        setModelName(w.modelName || '');
        setReferenceNumber(w.referenceNumber || '');
        setCategory((w.category as WatchCategory) || 'LUXURY');
        setGender((w.gender as GenderTarget) || 'UNISEX');
        setMovement((w.movement as MovementType) || 'AUTOMATIC');
        setCaliber(w.caliber || '');
        setPowerReserve(w.powerReserve || '');
        setCaseMaterial(w.caseMaterial || '');
        setCaseDiameter(String(w.caseDiameter ?? 40));
        setCaseThickness(String(w.caseThickness ?? 11.5));
        setLugWidth(String(w.lugWidth ?? 20));
        setWaterResistanceATM(String(w.waterResistanceATM ?? 10));
        setDialColor(w.dialColor || '');
        setCrystalType((w.crystalType as CrystalType) || 'SAPPHIRE');
        setStrapMaterial((w.strapMaterial as StrapMaterial) || 'STEEL');
        setStrapColor(w.strapColor || '');
        setWarrantyYears(String(w.warrantyYears ?? 2));
        setCountryOfOrigin(w.countryOfOrigin || 'Switzerland');
        setPriceTMT(String(w.priceTMT ?? 0));
        setOriginalPriceTMT(w.originalPriceTMT ? String(w.originalPriceTMT) : '');
        setStockCount(String(w.stockCount ?? 0));
        setIsFeatured(Boolean(w.isFeatured));
        setThumbnailUrl(w.thumbnailUrl || '');
        setImageUrls(Array.isArray(w.imageUrls) ? w.imageUrls.filter(Boolean) : w.thumbnailUrl ? [w.thumbnailUrl] : []);
        setDescriptionTk(w.descriptionTk || '');
        setDescriptionRu(w.descriptionRu || '');
        setDescriptionEn(w.descriptionEn || '');
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || t('errors.notFound'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadWatch();
    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isAuthenticated, isAdmin, t]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingPhoto(true);
    setError(null);

    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read image file'));
          reader.readAsDataURL(file);
        });

        const res = await api.post<{ url: string }>('/admin/uploads', {
          dataBase64: dataUrl,
          fileName: file.name,
        });
        if (res?.url) {
          uploadedUrls.push(res.url);
        }
      }

      if (uploadedUrls.length > 0) {
        setThumbnailUrl((prev) => prev.trim() || uploadedUrls[0]);
        setImageUrls((prev) => Array.from(new Set([...prev, ...uploadedUrls])));
      }
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleRemoveGalleryImage = (urlToRemove: string) => {
    setImageUrls((prev) => {
      const next = prev.filter((u) => u !== urlToRemove);
      if (thumbnailUrl === urlToRemove) {
        setThumbnailUrl(next[0] || '');
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!brand.trim() || !modelName.trim()) {
      setError(t('errors.required'));
      return;
    }

    const cleanThumb = thumbnailUrl.trim() || imageUrls[0] || '';
    const mergedGallery = Array.from(
      new Set([cleanThumb, ...imageUrls.map((u) => u.trim())].filter(Boolean))
    );

    const payload = {
      brand: brand.trim(),
      modelName: modelName.trim(),
      referenceNumber: referenceNumber.trim() || `SGT-${Date.now()}`,
      category,
      gender,
      movement,
      caliber: caliber.trim() || 'Standard',
      powerReserve: powerReserve.trim() || '42 hours',
      caseMaterial: caseMaterial.trim() || 'Stainless Steel',
      caseDiameter: Number(caseDiameter) || 40,
      caseThickness: Number(caseThickness) || 11.5,
      lugWidth: Number(lugWidth) || 20,
      waterResistanceATM: Number(waterResistanceATM) || 5,
      waterResistanceMeters: (Number(waterResistanceATM) || 5) * 10,
      dialColor: dialColor.trim() || 'Black',
      crystalType,
      strapMaterial,
      strapColor: strapColor.trim() || 'Black',
      warrantyYears: Number(warrantyYears) || 2,
      countryOfOrigin: countryOfOrigin.trim() || 'Switzerland',
      priceTMT: Number(priceTMT) || 0,
      originalPriceTMT: originalPriceTMT ? Number(originalPriceTMT) : undefined,
      stockCount: Math.max(0, Math.floor(Number(stockCount) || 0)),
      isFeatured,
      thumbnailUrl: cleanThumb,
      imageUrls: mergedGallery,
      descriptionTk: descriptionTk.trim(),
      descriptionRu: descriptionRu.trim(),
      descriptionEn: descriptionEn.trim(),
    };

    setSaving(true);
    try {
      if (isEditMode && id) {
        await api.put(`/admin/watches/${id}`, payload);
      } else {
        await api.post('/admin/watches', payload);
      }
      navigate('/admin/watches');
    } catch (err: any) {
      setError(err.message || t('errors.generic'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title={isEditMode ? t('admin.editWatch') : t('admin.addNewWatch')}
      actions={
        <Link
          to="/admin/watches"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-obsidian-800 bg-obsidian-900 hover:border-gold-500/30 text-xs font-semibold text-stone-300 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('common.back')}</span>
        </Link>
      }
    >
      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-stone-400 text-sm">{t('common.loading')}</div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-obsidian-800 bg-obsidian-900 p-6 sm:p-8 shadow-xl space-y-6"
        >
          {/* Basic Identity & Pricing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                {t('catalog.filterBrand')} *
              </label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                {t('admin.table.model')} *
              </label>
              <input
                type="text"
                required
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                {t('product.reference')}
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                {t('admin.table.price')} *
              </label>
              <input
                type="number"
                required
                min={0}
                step="0.01"
                value={priceTMT}
                onChange={(e) => setPriceTMT(e.target.value)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-gold-400 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                {t('admin.table.stock')} *
              </label>
              <input
                type="number"
                required
                min={0}
                value={stockCount}
                onChange={(e) => setStockCount(e.target.value)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                {t('catalog.filterCategory')}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as WatchCategory)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
              >
                <option value="LUXURY">{t('catalog.categories.LUXURY')}</option>
                <option value="SPORTS">{t('catalog.categories.SPORTS')}</option>
                <option value="DRESS">{t('catalog.categories.DRESS')}</option>
                <option value="DAILY">{t('catalog.categories.DAILY')}</option>
              </select>
            </div>
          </div>

          {/* Technical Horological Specifications */}
          <div className="border-t border-obsidian-800 pt-6">
            <h3 className="font-serif text-sm font-bold text-gold-400 mb-4">
              {t('product.specifications')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  {t('product.movement')}
                </label>
                <select
                  value={movement}
                  onChange={(e) => setMovement(e.target.value as MovementType)}
                  className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
                >
                  <option value="AUTOMATIC">{t('catalog.movements.AUTOMATIC')}</option>
                  <option value="QUARTZ">{t('catalog.movements.QUARTZ')}</option>
                  <option value="MECHANICAL">{t('catalog.movements.MECHANICAL')}</option>
                  <option value="SOLAR">{t('catalog.movements.SOLAR')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  {t('product.caliber')}
                </label>
                <input
                  type="text"
                  value={caliber}
                  onChange={(e) => setCaliber(e.target.value)}
                  className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  {t('catalog.filterDiameter')}
                </label>
                <input
                  type="number"
                  min={15}
                  max={70}
                  step="0.1"
                  value={caseDiameter}
                  onChange={(e) => setCaseDiameter(e.target.value)}
                  className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  {t('product.waterResistance')} (ATM)
                </label>
                <input
                  type="number"
                  min={0}
                  value={waterResistanceATM}
                  onChange={(e) => setWaterResistanceATM(e.target.value)}
                  className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  {t('product.strap')}
                </label>
                <select
                  value={strapMaterial}
                  onChange={(e) => setStrapMaterial(e.target.value as StrapMaterial)}
                  className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
                >
                  <option value="STEEL">{t('catalog.straps.STEEL')}</option>
                  <option value="LEATHER">{t('catalog.straps.LEATHER')}</option>
                  <option value="TITANIUM">{t('catalog.straps.TITANIUM')}</option>
                  <option value="SILICONE">{t('catalog.straps.SILICONE')}</option>
                  <option value="FABRIC">{t('catalog.straps.FABRIC')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  {t('product.crystal')}
                </label>
                <select
                  value={crystalType}
                  onChange={(e) => setCrystalType(e.target.value as CrystalType)}
                  className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
                >
                  <option value="SAPPHIRE">{t('catalog.crystals.SAPPHIRE')}</option>
                  <option value="MINERAL">{t('catalog.crystals.MINERAL')}</option>
                  <option value="HARDLEX">{t('catalog.crystals.HARDLEX')}</option>
                  <option value="ACRYLIC">{t('catalog.crystals.ACRYLIC')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  {t('product.warranty')}
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={warrantyYears}
                  onChange={(e) => setWarrantyYears(e.target.value)}
                  className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  {t('product.origin')}
                </label>
                <input
                  type="text"
                  value={countryOfOrigin}
                  onChange={(e) => setCountryOfOrigin(e.target.value)}
                  className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Direct Photo Upload, Image URL & Featured Flag */}
          <div className="border-t border-obsidian-800 pt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div className="md:col-span-2 space-y-2">
                <label className="block text-xs font-semibold text-stone-300">
                  {t('admin.table.image')}
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <label className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gold-500/15 hover:bg-gold-500/25 border border-gold-500/35 text-gold-300 text-xs font-bold cursor-pointer transition whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? t('admin.uploadingPhoto') : t('admin.uploadPhotoBtn')}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={uploadingPhoto}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  <input
                    type="text"
                    placeholder="/uploads/... or https://..."
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white font-mono"
                  />
                </div>
                <p className="text-[11px] text-stone-500">{t('admin.uploadHint')}</p>
              </div>

              <div className="flex items-center gap-2 pb-6">
                <input
                  id="isFeatured"
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded border-obsidian-700 bg-obsidian-950 text-gold-500 focus:ring-gold-500"
                />
                <label htmlFor="isFeatured" className="text-xs font-semibold text-stone-200">
                  {t('home.featuredCollection')}
                </label>
              </div>
            </div>

            {/* Live Image Gallery Preview */}
            {(thumbnailUrl || imageUrls.length > 0) && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 mb-2 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-gold-400" />
                  <span>{t('admin.galleryPhotos')}</span>
                </p>
                <div className="flex flex-wrap gap-3">
                  {Array.from(new Set([thumbnailUrl, ...imageUrls].filter(Boolean))).map((imgUrl) => {
                    const isPrimary = imgUrl === thumbnailUrl;
                    return (
                      <div
                        key={imgUrl}
                        className={`relative group w-20 h-20 rounded-xl overflow-hidden border-2 transition ${
                          isPrimary ? 'border-gold-400 shadow-md shadow-gold-500/20' : 'border-obsidian-700'
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt="Watch preview"
                          onClick={() => setThumbnailUrl(imgUrl)}
                          className="w-full h-full object-cover cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveGalleryImage(imgUrl)}
                          title={t('admin.removePhoto')}
                          className="absolute top-1 right-1 p-1 rounded-full bg-black/75 text-rose-400 hover:text-white opacity-0 group-hover:opacity-100 transition"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Trilingual Descriptions (TK / RU / EN) */}
          <div className="border-t border-obsidian-800 pt-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                Türkmençe (TK)
              </label>
              <textarea
                rows={3}
                value={descriptionTk}
                onChange={(e) => setDescriptionTk(e.target.value)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                Русский (RU)
              </label>
              <textarea
                rows={3}
                value={descriptionRu}
                onChange={(e) => setDescriptionRu(e.target.value)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                English (EN)
              </label>
              <textarea
                rows={3}
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                className="w-full rounded-xl bg-obsidian-950 border border-obsidian-800 focus:border-gold-500 px-3.5 py-2 text-xs text-white"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="border-t border-obsidian-800 pt-6 flex items-center justify-end gap-3">
            <Link
              to="/admin/watches"
              className="px-5 py-2.5 rounded-xl border border-obsidian-700 text-xs font-semibold text-stone-300 hover:text-white transition"
            >
              {t('common.cancel')}
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 disabled:opacity-50 text-obsidian-950 font-bold text-xs transition shadow-lg shadow-gold-500/20"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? t('common.loading') : t('common.save')}</span>
            </button>
          </div>
        </form>
      )}
    </AdminLayout>
  );
};

export default AdminWatchFormPage;
