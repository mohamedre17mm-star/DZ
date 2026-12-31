import { useEffect, useState } from 'react';
import {
  Briefcase,
  Check,
  MessageCircle,
  Phone,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { COPY, formatPrice } from '../data/i18n';
import type { Language } from '../types';

type ToolkitTab = 'splitter' | 'checklist' | 'sos';
type PackingPreset = 'beach' | 'sahara' | 'family' | 'thermal';

interface CheckItem {
  id: string;
  label: string;
  done: boolean;
}

interface TravelerToolkitModalProps {
  lang: Language;
  initialTab?: ToolkitTab;
  onClose: () => void;
}

const CHECKLIST_STORAGE_PREFIX = 'dz_booking_packing_v1_';

const DEFAULT_PACKING: Record<PackingPreset, { ar: string[]; fr: string[] }> = {
  beach: {
    ar: [
      'واقي شمس بدرجة عالية (SPF 50+)',
      'مناشف البحر والملابس الخفيفة',
      'مظلة شاطئ وكراسي قابلة للطي',
      'نظارات شمسية وقبعة',
      'صندل مريح للرمل والصخور',
      'حافظة تبريد للماء والفواكه',
      'بطاقة التعريف ورخصة السياقة والدفتر العائلي',
      'شاحن هاتف + باور بانك',
    ],
    fr: [
      'Crème solaire SPF 50+',
      'Serviettes de plage et tenues légères',
      'Parasol et chaises pliantes',
      'Lunettes de soleil et chapeau',
      'Sandales pour plage et rochers',
      'Glacière pour eau et fruits',
      'Pièce d’identité, permis et livret de famille',
      'Chargeur téléphone + batterie externe',
    ],
  },
  sahara: {
    ar: [
      'وشاح / شاش صحراوي (تاقلموست) للحماية من الرمل',
      'سترة دافئة للّيل (تبرد الصحراء ليلاً)',
      'حذاء مشي مريح ومغلق',
      'قارورات ماء إضافية في السيارة',
      'كريم ترطيب ومصباح يدوي (Torche)',
      'نظارات شمسية وواقي شمس',
      'حقيبة إسعافات أولية وأدوية أساسية',
      'خريطة محملة بدون إنترنت (Offline Maps)',
    ],
    fr: [
      'Chèche saharien contre le sable et le vent',
      'Veste chaude pour les nuits fraîches',
      'Chaussures de marche fermées',
      'Réserve d’eau supplémentaire en voiture',
      'Crème hydratante et lampe torche',
      'Lunettes de soleil et crème solaire',
      'Trousse de premiers secours',
      'Cartes hors ligne téléchargées',
    ],
  },
  family: {
    ar: [
      'الدفتر العائلي وبطاقات الهوية لجميع الأفراد',
      'حقيبة أدوية الأطفال ومقياس حرارة',
      'وجبات خفيفة وعصائر للطريق',
      'ألعاب خفيفة أو كتب لتسلية الأطفال',
      'ملابس احتياطية لكل طفل',
      'ملاءات خفيفة ومناشف إضافية',
      'مبلغ نقدي (Cash) للمحلات الصغيرة والطريق',
      'تأكيد رقم هاتف المالك وموقع السكن قبل السفر',
    ],
    fr: [
      'Livret de famille et pièces d’identité',
      'Trousse santé enfants et thermomètre',
      'Encas et boissons pour la route',
      'Jeux ou livres pour les enfants',
      'Vêtements de rechange',
      'Serviettes et draps d’appoint',
      'Espèces (DZD) pour les petits commerces',
      'Numéro du propriétaire et position GPS enregistrés',
    ],
  },
  thermal: {
    ar: [
      'مناشف قطنية وروب استحمام مريح',
      'حذاء مطاطي مانع للانزلاق داخل الحمام',
      'ملابس دافئة بعد الخروج من المياه الساخنة',
      'قارورة ماء لتعويض السوائل',
      'قبعة أو غطاء رأس لحماية الرأس من البرد',
      'أدوية الضغط أو الوصفات الطبية الخاصة',
      'ملابس مريحة للنزهة الجبلية',
    ],
    fr: [
      'Serviettes en coton et peignoir',
      'Sandales antidérapantes pour les thermes',
      'Vêtements chauds après le bain',
      'Bouteille d’eau pour bien s’hydrater',
      'Bonnet ou foulard contre le froid',
      'Ordonnances et médicaments habituels',
      'Tenue confortable pour les balades',
    ],
  },
};

const EMERGENCY_NUMBERS = [
  {
    code: '14',
    titleAr: 'الحماية المدنية والإسعاف',
    titleFr: 'Protection Civile',
    descAr: 'حوادث الطرق، الغرق، الحرائق والإسعاف السريع',
    descFr: 'Accidents, secours en mer, urgences médicales',
  },
  {
    code: '17',
    titleAr: 'الأمن الوطني (الشرطة)',
    titleFr: 'Police Nationale (DGSN)',
    descAr: 'المدن والطوارئ الأمنية على مدار الساعة',
    descFr: 'Urgences urbaines 24h/24',
  },
  {
    code: '1055',
    titleAr: 'الدرك الوطني',
    titleFr: 'Gendarmerie Nationale',
    descAr: 'الطرق السيارة والوطنية وحالة حركة المرور',
    descFr: 'Autoroutes, routes nationales et trafic',
  },
  {
    code: '115',
    titleAr: 'الإسعاف الطبي السريع',
    titleFr: 'SAMU / Aide médicale',
    descAr: 'استشارة أو نقل طبي مستعجل',
    descFr: 'Urgence médicale',
  },
  {
    code: '3030',
    titleAr: 'الرقم الأخضر للإرشاد السياحي',
    titleFr: 'Info & orientation touristique',
    descAr: 'معلومات وبلاغات السياحة داخل الجزائر',
    descFr: 'Renseignements touristiques',
  },
];

function loadChecklist(preset: PackingPreset, lang: Language): CheckItem[] {
  try {
    const raw = localStorage.getItem(`${CHECKLIST_STORAGE_PREFIX}${preset}_${lang}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_PACKING[preset][lang].map((label, idx) => ({
    id: `${preset}-${idx}`,
    label,
    done: false,
  }));
}

export function TravelerToolkitModal({
  lang,
  initialTab = 'splitter',
  onClose,
}: TravelerToolkitModalProps) {
  const t = COPY[lang];
  const [tab, setTab] = useState<ToolkitTab>(initialTab);

  // Splitter state
  const [rentCost, setRentCost] = useState('32000');
  const [foodCost, setFoodCost] = useState('16000');
  const [fuelCost, setFuelCost] = useState('6000');
  const [otherCost, setOtherCost] = useState('4000');
  const [adults, setAdults] = useState(4);
  const [children, setChildren] = useState(2);
  const [childHalfShare, setChildHalfShare] = useState(true);

  // Packing checklist state
  const [preset, setPreset] = useState<PackingPreset>('beach');
  const [items, setItems] = useState<CheckItem[]>(() => loadChecklist('beach', lang));
  const [newItemText, setNewItemText] = useState('');

  useEffect(() => {
    setItems(loadChecklist(preset, lang));
  }, [preset, lang]);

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

  const saveChecklist = (next: CheckItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(`${CHECKLIST_STORAGE_PREFIX}${preset}_${lang}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota
    }
  };

  const toggleItem = (id: string) => {
    saveChecklist(items.map((it) => (it.id === id ? { ...it, done: !it.done } : it)));
  };

  const removeItem = (id: string) => {
    saveChecklist(items.filter((it) => it.id !== id));
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newItemText.trim();
    if (!clean) return;
    saveChecklist([...items, { id: `custom-${Date.now()}`, label: clean, done: false }]);
    setNewItemText('');
  };

  const resetChecklist = () => {
    saveChecklist(
      DEFAULT_PACKING[preset][lang].map((label, idx) => ({
        id: `${preset}-${idx}`,
        label,
        done: false,
      })),
    );
  };

  // Splitter calculations
  const totalTripCost =
    (Number(rentCost) || 0) +
    (Number(foodCost) || 0) +
    (Number(fuelCost) || 0) +
    (Number(otherCost) || 0);
  const weightUnits = Math.max(
    1,
    adults + (childHalfShare ? children * 0.5 : children),
  );
  const adultShare = Math.round(totalTripCost / weightUnits);
  const childShare = childHalfShare ? Math.round(adultShare * 0.5) : adultShare;

  const splitterShareText =
    lang === 'ar'
      ? `حساب قطّة الرحلة (DZ Booking):\n• المجموع الكلي: ${formatPrice(totalTripCost, 'ar')} دج\n• عدد الكبار: ${adults} — حصة كل فرد: ${formatPrice(adultShare, 'ar')} دج\n${children > 0 ? `• عدد الأطفال: ${children} — حصة كل طفل: ${formatPrice(childShare, 'ar')} دج\n` : ''}(السكن: ${formatPrice(Number(rentCost) || 0, 'ar')} | الأكل: ${formatPrice(Number(foodCost) || 0, 'ar')} | الوقود: ${formatPrice(Number(fuelCost) || 0, 'ar')} | أخرى: ${formatPrice(Number(otherCost) || 0, 'ar')} دج)`
      : `Partage du budget voyage (DZ Booking) :\n• Total : ${formatPrice(totalTripCost, 'fr')} DA\n• Adultes (${adults}) : ${formatPrice(adultShare, 'fr')} DA / pers.\n${children > 0 ? `• Enfants (${children}) : ${formatPrice(childShare, 'fr')} DA / enfant` : ''}`;

  const doneCount = items.filter((i) => i.done).length;
  const pctDone = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/65 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'أدوات المسافر الجزائري' : 'Boîte à outils du voyageur'}
    >
      <div className="min-h-full flex items-start md:items-center justify-center p-0 md:p-6">
        <div className="w-full max-w-3xl bg-[#F7F9FB] md:rounded-3xl border border-[#E6EBF0] shadow-2xl overflow-hidden animate-fade-up">
          {/* Header */}
          <div className="px-5 md:px-7 py-4 bg-[#0F172A] text-white flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold text-[#93C5FD]">
                {lang === 'ar' ? 'حقيبة المسافر الذكية' : 'Utilitaires exclusifs'}
              </p>
              <h2 className="text-xl md:text-2xl font-bold font-display">
                {lang === 'ar' ? 'أدوات المسافر الجزائري' : 'Boîte à outils du voyageur'}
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

          {/* Navigation Tabs */}
          <div className="px-4 md:px-6 pt-4 border-b border-[#E6EBF0] bg-white flex gap-2 overflow-x-auto no-scrollbar">
            {(
              [
                {
                  key: 'splitter',
                  labelAr: 'حاسبة القطّة',
                  labelFr: 'Partage budget',
                  icon: Users,
                },
                {
                  key: 'checklist',
                  labelAr: 'تجهيز الشنطة',
                  labelFr: 'Valise',
                  icon: Briefcase,
                },
                {
                  key: 'sos',
                  labelAr: 'الطوارئ والنصائح',
                  labelFr: 'Urgences & conseils',
                  icon: ShieldAlert,
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`inline-flex items-center gap-2 px-4 py-3 border-b-2 text-xs md:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'border-[#0A58CA] text-[#0F172A]'
                      : 'border-transparent text-[#5B6779] hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{lang === 'ar' ? item.labelAr : item.labelFr}</span>
                </button>
              );
            })}
          </div>

          {/* Body */}
          <div className="p-5 md:p-7 space-y-5">
            {tab === 'splitter' && (
              <div className="space-y-5">
                <p className="text-xs md:text-sm text-[#5B6779]">
                  {lang === 'ar'
                    ? 'قسّم تكاليف الكراء والأكل والوقود بين أفراد العائلة أو الأصدقاء وأرسل الحساب مباشرة في واتساب.'
                    : 'Partagez équitablement le logement, les repas et le carburant entre amis ou en famille.'}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: lang === 'ar' ? 'الكراء (دج)' : 'Logement (DA)', val: rentCost, set: setRentCost },
                    { label: lang === 'ar' ? 'الأكل (دج)' : 'Repas (DA)', val: foodCost, set: setFoodCost },
                    { label: lang === 'ar' ? 'الوقود (دج)' : 'Carburant (DA)', val: fuelCost, set: setFuelCost },
                    { label: lang === 'ar' ? 'مصاريف أخرى' : 'Autres (DA)', val: otherCost, set: setOtherCost },
                  ].map((field) => (
                    <div key={field.label}>
                      <label className="block text-[11px] font-bold text-[#0F172A] mb-1">
                        {field.label}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={field.val}
                        onChange={(e) => field.set(e.target.value)}
                        className="w-full min-h-[42px] px-3 rounded-xl border border-[#E6EBF0] bg-white text-sm font-semibold tabular-nums text-[#0F172A]"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center bg-white border border-[#E6EBF0] rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F172A]">
                      {lang === 'ar' ? 'الكبار' : 'Adultes'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAdults((n) => Math.max(1, n - 1))}
                        className="w-8 h-8 rounded-lg border border-[#E6EBF0] font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-sm font-bold tabular-nums">{adults}</span>
                      <button
                        type="button"
                        onClick={() => setAdults((n) => Math.min(25, n + 1))}
                        className="w-8 h-8 rounded-lg border border-[#E6EBF0] font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F172A]">
                      {lang === 'ar' ? 'الأطفال' : 'Enfants'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setChildren((n) => Math.max(0, n - 1))}
                        className="w-8 h-8 rounded-lg border border-[#E6EBF0] font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-sm font-bold tabular-nums">{children}</span>
                      <button
                        type="button"
                        onClick={() => setChildren((n) => Math.min(20, n + 1))}
                        className="w-8 h-8 rounded-lg border border-[#E6EBF0] font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#5B6779] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={childHalfShare}
                      onChange={(e) => setChildHalfShare(e.target.checked)}
                      className="accent-[#0A58CA]"
                    />
                    <span>{lang === 'ar' ? 'الطفل = نصف حصة' : 'Enfant = ½ part'}</span>
                  </label>
                </div>

                {/* Output Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-[#0F172A] text-[#F7F9FB] p-4">
                    <p className="text-[11px] text-[#93C5FD]">
                      {lang === 'ar' ? 'المجموع الكلي' : 'Total voyage'}
                    </p>
                    <p className="text-xl font-bold tabular-nums mt-1">
                      {formatPrice(totalTripCost, lang)} {t.currency}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#EEF4FF] border border-[#CBE0E1] p-4">
                    <p className="text-[11px] text-[#0A58CA]">
                      {lang === 'ar' ? 'حصة الشخص البالغ' : 'Part par adulte'}
                    </p>
                    <p className="text-xl font-bold text-[#0F172A] tabular-nums mt-1">
                      {formatPrice(adultShare, lang)} {t.currency}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7F9FB] border border-[#E2E8F0] p-4">
                    <p className="text-[11px] text-[#0A58CA]">
                      {lang === 'ar' ? 'حصة الطفل' : 'Part par enfant'}
                    </p>
                    <p className="text-xl font-bold text-[#0A58CA] tabular-nums mt-1">
                      {children > 0 ? `${formatPrice(childShare, lang)} ${t.currency}` : '—'}
                    </p>
                  </div>
                </div>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(splitterShareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0A58CA] hover:bg-[#084298] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {lang === 'ar' ? 'إرسال الحساب للمجموعة في واتساب' : 'Partager le partage sur WhatsApp'}
                  </span>
                </a>
              </div>
            )}

            {tab === 'checklist' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { key: 'beach', ar: 'بحر وشاطئ', fr: 'Plage' },
                        { key: 'sahara', ar: 'صحراء', fr: 'Sahara' },
                        { key: 'family', ar: 'عائلة وأطفال', fr: 'Famille' },
                        { key: 'thermal', ar: 'حمام معدني', fr: 'Thermes' },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => setPreset(p.key)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          preset === p.key
                            ? 'bg-[#0A58CA] border-[#0A58CA] text-white'
                            : 'bg-white border-[#E6EBF0] text-[#0F172A]'
                        }`}
                      >
                        {lang === 'ar' ? p.ar : p.fr}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={resetChecklist}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B6779] hover:text-[#0A58CA] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إعادة ضبط' : 'Réinitialiser'}</span>
                  </button>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-[#0F172A] tabular-nums">
                    <span>{lang === 'ar' ? 'نسبة الجاهزية' : 'Progression'}</span>
                    <span className="text-[#0A58CA]">
                      {doneCount}/{items.length} ({pctDone}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0A58CA] transition-all duration-300"
                      style={{ width: `${pctDone}%` }}
                    />
                  </div>
                </div>

                {/* Checklist rows */}
                <div className="bg-white border border-[#E6EBF0] rounded-2xl divide-y divide-[#E6EBF0] max-h-72 overflow-y-auto">
                  {items.map((it) => (
                    <div
                      key={it.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#F7F9FB]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleItem(it.id)}
                        className="flex-1 flex items-center gap-3 text-start cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            it.done
                              ? 'bg-[#0A58CA] border-[#0A58CA] text-white'
                              : 'border-[#C6BEB0] bg-white'
                          }`}
                        >
                          {it.done && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <span
                          className={`text-sm ${
                            it.done ? 'line-through text-[#8B8478]' : 'text-[#0F172A]'
                          }`}
                        >
                          {it.label}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(it.id)}
                        aria-label="Remove item"
                        className="p-1 text-[#8B8478] hover:text-[#B8434D] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add custom item */}
                <form onSubmit={addItem} className="flex gap-2">
                  <input
                    type="text"
                    value={newItemText}
                    onChange={(e) => setNewItemText(e.target.value)}
                    placeholder={
                      lang === 'ar' ? 'أضف غرضاً خاصاً بك...' : 'Ajouter un article...'
                    }
                    className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-[#E6EBF0] bg-white text-sm text-[#0F172A]"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] px-4 rounded-xl bg-[#0A58CA] hover:bg-[#084298] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'إضافة' : 'Ajouter'}</span>
                  </button>
                </form>
              </div>
            )}

            {tab === 'sos' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {EMERGENCY_NUMBERS.map((num) => (
                    <a
                      key={num.code}
                      href={`tel:${num.code}`}
                      className="flex items-center justify-between gap-3 bg-white border border-[#E6EBF0] hover:border-[#0A58CA] rounded-2xl p-4 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">
                          {lang === 'ar' ? num.titleAr : num.titleFr}
                        </p>
                        <p className="text-xs text-[#5B6779] mt-0.5">
                          {lang === 'ar' ? num.descAr : num.descFr}
                        </p>
                      </div>
                      <span
                        dir="ltr"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F172A] text-[#93C5FD] text-sm font-bold tabular-nums shrink-0"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {num.code}
                      </span>
                    </a>
                  ))}
                </div>

                <div className="bg-[#F7F9FB] border border-[#E2E8F0] rounded-2xl p-5 space-y-2.5">
                  <h3 className="text-sm font-bold text-[#0A58CA]">
                    {lang === 'ar'
                      ? 'نصائح ذهبية لحجز آمن في الجزائر'
                      : 'Conseils pratiques pour réserver sereinement'}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#5B6779] leading-relaxed">
                    {(lang === 'ar'
                      ? [
                          'لا ترسل المبلغ الكامل مسبقاً أبداً — اتفق على عربون بسيط بعد مكالمة فيديو أو التأكد من الموثوقية.',
                          'أعطِ الأولوية دائماً للإعلانات التي تحمل شارة «موثّق» أو «VIP» وتأكد من قراءة التقييمات.',
                          'في الصيف، احجز مبكراً لوجهات جيجل وبجاية وسكيكدة، ويفضل الوصول في الصباح الباكر.',
                          'في الصحراء، لا تنطلق بدون مخزون ماء كافٍ وتأكد من حالة الإطارات والاتصال بالدرك الوطني عند الضرورة.',
                        ]
                      : [
                          'Ne versez jamais la totalité avant votre arrivée ; privilégiez un acompte modéré après vérification.',
                          'Favorisez les annonces avec le badge « Vérifié » ou « VIP » et consultez les avis.',
                          'En été, réservez à l’avance pour Jijel, Béjaïa et Skikda pour profiter des meilleurs tarifs.',
                          'Au Sahara, prévoyez toujours des réserves d’eau et un véhicule révisé.',
                        ]
                    ).map((tip) => (
                      <li key={tip} className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#0A58CA] shrink-0" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
