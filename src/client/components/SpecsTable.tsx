import React from 'react';
import { Watch } from '../../shared/types';
import { useI18n } from '../context/I18nContext';

export interface SpecsTableProps {
  watch: Watch;
}

export const SpecsTable: React.FC<SpecsTableProps> = ({ watch }) => {
  const { t } = useI18n();

  const specGroups = [
    {
      groupTitle: t('product.specsMovement'),
      items: [
        { label: t('product.movement'), value: t(`catalog.movements.${watch.movement}`) !== `catalog.movements.${watch.movement}` ? t(`catalog.movements.${watch.movement}`) : watch.movement },
        { label: t('product.caliber'), value: watch.caliber || '—' },
        { label: t('product.powerReserve'), value: watch.powerReserve || '—' },
        { label: t('product.origin'), value: watch.countryOfOrigin || '—' },
      ],
    },
    {
      groupTitle: t('product.specsCase'),
      items: [
        { label: t('product.caseMaterial'), value: watch.caseMaterial || t('product.materialFallback') },
        { label: t('product.caseDiameter'), value: `${watch.caseDiameter} mm` },
        { label: t('product.caseThickness'), value: `${watch.caseThickness} mm` },
        { label: t('product.lugWidth'), value: `${watch.lugWidth} mm` },
        { label: t('product.lugToLug'), value: watch.lugToLug ? `${watch.lugToLug} mm` : '—' },
        { label: t('product.caseback'), value: watch.caseback || '—' },
        { label: t('product.bezel'), value: watch.bezelType || '—' },
      ],
    },
    {
      groupTitle: t('product.specsDial'),
      items: [
        { label: t('product.dialColor'), value: watch.dialColor || '—' },
        { label: t('product.crystal'), value: t(`catalog.crystals.${watch.crystalType}`) !== `catalog.crystals.${watch.crystalType}` ? t(`catalog.crystals.${watch.crystalType}`) : watch.crystalType },
      ],
    },
    {
      groupTitle: t('product.specsStrap'),
      items: [
        { label: t('product.strap'), value: t(`catalog.straps.${watch.strapMaterial}`) !== `catalog.straps.${watch.strapMaterial}` ? t(`catalog.straps.${watch.strapMaterial}`) : watch.strapMaterial },
        { label: t('product.strapColor'), value: watch.strapColor || '—' },
        { label: t('product.clasp'), value: watch.claspType || '—' },
      ],
    },
    {
      groupTitle: t('product.specsFunctions'),
      items: [
        {
          label: t('product.waterResistance'),
          value: `${watch.waterResistanceATM} ATM (${watch.waterResistanceMeters || watch.waterResistanceATM * 10}m)`,
        },
        {
          label: t('product.functions'),
          value: Array.isArray(watch.functions) && watch.functions.length > 0 ? watch.functions.join(', ') : t('product.dialFallback'),
        },
        {
          label: t('product.warranty'),
          value: t('product.officialGuarantee', { years: watch.warrantyYears }),
        },
        {
          label: t('product.reference'),
          value: watch.referenceNumber || '—',
        },
      ],
    },
  ];

  return (
    <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900/60 p-6 md:p-8 backdrop-blur-sm">
      <h2 className="font-serif text-2xl font-bold text-white mb-6">
        {t('product.specifications')}
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {specGroups.map((group, gIdx) => (
          <div key={gIdx} className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gold-400 border-b border-obsidian-800 pb-2">
              {group.groupTitle}
            </h3>
            <dl className="divide-y divide-obsidian-800/60">
              {group.items.map((item, iIdx) => (
                <div key={iIdx} className="flex justify-between py-2 text-xs sm:text-sm">
                  <dt className="text-stone-400">{item.label}</dt>
                  <dd className="font-medium text-stone-100 text-right">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </div>
  );
};

export const TechSpecsTable = SpecsTable;
export default SpecsTable;
