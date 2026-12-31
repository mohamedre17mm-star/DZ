import { useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import {
  AMENITY_LABELS,
  COPY,
  PROPERTY_TYPE_LABELS,
} from '../data/i18n';
import {
  FEATURED_WILAYA_CODES,
  PRIMARY_FILTER_AMENITIES,
  PROPERTY_TYPES,
  WILAYAS,
} from '../data/wilayas';
import type { AmenityKey, Language, PropertyType, SearchFilters } from '../types';

interface SearchBarProps {
  lang: Language;
  filters: SearchFilters;
  onChange: (next: SearchFilters) => void;
  onReset: () => void;
  resultsCount: number;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

const featuredWilayas = WILAYAS.filter((w) => FEATURED_WILAYA_CODES.includes(w.code)).sort(
  (a, b) => FEATURED_WILAYA_CODES.indexOf(a.code) - FEATURED_WILAYA_CODES.indexOf(b.code),
);
const otherWilayas = WILAYAS.filter((w) => !FEATURED_WILAYA_CODES.includes(w.code));

export function SearchBar({
  lang,
  filters,
  onChange,
  onReset,
  resultsCount,
  inputRef,
}: SearchBarProps) {
  const t = COPY[lang];
  const [showExtra, setShowExtra] = useState(false);

  const toggleAmenity = (key: AmenityKey) => {
    const exists = filters.amenities.includes(key);
    const amenities = exists
      ? filters.amenities.filter((a) => a !== key)
      : [...filters.amenities, key];
    onChange({ ...filters, amenities });
  };

  const hasActiveFilters = Boolean(
    filters.wilayaCode ||
      filters.type ||
      filters.maxPrice ||
      filters.minRooms ||
      filters.familiesFilter !== 'all' ||
      filters.amenities.length > 0 ||
      filters.discountsOnly ||
      filters.query.trim(),
  );

  return (
    <section
      aria-label={t.searchBtn}
      className="bg-white border border-[#E6EBF0] rounded-2xl p-3 md:p-4 shadow-lg shadow-slate-900/6"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
        <div className="lg:col-span-4 relative">
          <Search
            className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder={t.searchPlaceholder}
            className="w-full min-h-[44px] ps-10 pe-3 rounded-xl bg-[#F7F9FB] border border-transparent focus:bg-white focus:border-[#0A58CA] text-sm text-[#0F172A] placeholder:text-[#64748B] transition-colors"
          />
        </div>

        <div className="lg:col-span-3">
          <select
            aria-label={t.fieldWilaya}
            value={filters.wilayaCode}
            onChange={(e) => onChange({ ...filters, wilayaCode: e.target.value })}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#F7F9FB] border border-transparent focus:bg-white focus:border-[#0A58CA] text-sm text-[#0F172A] transition-colors cursor-pointer"
          >
            <option value="">{t.allWilayas}</option>
            <optgroup label={t.featuredWilayasGroup}>
              {featuredWilayas.map((w) => (
                <option key={w.code} value={w.code}>
                  {w.code} — {lang === 'ar' ? w.nameAr : w.nameFr}
                </option>
              ))}
            </optgroup>
            <optgroup label={t.otherWilayasGroup}>
              {otherWilayas.map((w) => (
                <option key={w.code} value={w.code}>
                  {w.code} — {lang === 'ar' ? w.nameAr : w.nameFr}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            aria-label={t.fieldType}
            value={filters.type}
            onChange={(e) => onChange({ ...filters, type: e.target.value as PropertyType | '' })}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#F7F9FB] border border-transparent focus:bg-white focus:border-[#0A58CA] text-sm text-[#0F172A] transition-colors cursor-pointer"
          >
            <option value="">{t.allTypes}</option>
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {PROPERTY_TYPE_LABELS[type][lang]}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowExtra((s) => !s)}
            className={`flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              showExtra || filters.amenities.length > 0 || filters.maxPrice || filters.minRooms || filters.familiesFilter !== 'all'
                ? 'border-[#0A58CA] bg-[#EEF4FF] text-[#0A58CA]'
                : 'border-[#E6EBF0] bg-white text-[#475569] hover:border-[#0A58CA]/50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>
              {t.extraFilters}
              {filters.amenities.length > 0 ? ` (${filters.amenities.length})` : ''}
            </span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              aria-label={t.resetFilters}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#E6EBF0] text-[#5B6779] hover:text-[#BE123C] hover:border-[#BE123C]/40 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {showExtra && (
        <div className="mt-3 pt-3 border-t border-[#E6EBF0] space-y-3 animate-fade-up">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label={t.maxPrice}
              value={filters.maxPrice}
              onChange={(e) =>
                onChange({
                  ...filters,
                  maxPrice: e.target.value ? Number(e.target.value) : '',
                })
              }
              className="min-h-[40px] px-3 rounded-xl bg-[#F7F9FB] text-xs font-medium text-[#0F172A] tabular-nums cursor-pointer"
            >
              <option value="">{t.priceAny}</option>
              <option value="6000">≤ 6 000 {t.currency}</option>
              <option value="10000">≤ 10 000 {t.currency}</option>
              <option value="15000">≤ 15 000 {t.currency}</option>
              <option value="20000">≤ 20 000 {t.currency}</option>
              <option value="35000">≤ 35 000 {t.currency}</option>
            </select>

            <select
              aria-label={t.roomsLabel}
              value={filters.minRooms}
              onChange={(e) =>
                onChange({
                  ...filters,
                  minRooms: e.target.value ? Number(e.target.value) : '',
                })
              }
              className="min-h-[40px] px-3 rounded-xl bg-[#F7F9FB] text-xs font-medium text-[#0F172A] tabular-nums cursor-pointer"
            >
              <option value="">{t.roomsAny}</option>
              <option value="1">1+ {t.roomSingle}</option>
              <option value="2">2+ {t.roomsUnit}</option>
              <option value="3">3+ {t.roomsUnit}</option>
              <option value="4">4+ {t.roomsUnit}</option>
            </select>

            <div className="inline-flex items-center p-1 rounded-xl bg-[#F7F9FB]">
              {(
                [
                  { value: 'all', label: t.audienceAll },
                  { value: 'families', label: t.audienceFamilies },
                  { value: 'everyone', label: t.audienceEveryone },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ ...filters, familiesFilter: opt.value })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer min-h-[32px] ${
                    filters.familiesFilter === opt.value
                      ? 'bg-white text-[#0F172A] shadow-xs font-semibold'
                      : 'text-[#5B6779] hover:text-[#0F172A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <span className="ms-auto text-xs font-medium text-[#64748B] tabular-nums">
              {resultsCount} {t.resultsCount}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRIMARY_FILTER_AMENITIES.map((key) => {
              const active = filters.amenities.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleAmenity(key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer min-h-[36px] ${
                    active
                      ? 'bg-[#0A58CA] border-[#0A58CA] text-white'
                      : 'bg-white border-[#E6EBF0] text-[#475569] hover:border-[#0A58CA]/60'
                  }`}
                >
                  {AMENITY_LABELS[key][lang]}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
