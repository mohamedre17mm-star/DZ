import { useState } from 'react';
import {
  Briefcase,
  ChevronDown,
  Compass,
  Map as MapIcon,
  MessageCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { Language } from '../types';

interface ToolsShowcaseProps {
  lang: Language;
  onOpenPlanner: () => void;
  onOpenMap: () => void;
  onOpenToolkit: (tab: 'splitter' | 'checklist' | 'sos') => void;
}

export function ToolsShowcase({
  lang,
  onOpenPlanner,
  onOpenMap,
  onOpenToolkit,
}: ToolsShowcaseProps) {
  const cards = [
    {
      key: 'planner',
      icon: Compass,
      titleAr: 'مخطط العطلة والميزانية',
      titleFr: 'Planificateur & budget',
      descAr: 'أدخل ميزانيتك وعدد الأيام لنقسّم المصاريف ونقترح عليك أفضل الولايات والعروض.',
      descFr: 'Répartissez votre budget et découvrez les wilayas et logements adaptés.',
      ctaAr: 'ابدأ التخطيط',
      ctaFr: 'Planifier',
      onClick: onOpenPlanner,
      dark: true,
    },
    {
      key: 'map',
      icon: MapIcon,
      titleAr: 'خريطة الجزائر التفاعلية',
      titleFr: 'Carte interactive (58 wilayas)',
      descAr: 'استكشف الولايات الساحلية والصحراوية مع متوسط الأسعار وحساب المسافة والوقود.',
      descFr: 'Explorez chaque région avec prix moyens, distances et carburant estimé.',
      ctaAr: 'افتح الخريطة',
      ctaFr: 'Voir la carte',
      onClick: onOpenMap,
      dark: false,
    },
    {
      key: 'toolkit',
      icon: Briefcase,
      titleAr: 'أدوات المسافر الجزائري',
      titleFr: 'Boîte à outils voyageur',
      descAr: 'حاسبة قطّة السفر للعائلة، قائمة تجهيز الشنطة، وأرقام الطوارئ والنصائح.',
      descFr: 'Partage de frais, check-list valise sauvegardée et numéros d’urgence.',
      ctaAr: 'افتح الأدوات',
      ctaFr: 'Ouvrir les outils',
      onClick: () => onOpenToolkit('splitter'),
      dark: false,
    },
  ];

  return (
    <section className="space-y-5">
      <div className="border-b border-[#E6EBF0] pb-3.5">
        <p className="text-xs font-semibold text-[#0A58CA]">
          {lang === 'ar' ? 'أدوات حصرية في ديزاد بوكينغ' : 'Outils exclusifs DZ Booking'}
        </p>
        <h2 className="text-2xl md:text-3xl font-bold font-display text-[#0F172A] mt-1">
          {lang === 'ar'
            ? 'كل ما تحتاجه لتنظيم رحلتك في مكان واحد'
            : 'Tout pour organiser votre séjour au même endroit'}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              type="button"
              onClick={card.onClick}
              className={`group text-start rounded-2xl p-6 border transition-all cursor-pointer flex flex-col justify-between gap-5 ${
                card.dark
                  ? 'bg-[#0F172A] border-[#0A58CA]/50 text-[#F7F9FB]  hover:border-[#93C5FD]'
                  : 'bg-white border-[#E6EBF0] text-[#0F172A] hover:border-[#0A58CA]'
              }`}
            >
              <div className="space-y-3">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                    card.dark
                      ? 'bg-[#0A58CA]/20 text-[#93C5FD]'
                      : 'bg-[#F7F9FB] text-[#0A58CA]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3
                  className={`text-lg font-bold font-display ${
                    card.dark ? 'text-[#F7F9FB]' : 'text-[#0F172A]'
                  }`}
                >
                  {lang === 'ar' ? card.titleAr : card.titleFr}
                </h3>
                <p
                  className={`text-xs md:text-sm leading-relaxed ${
                    card.dark ? 'text-[#CBD5E1]' : 'text-[#5B6779]'
                  }`}
                >
                  {lang === 'ar' ? card.descAr : card.descFr}
                </p>
              </div>
              <span
                className={`text-xs font-bold underline underline-offset-4 ${
                  card.dark
                    ? 'text-[#93C5FD] group-hover:text-white'
                    : 'text-[#0A58CA] group-hover:text-[#0F172A]'
                }`}
              >
                {lang === 'ar' ? card.ctaAr : card.ctaFr}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function HowItWorksSection({ lang }: { lang: Language }) {
  const steps = [
    {
      num: '01',
      icon: Search,
      titleAr: 'ابحث وقارن بسهولة',
      titleFr: 'Recherchez & comparez',
      descAr: 'فلتر بين 58 ولاية، الفنادق، الوكالات والشقق العائلية، وقارن حتى 3 عروض جنباً إلى جنب.',
      descFr: 'Filtrez parmi 58 wilayas, hôtels et agences, puis comparez jusqu’à 3 offres.',
    },
    {
      num: '02',
      icon: MessageCircle,
      titleAr: 'تواصل مباشر بدون عمولة',
      titleFr: 'Contact direct sans commission',
      descAr: 'احجز مباشرة مع المالك أو الفندق عبر الهاتف أو رسالة واتساب جاهزة بالمدة والسعر.',
      descFr: 'Échangez directement par appel ou WhatsApp avec dates et estimation prêtes.',
    },
    {
      num: '03',
      icon: ShieldCheck,
      titleAr: 'مراجعة قبل النشر',
      titleFr: 'Annonces modérées',
      descAr: 'كل إعلان جديد يُراجع قبل ظهوره، مع شارات «موثّق» و«VIP» لراحة العائلات الجزائرية.',
      descFr: 'Chaque nouvelle annonce est vérifiée avant publication pour plus de sérénité.',
    },
  ];

  return (
    <section className="rounded-3xl bg-[#F7F9FB] border border-[#E2E8F0] p-6 md:p-9 space-y-6">
      <div className="max-w-2xl">
        <h2 className="text-2xl md:text-3xl font-bold font-display text-[#0F172A]">
          {lang === 'ar' ? 'كيف تحجز في ديزاد بوكينغ؟' : 'Comment ça marche ?'}
        </h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div key={step.num} className="space-y-2.5">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-[#0A58CA] tabular-nums">{step.num}</span>
                <Icon className="w-5 h-5 text-[#0A58CA]" />
              </div>
              <h3 className="text-base font-bold font-display text-[#0F172A]">
                {lang === 'ar' ? step.titleAr : step.titleFr}
              </h3>
              <p className="text-xs md:text-sm text-[#5B6779] leading-relaxed">
                {lang === 'ar' ? step.descAr : step.descFr}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const FAQ_ITEMS = [
  {
    qAr: 'هل يأخذ ديزاد بوكينغ عمولة على الحجز؟',
    qFr: 'DZ Booking prend-il une commission ?',
    aAr: 'لا! التواصل يتم مباشرة بين المسافر وصاحب العقار أو الفندق أو الوكالة عبر الهاتف أو واتساب بدون أي عمولة وساطة.',
    aFr: 'Non, aucun frais de commission : vous contactez directement le propriétaire, l’hôtel ou l’agence par téléphone ou WhatsApp.',
  },
  {
    qAr: 'هل يمكنني إضافة عقاري أو فندقي أو وكالتي السياحية مجاناً؟',
    qFr: 'Puis-je publier mon bien, hôtel ou agence gratuitement ?',
    aAr: 'نعم، اضغط على زر «أضف عقارك» وأرسل التفاصيل والصور مجاناً. يُراجع الإعلان للتأكد من جديته ثم يُنشر للزوار.',
    aFr: 'Oui, utilisez le bouton « Ajouter un bien » gratuitement. Votre annonce est vérifiée avant d’être mise en ligne.',
  },
  {
    qAr: 'كيف أميّز إعلاني في قسم العروض المميّزة (VIP)؟',
    qFr: 'Comment apparaître en section VIP ?',
    aAr: 'بعد إرسال إعلانك للمراجعة، يمكنك طلب تفعيل شارة VIP وشارة «موثّق» ليظهر إعلانك مثبتاً في أعلى الصفحة الرئيسية.',
    aFr: 'Une fois votre annonce soumise, vous pouvez demander l’option VIP et le badge Vérifié pour rester en tête des résultats.',
  },
  {
    qAr: 'هل التطبيق يعمل بدون إنترنت ويمكن تثبيته على الهاتف؟',
    qFr: 'Peut-on installer l’application sur téléphone ?',
    aAr: 'نعم، ديزاد بوكينغ تطبيق ويب تقدمي (PWA) قابل للتثبيت مباشرة على Android وiPhone مع حفظ المفضلة وتجهيز الشنطة محلياً.',
    aFr: 'Oui, DZ Booking est une PWA installable sur Android et iPhone avec vos favoris et check-list disponibles localement.',
  },
  {
    qAr: 'كيف أضمن حجزي عند التعامل مع المالك؟',
    qFr: 'Comment réserver en toute sécurité ?',
    aAr: 'اختر العروض الموثّقة إن أمكن، تواصل بالهاتف أو الفيديو للتأكد من التفاصيل، ولا تحوّل المبلغ الكامل مسبقاً قبل استلام المفاتيح.',
    aFr: 'Privilégiez les annonces vérifiées, appelez le propriétaire pour confirmer et évitez de payer la totalité avant l’arrivée.',
  },
];

export function FaqSection({ lang }: { lang: Language }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="space-y-5">
      <div className="border-b border-[#E6EBF0] pb-3.5">
        <h2 className="text-2xl md:text-3xl font-bold font-display text-[#0F172A]">
          {lang === 'ar' ? 'الأسئلة الشائعة' : 'Questions fréquentes'}
        </h2>
      </div>
      <div className="divide-y divide-[#E6EBF0] bg-white border border-[#E6EBF0] rounded-2xl overflow-hidden">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.qAr}>
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-start cursor-pointer hover:bg-[#F7F9FB] transition-colors"
                aria-expanded={isOpen}
              >
                <span className="text-sm font-bold text-[#0F172A]">
                  {lang === 'ar' ? item.qAr : item.qFr}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#0A58CA] shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 text-xs md:text-sm text-[#5B6779] leading-relaxed">
                  {lang === 'ar' ? item.aAr : item.aFr}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
