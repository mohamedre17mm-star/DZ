import {
  BadgeCheck,
  Building2,
  Check,
  Crown,
  Percent,
  PhoneCall,
  Sparkles,
  CalendarDays,
} from 'lucide-react';
import { formatPrice } from '../data/i18n';
import type { Language } from '../types';

interface VipPackagesPageProps {
  lang: Language;
  onAddListing: () => void;
  onBackHome: () => void;
}

export function VipPackagesPage({
  lang,
  onAddListing,
  onBackHome,
}: VipPackagesPageProps) {
  const packages = [
    {
      key: 'free',
      nameAr: 'الباقة المجانية',
      nameFr: 'Offre Gratuite',
      price: 0,
      periodAr: 'مجانية دائماً',
      periodFr: 'Gratuit à vie',
      descAr: 'مناسبة لأصحاب الشقق والاستوديوهات للبدء في استقبال اتصالات حقيقية.',
      descFr: 'Idéale pour les particuliers qui publient leur premier bien.',
      icon: Sparkles,
      featured: false,
      featuresAr: [
        'نشر إعلان كامل مع حتى 6 صور',
        'ظهور في نتائج الولاية والبحث العام',
        'تواصل مباشر عبر الهاتف وواتساب بدون عمولة',
        'مراجعة قبل النشر لحماية المصداقية',
      ],
      featuresFr: [
        'Annonce complète avec jusqu’à 6 photos',
        'Présence dans la recherche par wilaya',
        'Contact direct téléphone & WhatsApp sans commission',
        'Vérification avant mise en ligne',
      ],
      ctaAr: 'أضف عقارك مجاناً',
      ctaFr: 'Publier gratuitement',
    },
    {
      key: 'vip',
      nameAr: 'باقة VIP المميّزة',
      nameFr: 'Pack VIP Vedette',
      price: 2500,
      periodAr: 'شهرياً / للعقار',
      periodFr: 'par mois / bien',
      descAr: 'الأكثر طلباً: تثبيت في قمة الصفحة الرئيسية لمضاعفة المشاهدات والحجوزات.',
      descFr: 'La plus demandée : épinglée en tête pour multiplier les contacts.',
      icon: Crown,
      featured: true,
      featuresAr: [
        'كل مزايا الباقة المجانية',
        'تثبيت في قسم «عروض مميّزة VIP» أعلى الصفحة',
        'شارة VIP الذهبية + شارة «موثّق»',
        'شارة «هاتف مؤكد» بعد تأكيد الرقم معك',
        'تفعيل قسم «تخفيضات اليوم» عند عمل عرض خاص',
      ],
      featuresFr: [
        'Tous les avantages de l’offre gratuite',
        'Épinglée en tête dans la section VIP',
        'Badge doré VIP + badge Vérifié',
        'Badge Numéro confirmé après appel',
        'Mise en avant dans les promotions du jour',
      ],
      ctaAr: 'أضف عقارك واطلب VIP',
      ctaFr: 'Publier & demander VIP',
    },
    {
      key: 'pro',
      nameAr: 'باقة الفنادق والوكالات',
      nameFr: 'Pack Hôtels & Agences',
      price: 6000,
      periodAr: 'شهرياً / حتى 5 عروض',
      periodFr: 'par mois / jusqu’à 5 offres',
      descAr: 'حل متكامل للفنادق والوكالات السياحية والإقامات الكبرى عبر 58 ولاية.',
      descFr: 'Solution complète pour hôtels, agences de voyage et résidences.',
      icon: Building2,
      featured: false,
      featuresAr: [
        'نشر مباشر حتى 5 فنادق / رحلات / إقامات',
        'تقويم توفّر بسيط لتفادي الاتصالات الزائدة',
        'أولوية في خريطة الجزائر ودليل السياحة',
        'شارة VIP + موثّق + هاتف مؤكد لجميع عروضك',
        'دعم سريع وتعديل فوري للأسعار والتخفيضات',
      ],
      featuresFr: [
        'Publication directe jusqu’à 5 hôtels ou séjours',
        'Calendrier de disponibilité intégré',
        'Priorité sur la carte interactive et le guide',
        'Badges VIP, Vérifié et Téléphone confirmé',
        'Support rapide pour tarifs et promotions',
      ],
      ctaAr: 'سجّل فندقك أو وكالتك',
      ctaFr: 'Inscrire mon établissement',
    },
  ];

  const highlights = [
    {
      icon: BadgeCheck,
      titleAr: 'ثقة ومصداقية عالية',
      titleFr: 'Confiance renforcée',
      descAr: 'العروض الموثّقة والتي تحمل شارة «هاتف مؤكد» تحصد أضعاف الاتصالات مقارنة بالإعلانات العادية.',
      descFr: 'Les annonces vérifiées génèrent beaucoup plus de contacts sérieux.',
    },
    {
      icon: CalendarDays,
      titleAr: 'تقويم توفّر ذكي',
      titleFr: 'Calendrier clair',
      descAr: 'علّم الأيام المحجوزة حتى يتواصل معك الزبائن الجادون للأيام الشاغرة فقط.',
      descFr: 'Bloquez les dates réservées pour éviter les appels inutiles.',
    },
    {
      icon: Percent,
      titleAr: 'تخفيضات اليوم',
      titleFr: 'Promotions du jour',
      descAr: 'خصّص نسبة تخفيض مؤقتة (10% إلى 50%) لتظهر في الشريط الخاص وتملأ الأيام الفارغة.',
      descFr: 'Activez une remise temporaire pour remplir rapidement vos créneaux libres.',
    },
    {
      icon: PhoneCall,
      titleAr: 'صفر عمولة',
      titleFr: '0% de commission',
      descAr: 'الزبون يتواصل معك مباشرة ويدفع لك حسب اتفاقكم. اشتراك ثابت وواضح فقط.',
      descFr: 'Les voyageurs vous paient directement, sans aucune commission sur les réservations.',
    },
  ];

  return (
    <main className="flex-1 bg-[#F7F9FB] pb-24 md:pb-14">
      {/* Header banner */}
      <section className="relative bg-[#0F172A] text-[#F7F9FB] py-12 md:py-16 overflow-hidden">
        <div className="absolute inset-0  opacity-60 pointer-events-none" />
        <div className="relative z-10 max-w-5xl mx-auto px-4 md:px-6 text-center space-y-4">
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#93C5FD] tracking-wide">
            <Crown className="w-4 h-4" />
            <span>
              {lang === 'ar'
                ? 'لأصحاب العقارات، الفنادق والوكالات السياحية'
                : 'Pour propriétaires, hôtels et agences'}
            </span>
          </p>
          <h1 className="text-3xl md:text-5xl font-bold font-display leading-tight text-balance">
            {lang === 'ar'
              ? 'ضاعف حجوزاتك مع باقات الإشهار و VIP'
              : 'Multipliez vos réservations avec nos packs VIP'}
          </h1>
          <p className="text-sm md:text-base text-[#CBD5E1] max-w-2xl mx-auto leading-relaxed">
            {lang === 'ar'
              ? 'اختر الباقة المناسبة لك لتثبيت إعلانك في أعلى التطبيق، كسب ثقة العائلات الجزائرية، واستقبال اتصالات مباشرة بدون أي عمولة.'
              : 'Choisissez la formule idéale pour épingler votre offre, rassurer les familles et recevoir des appels directs sans commission.'}
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 md:px-6 -mt-8 space-y-12 relative z-10">
        {/* Pricing Tiers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {packages.map((pkg) => {
            const Icon = pkg.icon;
            const features = lang === 'ar' ? pkg.featuresAr : pkg.featuresFr;
            return (
              <div
                key={pkg.key}
                className={`rounded-3xl p-6 md:p-7 flex flex-col justify-between border transition-all ${
                  pkg.featured
                    ? 'bg-[#0F172A] text-[#F7F9FB] border-[#0A58CA] shadow-xl'
                    : 'bg-white text-[#0F172A] border-[#E6EBF0]'
                }`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                        pkg.featured
                          ? 'bg-[#0A58CA]/20 text-[#93C5FD]'
                          : 'bg-[#F7F9FB] text-[#0A58CA]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    {pkg.featured && (
                      <span className="text-[11px] font-bold text-[#93C5FD]">
                        {lang === 'ar' ? 'الأكثر طلباً' : 'Populaire'}
                      </span>
                    )}
                  </div>

                  <div>
                    <h2
                      className={`text-xl font-bold font-display ${
                        pkg.featured ? 'text-[#F7F9FB]' : 'text-[#0F172A]'
                      }`}
                    >
                      {lang === 'ar' ? pkg.nameAr : pkg.nameFr}
                    </h2>
                    <p
                      className={`mt-1.5 text-xs leading-relaxed ${
                        pkg.featured ? 'text-[#CBD5E1]' : 'text-[#5B6779]'
                      }`}
                    >
                      {lang === 'ar' ? pkg.descAr : pkg.descFr}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-current/15 tabular-nums">
                    {pkg.price === 0 ? (
                      <p className="text-3xl font-bold">
                        {lang === 'ar' ? '0 دج' : '0 DA'}
                      </p>
                    ) : (
                      <p className="text-3xl font-bold">
                        {formatPrice(pkg.price, lang)}{' '}
                        <span className="text-sm font-semibold">
                          {lang === 'ar' ? 'دج' : 'DA'}
                        </span>
                      </p>
                    )}
                    <p
                      className={`text-xs mt-1 ${
                        pkg.featured ? 'text-[#93C5FD]' : 'text-[#5B6779]'
                      }`}
                    >
                      {lang === 'ar' ? pkg.periodAr : pkg.periodFr}
                    </p>
                  </div>

                  <ul className="space-y-2.5 text-xs leading-relaxed">
                    {features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            pkg.featured ? 'text-[#93C5FD]' : 'text-[#0A58CA]'
                          }`}
                        />
                        <span className={pkg.featured ? 'text-[#F1F5F9]' : 'text-[#0F172A]'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={onAddListing}
                  className={`mt-7 w-full min-h-[46px] rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    pkg.featured
                      ? 'bg-[#0A58CA] hover:bg-[#084298] text-white'
                      : 'bg-[#0A58CA] hover:bg-[#084298] text-white'
                  }`}
                >
                  {lang === 'ar' ? pkg.ctaAr : pkg.ctaFr}
                </button>
              </div>
            );
          })}
        </div>

        {/* How payment & activation works */}
        <section className="rounded-3xl bg-[#F7F9FB] border border-[#E2E8F0] p-6 md:p-8 space-y-5">
          <h2 className="text-xl md:text-2xl font-bold font-display text-[#0F172A]">
            {lang === 'ar' ? 'كيف يتم التفعيل عبر BaridiMob أو CCP؟' : 'Comment activer votre pack ?'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs md:text-sm text-[#5B6779] leading-relaxed">
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#0A58CA] tabular-nums">01</span>
              <h3 className="font-bold text-[#0F172A]">
                {lang === 'ar' ? 'أرسل إعلانك أولاً' : 'Publiez votre annonce'}
              </h3>
              <p>
                {lang === 'ar'
                  ? 'اضغط «أضف عقارك مجاناً» وأدخل تفاصيل الشقة أو الفندق ورقم واتساب الخاص بك.'
                  : 'Remplissez le formulaire gratuit avec vos photos et votre numéro WhatsApp.'}
              </p>
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#0A58CA] tabular-nums">02</span>
              <h3 className="font-bold text-[#0F172A]">
                {lang === 'ar' ? 'مراجعة وتواصل مباشر' : 'Confirmation directe'}
              </h3>
              <p>
                {lang === 'ar'
                  ? 'بعد التحقق من رقم هاتفك والمعلومات، نرسل لك تفاصيل الاشتراك عبر BaridiMob أو CCP.'
                  : 'Après validation de votre numéro, vous recevez les instructions BaridiMob / CCP.'}
              </p>
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#0A58CA] tabular-nums">03</span>
              <h3 className="font-bold text-[#0F172A]">
                {lang === 'ar' ? 'تثبيت فوري في القمة' : 'Mise en avant immédiate'}
              </h3>
              <p>
                {lang === 'ar'
                  ? 'فور تأكيد التفعيل، يظهر إعلانك بشارة VIP الذهبية وموثّق في أعلى الصفحة الرئيسية.'
                  : 'Votre annonce passe immédiatement en haut de l’accueil avec les badges VIP et Vérifié.'}
              </p>
            </div>
          </div>
        </section>

        {/* Value Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.titleAr}
                className="bg-white border border-[#E6EBF0] rounded-2xl p-5 space-y-2.5"
              >
                <Icon className="w-5 h-5 text-[#0A58CA]" />
                <h3 className="text-sm font-bold text-[#0F172A]">
                  {lang === 'ar' ? item.titleAr : item.titleFr}
                </h3>
                <p className="text-xs text-[#5B6779] leading-relaxed">
                  {lang === 'ar' ? item.descAr : item.descFr}
                </p>
              </div>
            );
          })}
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={onBackHome}
            className="text-xs font-bold text-[#0A58CA] hover:text-[#0F172A] underline underline-offset-4 cursor-pointer"
          >
            {lang === 'ar' ? 'العودة لتصفّح العروض' : 'Retour aux annonces'}
          </button>
        </div>
      </div>
    </main>
  );
}
