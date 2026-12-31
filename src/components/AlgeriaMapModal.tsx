import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Fuel, MapPin, Navigation, X } from 'lucide-react';
import { COPY, formatPrice } from '../data/i18n';
import { WILAYA_COORDS, estimateTripBetweenWilayas } from '../data/wilayaCoords';
import { WILAYAS, getWilayaLabel } from '../data/wilayas';
import type { Language, Listing } from '../types';

interface AlgeriaMapModalProps {
  lang: Language;
  listings: Listing[];
  onClose: () => void;
  onExploreWilaya: (code: string) => void;
}

type RegionFilter = 'all' | 'coast' | 'north' | 'highlands' | 'sahara';

// Approximate geographic outline of Algeria projected to SVG viewBox (0..500 x 0..480)
const LON_MIN = -9.2;
const LON_MAX = 12.2;
const LAT_MIN = 18.6;
const LAT_MAX = 37.6;

function project(lat: number, lon: number): [number, number] {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * 460 + 20;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * 430 + 25;
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}

const ALGERIA_OUTLINE_COORDS: Array<[number, number]> = [
  [35.1, -2.2],
  [35.7, -0.7],
  [36.7, 3.0],
  [36.9, 5.8],
  [36.9, 8.6],
  [34.5, 8.2],
  [32.5, 9.6],
  [30.0, 9.5],
  [26.5, 9.8],
  [24.5, 11.9],
  [23.5, 11.5],
  [19.5, 5.8],
  [19.0, 3.4],
  [21.2, 0.8],
  [25.0, -4.5],
  [27.3, -8.6],
  [29.5, -6.5],
  [31.5, -3.5],
  [33.2, -1.8],
];

const FEATURED_MAP_CODES = [
  '16',
  '18',
  '06',
  '31',
  '23',
  '21',
  '42',
  '13',
  '25',
  '24',
  '19',
  '47',
  '49',
  '11',
  '56',
  '07',
  '52',
];

export function AlgeriaMapModal({
  lang,
  listings,
  onClose,
  onExploreWilaya,
}: AlgeriaMapModalProps) {
  const t = COPY[lang];
  const [region, setRegion] = useState<RegionFilter>('all');
  const [fromCode, setFromCode] = useState('16');
  const [selectedCode, setSelectedCode] = useState('18');

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const outlinePath = useMemo(() => {
    return (
      ALGERIA_OUTLINE_COORDS.map(([lat, lon], idx) => {
        const [x, y] = project(lat, lon);
        return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
      }).join(' ') + ' Z'
    );
  }, []);

  const listingStats = useMemo(() => {
    const map: Record<string, { count: number; totalPrice: number }> = {};
    for (const l of listings) {
      if (!map[l.wilayaCode]) map[l.wilayaCode] = { count: 0, totalPrice: 0 };
      map[l.wilayaCode].count += 1;
      map[l.wilayaCode].totalPrice += l.pricePerNight;
    }
    return map;
  }, [listings]);

  const visiblePins = useMemo(() => {
    return WILAYAS.filter((w) => {
      const isFeatured = FEATURED_MAP_CODES.includes(w.code);
      const hasListings = Boolean(listingStats[w.code]?.count);
      if (!isFeatured && !hasListings && region === 'all') return false;
      if (region !== 'all' && w.region !== region) return false;
      return Boolean(WILAYA_COORDS[w.code]);
    });
  }, [region, listingStats]);

  const selectedWilaya = WILAYAS.find((w) => w.code === selectedCode) ?? WILAYAS[17];
  const selectedStat = listingStats[selectedWilaya.code];
  const avgPrice = selectedStat ? Math.round(selectedStat.totalPrice / selectedStat.count) : 0;
  const tripInfo = estimateTripBetweenWilayas(fromCode, selectedWilaya.code);
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const regionTabs: Array<{ key: RegionFilter; ar: string; fr: string }> = [
    { key: 'all', ar: 'الكل', fr: 'Tout' },
    { key: 'coast', ar: 'الساحل', fr: 'Côte' },
    { key: 'north', ar: 'الشمال', fr: 'Nord' },
    { key: 'highlands', ar: 'الهضاب', fr: 'Hauts plateaux' },
    { key: 'sahara', ar: 'الصحراء', fr: 'Sahara' },
  ];

  const regionLabel = (r?: string) => {
    if (r === 'coast') return lang === 'ar' ? 'ساحلية' : 'Côtière';
    if (r === 'sahara') return lang === 'ar' ? 'صحراوية' : 'Saharienne';
    if (r === 'highlands') return lang === 'ar' ? 'هضاب عليا' : 'Hauts plateaux';
    return lang === 'ar' ? 'شمالية' : 'Nord';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/65 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'خريطة الجزائر التفاعلية' : 'Carte interactive d’Algérie'}
    >
      <div className="min-h-full flex items-start md:items-center justify-center p-0 md:p-6">
        <div className="w-full max-w-5xl bg-[#F7F9FB] md:rounded-3xl border border-[#E6EBF0] shadow-2xl overflow-hidden animate-fade-up">
          {/* Header */}
          <div className="px-5 md:px-7 py-4 bg-[#0F172A] text-white flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold text-[#93C5FD]">
                {lang === 'ar' ? 'استكشاف جغرافي لـ 58 ولاية' : 'Exploration des 58 wilayas'}
              </p>
              <h2 className="text-xl md:text-2xl font-bold font-display">
                {lang === 'ar' ? 'خريطة الجزائر السياحية التفاعلية' : 'Carte touristique d’Algérie'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Map Canvas */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap gap-2">
                {regionTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setRegion(tab.key)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                      region === tab.key
                        ? 'bg-[#0A58CA] border-[#0A58CA] text-white'
                        : 'bg-white border-[#E6EBF0] text-[#0F172A] hover:border-[#0A58CA]'
                    }`}
                  >
                    {lang === 'ar' ? tab.ar : tab.fr}
                  </button>
                ))}
              </div>

              <div className="relative bg-[#1E293B] rounded-2xl border border-[#0A58CA]/40 overflow-hidden  p-2">
                <svg
                  viewBox="0 0 500 480"
                  className="w-full h-auto max-h-[420px] select-none"
                  role="img"
                  aria-label="Algeria silhouette map"
                >
                  {/* Mediterranean top band */}
                  <rect x="0" y="0" width="500" height="58" fill="#0A58CA" opacity="0.25" />
                  <path
                    d={outlinePath}
                    fill="#104F55"
                    stroke="#93C5FD"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />

                  {/* Subtle horizontal desert latitude line */}
                  <line
                    x1="35"
                    y1="150"
                    x2="455"
                    y2="150"
                    stroke="#93C5FD"
                    strokeWidth="0.7"
                    strokeDasharray="4 6"
                    opacity="0.35"
                  />

                  {/* Interactive Wilaya Pins */}
                  {visiblePins.map((w) => {
                    const coords = WILAYA_COORDS[w.code];
                    if (!coords) return null;
                    const [cx, cy] = project(coords[0], coords[1]);
                    const isSelected = w.code === selectedCode;
                    const count = listingStats[w.code]?.count ?? 0;

                    return (
                      <g
                        key={w.code}
                        transform={`translate(${cx}, ${cy})`}
                        onClick={() => setSelectedCode(w.code)}
                        className="cursor-pointer"
                      >
                        {isSelected && (
                          <circle r="15" fill="#93C5FD" opacity="0.25" />
                        )}
                        <circle
                          r={isSelected ? 8 : count > 0 ? 6.5 : 4.5}
                          fill={isSelected ? '#93C5FD' : count > 0 ? '#F7F9FB' : '#8FC1C4'}
                          stroke="#0F172A"
                          strokeWidth="1.5"
                        />
                        {(isSelected || (region !== 'all' && visiblePins.length <= 16)) && (
                          <text
                            y={-12}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="700"
                            fill="#F7F9FB"
                            style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
                          >
                            {lang === 'ar' ? w.nameAr : w.nameFr}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>

                <div className="px-3 pb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#CBD5E1]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F7F9FB] inline-block" />
                    {lang === 'ar' ? 'ولايات بها عروض حالياً' : 'Wilayas avec offres'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#93C5FD] inline-block" />
                    {lang === 'ar' ? 'الولاية المختارة' : 'Sélectionnée'}
                  </span>
                </div>
              </div>
            </div>

            {/* Selected Wilaya Info Panel */}
            <aside className="lg:col-span-5 space-y-4">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#0A58CA] inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#0A58CA]" />
                      <span>
                        {lang === 'ar'
                          ? `ولاية رقم ${selectedWilaya.code} · ${regionLabel(selectedWilaya.region)}`
                          : `Wilaya ${selectedWilaya.code} · ${regionLabel(selectedWilaya.region)}`}
                      </span>
                    </p>
                    <h3 className="text-2xl font-bold font-display text-[#0F172A] mt-1">
                      {getWilayaLabel(selectedWilaya.code, lang)}
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E6EBF0]">
                  <div className="rounded-xl bg-[#F7F9FB] border border-[#E6EBF0] p-3">
                    <p className="text-[11px] text-[#5B6779]">
                      {lang === 'ar' ? 'العروض المتوفرة' : 'Offres actives'}
                    </p>
                    <p className="text-xl font-bold text-[#0A58CA] tabular-nums mt-0.5">
                      {selectedStat?.count ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F7F9FB] border border-[#E2E8F0] p-3">
                    <p className="text-[11px] text-[#0A58CA]">
                      {lang === 'ar' ? 'متوسط الليلة' : 'Prix moyen / nuit'}
                    </p>
                    <p className="text-lg font-bold text-[#0A58CA] tabular-nums mt-0.5">
                      {avgPrice > 0 ? `${formatPrice(avgPrice, lang)} ${t.currency}` : '—'}
                    </p>
                  </div>
                </div>

                {/* Live distance from selected departure wilaya */}
                <div className="pt-3 border-t border-[#E6EBF0] space-y-2.5">
                  <label
                    htmlFor="map-from-wilaya"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]"
                  >
                    <Navigation className="w-3.5 h-3.5 text-[#0A58CA]" />
                    <span>{lang === 'ar' ? 'احسب المسافة من:' : 'Distance depuis :'}</span>
                  </label>
                  <select
                    id="map-from-wilaya"
                    value={fromCode}
                    onChange={(e) => setFromCode(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-xs font-semibold text-[#0F172A]"
                  >
                    {WILAYAS.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} — {lang === 'ar' ? w.nameAr : w.nameFr}
                      </option>
                    ))}
                  </select>

                  {tripInfo && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#EEF4FF] border border-[#CBE0E1] px-3 py-2 text-xs text-[#0F172A] tabular-nums">
                      <span className="font-bold">
                        {tripInfo.distanceKm} {lang === 'ar' ? 'كم' : 'km'} ·{' '}
                        {tripInfo.durationHours > 0
                          ? `${tripInfo.durationHours}${lang === 'ar' ? 'س' : 'h'} ${tripInfo.durationMins}${lang === 'ar' ? 'د' : 'm'}`
                          : `${tripInfo.durationMins}m`}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0A58CA]">
                        <Fuel className="w-3.5 h-3.5" />
                        {formatPrice(tripInfo.fuelEssenceDzd, lang)} {t.currency}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onExploreWilaya(selectedWilaya.code);
                    onClose();
                  }}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0A58CA] hover:bg-[#084298] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span>
                    {lang === 'ar'
                      ? `تصفّح عروض ${getWilayaLabel(selectedWilaya.code, lang)}`
                      : `Voir les offres (${getWilayaLabel(selectedWilaya.code, lang)})`}
                  </span>
                  <ArrowIcon className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Wilaya Jump Grid */}
              <div className="bg-white border border-[#E6EBF0] rounded-2xl p-4 space-y-2.5">
                <p className="text-xs font-bold text-[#0F172A]">
                  {lang === 'ar' ? 'أشهر الولايات السياحية' : 'Destinations phares'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {FEATURED_MAP_CODES.slice(0, 12).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setSelectedCode(code)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                        selectedCode === code
                          ? 'bg-[#0F172A] border-[#0F172A] text-[#93C5FD]'
                          : 'bg-[#F7F9FB] border-[#E6EBF0] text-[#0F172A] hover:border-[#0A58CA]'
                      }`}
                    >
                      {getWilayaLabel(code, lang)}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
