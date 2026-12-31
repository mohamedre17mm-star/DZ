import { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  MapPin,
  MessageCircle,
  Mountain,
  Sun,
  Users,
  Waves,
  X,
} from 'lucide-react';
import { COPY, formatPrice } from '../data/i18n';
import { getWilayaLabel } from '../data/wilayas';
import type { Language, Listing } from '../types';
import { SmartImage } from './SmartImage';

interface TripPlannerModalProps {
  lang: Language;
  listings: Listing[];
  onClose: () => void;
  onSelectListing: (listing: Listing) => void;
  onExploreWilaya: (code: string) => void;
}

type Vibe = 'beach' | 'sahara' | 'family' | 'thermal';

const VIBE_WILAYAS: Record<Vibe, string[]> = {
  beach: ['18', '06', '21', '23', '31', '42'],
  sahara: ['49', '11', '47', '56', '52'],
  family: ['42', '18', '06', '31', '16', '47'],
  thermal: ['24', '19', '07', '40'],
};

const VIBE_IDEAS: Record<Vibe, { ar: string[]; fr: string[] }> = {
  beach: {
    ar: [
      'اليوم 1: الوصول والاستقرار قرب الكورنيش وجولة مسائية على البحر',
      'اليوم 2: سباحة صباحية في الشاطئ + غداء سمك طازج في الميناء',
      'اليوم 3: زيارة المغارات أو الغابات الصنوبرية والتقاط صور الغروب',
    ],
    fr: [
      'Jour 1 : Installation près de la corniche et balade face à la mer',
      'Jour 2 : Baignade matinale et déjeuner poisson frais au port',
      'Jour 3 : Visite des grottes/forêts côtières et coucher de soleil',
    ],
  },
  sahara: {
    ar: [
      'اليوم 1: الوصول، استكشاف القصر القديم وشاي صحراوي عند الغروب',
      'اليوم 2: رحلة نحو الكثبان الرملية والواحات والبحيرات المالحة',
      'اليوم 3: التسوق في السوق التقليدي وشراء التمر والصناعات اليدوية',
    ],
    fr: [
      'Jour 1 : Arrivée, vieux ksar et thé saharien au coucher du soleil',
      'Jour 2 : Excursion dans les dunes, oasis et sebkha',
      'Jour 3 : Souk traditionnel, dattes et artisanat local',
    ],
  },
  family: {
    ar: [
      'اليوم 1: استلام سكن عائلي هادئ وجولة ترفيهية مع الأطفال',
      'اليوم 2: زيارة المواقع التاريخية والحدائق أو الشواطئ العائلية',
      'اليوم 3: نزهة مفتوحة وتناول وجبة تقليدية قبل العودة',
    ],
    fr: [
      'Jour 1 : Installation dans un logement calme et sortie en famille',
      'Jour 2 : Découverte du patrimoine historique ou plage familiale',
      'Jour 3 : Promenade nature et déjeuner local avant le retour',
    ],
  },
  thermal: {
    ar: [
      'اليوم 1: الاستقرار والراحة وتجربة أول جلسة مياه معدنية دافئة',
      'اليوم 2: حمام علاجي صباحي + جولة في الشلالات الكلسية والطبيعة',
      'اليوم 3: استرخاء أخير وتناول مأكولات الهضاب قبل المغادرة',
    ],
    fr: [
      'Jour 1 : Arrivée reposante et premier bain thermal naturel',
      'Jour 2 : Séance matinale bien-être et cascades minérales',
      'Jour 3 : Détente finale et spécialités locales',
    ],
  },
};

export function TripPlannerModal({
  lang,
  listings,
  onClose,
  onSelectListing,
  onExploreWilaya,
}: TripPlannerModalProps) {
  const t = COPY[lang];
  const [totalBudget, setTotalBudget] = useState(60000);
  const [days, setDays] = useState(4);
  const [travelers, setTravelers] = useState(4);
  const [vibe, setVibe] = useState<Vibe>('beach');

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

  const housingBudget = Math.round(totalBudget * 0.55);
  const foodBudget = Math.round(totalBudget * 0.2);
  const transportBudget = Math.round(totalBudget * 0.15);
  const activitiesBudget = Math.round(totalBudget * 0.1);
  const maxPerNight = Math.round(housingBudget / Math.max(1, days - 1));
  const perPerson = Math.round(totalBudget / Math.max(1, travelers));

  const recommendedWilayas = VIBE_WILAYAS[vibe];

  const matchingListings = useMemo(() => {
    return listings
      .filter(
        (l) =>
          (recommendedWilayas.includes(l.wilayaCode) || l.pricePerNight <= maxPerNight) &&
          l.pricePerNight <= maxPerNight * 1.25,
      )
      .sort((a, b) => {
        const aHit = recommendedWilayas.includes(a.wilayaCode) ? 0 : 1;
        const bHit = recommendedWilayas.includes(b.wilayaCode) ? 0 : 1;
        if (aHit !== bHit) return aHit - bHit;
        return a.pricePerNight - b.pricePerNight;
      })
      .slice(0, 3);
  }, [listings, recommendedWilayas, maxPerNight]);

  const shareText =
    lang === 'ar'
      ? `خطة عطلتنا على DZ Booking:\n• الوجهة المقترحة: ${recommendedWilayas.slice(0, 3).map((c) => getWilayaLabel(c, 'ar')).join('، ')}\n• المدة: ${days} أيام (${travelers} أشخاص)\n• الميزانية الإجمالية: ${formatPrice(totalBudget, 'ar')} دج (${formatPrice(perPerson, 'ar')} دج للشخص)\n• حد الإقامة المقترح: ${formatPrice(maxPerNight, 'ar')} دج/الليلة`
      : `Notre plan de séjour sur DZ Booking :\n• Destinations : ${recommendedWilayas.slice(0, 3).map((c) => getWilayaLabel(c, 'fr')).join(', ')}\n• Durée : ${days} jours (${travelers} pers.)\n• Budget total : ${formatPrice(totalBudget, 'fr')} DA (${formatPrice(perPerson, 'fr')} DA/pers.)\n• Max logement : ${formatPrice(maxPerNight, 'fr')} DA/nuit`;

  const shareUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const vibes: Array<{ key: Vibe; labelAr: string; labelFr: string; icon: typeof Waves }> = [
    { key: 'beach', labelAr: 'بحر وشواطئ', labelFr: 'Plages', icon: Waves },
    { key: 'sahara', labelAr: 'صحراء وواحات', labelFr: 'Sahara', icon: Sun },
    { key: 'family', labelAr: 'عائلي هادئ', labelFr: 'Famille', icon: Users },
    { key: 'thermal', labelAr: 'حمامات معدنية', labelFr: 'Thermes', icon: Mountain },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'مخطط العطلة الذكي' : 'Planificateur de séjour'}
    >
      <div className="min-h-full flex items-start md:items-center justify-center p-0 md:p-6">
        <div className="w-full max-w-4xl bg-[#F7F9FB] md:rounded-3xl border border-[#E6EBF0] shadow-2xl overflow-hidden animate-fade-up">
          {/* Header */}
          <div className="px-5 md:px-7 py-5 bg-[#0F172A] text-white flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold text-[#93C5FD] tracking-wide flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar' ? 'أداة حصرية لديزاد بوكينغ' : 'Outil exclusif DZ Booking'}
                </span>
              </p>
              <h2 className="mt-1 text-2xl md:text-3xl font-bold font-display">
                {lang === 'ar'
                  ? 'مخطط العطلة والميزانية في الجزائر'
                  : 'Planificateur de séjour & budget'}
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

          <div className="p-5 md:p-7 space-y-6">
            {/* Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <div className="md:col-span-6 space-y-4">
                <div>
                  <span className="block text-xs font-bold text-[#0F172A] mb-2">
                    {lang === 'ar' ? 'اختر جوّ رحلتك' : 'Ambiance souhaitée'}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {vibes.map((item) => {
                      const Icon = item.icon;
                      const active = vibe === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setVibe(item.key)}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0A58CA] border-[#0A58CA] text-white'
                              : 'bg-white border-[#E6EBF0] text-[#0F172A] hover:border-[#0A58CA]'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{lang === 'ar' ? item.labelAr : item.labelFr}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#0F172A]">
                      {lang === 'ar' ? 'الميزانية الإجمالية' : 'Budget total'}
                    </span>
                    <span className="font-bold text-[#0A58CA] tabular-nums">
                      {formatPrice(totalBudget, lang)} {t.currency}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15000}
                    max={250000}
                    step={5000}
                    value={totalBudget}
                    onChange={(e) => setTotalBudget(Number(e.target.value))}
                    className="w-full accent-[#0A58CA] cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-[#0F172A]">
                        {lang === 'ar' ? 'المدة (أيام)' : 'Durée (jours)'}
                      </span>
                      <span className="font-bold tabular-nums text-[#0A58CA]">{days}</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={14}
                      value={days}
                      onChange={(e) => setDays(Number(e.target.value))}
                      className="w-full accent-[#0A58CA] cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-[#0F172A]">
                        {lang === 'ar' ? 'الأشخاص' : 'Voyageurs'}
                      </span>
                      <span className="font-bold tabular-nums text-[#0A58CA]">{travelers}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={travelers}
                      onChange={(e) => setTravelers(Number(e.target.value))}
                      className="w-full accent-[#0A58CA] cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Computed Budget Breakdown */}
              <div className="md:col-span-6 bg-white border border-[#E6EBF0] rounded-2xl p-5 space-y-4">
                <div className="flex items-baseline justify-between border-b border-[#E6EBF0] pb-3">
                  <div>
                    <p className="text-xs text-[#5B6779]">
                      {lang === 'ar' ? 'الحد المقترح لليلة الواحدة' : 'Budget logement / nuit'}
                    </p>
                    <p className="text-2xl font-bold text-[#0A58CA] tabular-nums">
                      {formatPrice(maxPerNight, lang)} {t.currency}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="text-xs text-[#5B6779]">
                      {lang === 'ar' ? 'حصة الفرد' : 'Par personne'}
                    </p>
                    <p className="text-base font-bold text-[#084298] tabular-nums">
                      {formatPrice(perPerson, lang)} {t.currency}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  {[
                    {
                      label: lang === 'ar' ? 'الإقامة (55%)' : 'Hébergement (55%)',
                      val: housingBudget,
                      pct: 55,
                      color: 'bg-[#0A58CA]',
                    },
                    {
                      label: lang === 'ar' ? 'الأكل والمطاعم (20%)' : 'Repas (20%)',
                      val: foodBudget,
                      pct: 20,
                      color: 'bg-[#0A58CA]',
                    },
                    {
                      label: lang === 'ar' ? 'التنقل والوقود (15%)' : 'Transport (15%)',
                      val: transportBudget,
                      pct: 15,
                      color: 'bg-[#4E8084]',
                    },
                    {
                      label: lang === 'ar' ? 'النشاطات والرحلات (10%)' : 'Activités (10%)',
                      val: activitiesBudget,
                      pct: 10,
                      color: 'bg-[#D6BE96]',
                    },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between font-semibold text-[#0F172A]">
                        <span>{row.label}</span>
                        <span className="tabular-nums">
                          {formatPrice(row.val, lang)} {t.currency}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                        <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Suggested Wilayas & Program */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-4 border-t border-[#E6EBF0]">
              <div className="md:col-span-5 space-y-2.5">
                <h3 className="text-sm font-bold text-[#0F172A]">
                  {lang === 'ar' ? 'أفضل الولايات المناسبة لك' : 'Wilayas recommandées'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {recommendedWilayas.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        onExploreWilaya(code);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F7F9FB] border border-[#E2E8F0] hover:border-[#0A58CA] text-xs font-bold text-[#0A58CA] cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{getWilayaLabel(code, lang)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-7 space-y-2">
                <h3 className="text-sm font-bold text-[#0F172A]">
                  {lang === 'ar' ? 'برنامج مقترح لرحلتك' : 'Programme suggéré'}
                </h3>
                <ul className="space-y-1.5 text-xs text-[#5B6779] leading-relaxed">
                  {VIBE_IDEAS[vibe][lang].map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#0A58CA] shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Matched Listings */}
            {matchingListings.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-[#E6EBF0]">
                <h3 className="text-sm font-bold text-[#0F172A]">
                  {lang === 'ar'
                    ? 'عروض مطابقة لميزانيتك الآن'
                    : 'Logements adaptés à votre budget'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {matchingListings.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectListing(item);
                      }}
                      className="flex flex-col text-start bg-white border border-[#E6EBF0] hover:border-[#0A58CA] rounded-2xl overflow-hidden transition-colors cursor-pointer"
                    >
                      <div className="aspect-[16/10] bg-[#EEF4FF]">
                        <SmartImage src={item.images[0]} alt={item.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-3 space-y-1">
                        <p className="text-[11px] font-semibold text-[#0A58CA]">
                          {getWilayaLabel(item.wilayaCode, lang)}
                        </p>
                        <p className="text-xs font-bold text-[#0F172A] line-clamp-1">{item.title}</p>
                        <p className="text-xs font-bold text-[#084298] tabular-nums">
                          {formatPrice(item.pricePerNight, lang)} {t.currency} {t.perNight}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Share Plan */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6EBF0]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-[#E6EBF0] text-xs font-semibold text-[#0F172A] cursor-pointer"
              >
                {t.close}
              </button>
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A58CA] hover:bg-[#084298] text-white text-xs font-bold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>
                  {lang === 'ar' ? 'إرسال الخطة للعائلة عبر واتساب' : 'Partager le plan sur WhatsApp'}
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
