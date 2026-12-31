import { useEffect } from 'react';
import { BadgeCheck, Check, Crown, MessageCircle, Minus, X } from 'lucide-react';
import { AMENITY_LABELS, COPY, PROPERTY_TYPE_LABELS, formatPrice } from '../data/i18n';
import { PRIMARY_FILTER_AMENITIES, getWilayaLabel } from '../data/wilayas';
import { buildWhatsappLink } from '../lib/validation';
import type { Language, Listing } from '../types';
import { SmartImage } from './SmartImage';

interface CompareModalProps {
  lang: Language;
  items: Listing[];
  onRemove: (id: string) => void;
  onSelect: (listing: Listing) => void;
  onClose: () => void;
}

export function CompareModal({
  lang,
  items,
  onRemove,
  onSelect,
  onClose,
}: CompareModalProps) {
  const t = COPY[lang];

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

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'مقارنة العقارات' : 'Comparer les biens'}
    >
      <div className="min-h-full flex items-start md:items-center justify-center p-0 md:p-6">
        <div className="w-full max-w-5xl bg-[#F7F9FB] md:rounded-3xl border border-[#E6EBF0] shadow-2xl overflow-hidden animate-fade-up">
          <div className="px-5 md:px-7 py-4 bg-white border-b border-[#E6EBF0] flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold font-display text-[#0F172A]">
              {lang === 'ar' ? 'مقارنة العروض جنباً إلى جنب' : 'Comparaison côte à côte'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="p-2 rounded-xl hover:bg-[#F7F9FB] text-[#0F172A] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 md:p-6 overflow-x-auto">
            <table className="w-full min-w-[540px] border-separate border-spacing-x-3 border-spacing-y-2 text-sm">
              <thead>
                <tr>
                  <th className="w-36 text-start text-xs font-bold text-[#5B6779] align-bottom pb-3">
                    {lang === 'ar' ? 'المعيار' : 'Critère'}
                  </th>
                  {items.map((item) => (
                    <th key={item.id} className="align-top pb-3 text-start">
                      <div className="relative bg-white border border-[#E6EBF0] rounded-2xl overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onRemove(item.id)}
                          aria-label="Remove"
                          className="absolute top-2 end-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer z-10"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelect(item);
                          }}
                          className="w-full text-start cursor-pointer"
                        >
                          <div className="aspect-[16/10] bg-[#EEF4FF]">
                            <SmartImage src={item.images[0]} alt={item.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="p-3">
                            <p className="text-[11px] font-semibold text-[#0A58CA]">
                              {getWilayaLabel(item.wilayaCode, lang)}
                            </p>
                            <p className="text-xs font-bold text-[#0F172A] line-clamp-2 mt-0.5">
                              {item.title}
                            </p>
                          </div>
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-xs">
                <tr className="bg-white">
                  <td className="p-3 rounded-s-xl font-bold text-[#5B6779]">
                    {lang === 'ar' ? 'السعر / الليلة' : 'Prix / nuit'}
                  </td>
                  {items.map((item) => (
                    <td key={item.id} className="p-3 font-bold text-[#0A58CA] tabular-nums">
                      {formatPrice(item.pricePerNight, lang)} {t.currency}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-bold text-[#5B6779]">
                    {lang === 'ar' ? 'تقدير 3 ليالي' : 'Estimation 3 nuits'}
                  </td>
                  {items.map((item) => (
                    <td key={item.id} className="p-3 font-bold text-[#084298] tabular-nums">
                      {formatPrice(item.pricePerNight * 3, lang)} {t.currency}
                    </td>
                  ))}
                </tr>
                <tr className="bg-white">
                  <td className="p-3 rounded-s-xl font-bold text-[#5B6779]">{t.fieldType}</td>
                  {items.map((item) => (
                    <td key={item.id} className="p-3 font-semibold text-[#0F172A]">
                      {PROPERTY_TYPE_LABELS[item.type][lang]}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-bold text-[#5B6779]">{t.roomsLabel}</td>
                  {items.map((item) => (
                    <td key={item.id} className="p-3 font-semibold text-[#0F172A] tabular-nums">
                      {item.rooms}
                    </td>
                  ))}
                </tr>
                <tr className="bg-white">
                  <td className="p-3 rounded-s-xl font-bold text-[#5B6779]">
                    {lang === 'ar' ? 'الجمهور' : 'Public'}
                  </td>
                  {items.map((item) => (
                    <td key={item.id} className="p-3 font-semibold text-[#0F172A]">
                      {item.familiesOnly ? t.audienceFamilies : t.audienceEveryone}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-bold text-[#5B6779]">
                    {lang === 'ar' ? 'الشارات' : 'Badges'}
                  </td>
                  {items.map((item) => (
                    <td key={item.id} className="p-3">
                      <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                        {item.isVip && (
                          <span className="inline-flex items-center gap-1 text-[#0A58CA]">
                            <Crown className="w-3.5 h-3.5 text-[#0A58CA]" /> VIP
                          </span>
                        )}
                        {item.isVerified && (
                          <span className="inline-flex items-center gap-1 text-[#0A58CA]">
                            <BadgeCheck className="w-3.5 h-3.5" /> {t.badgeVerified}
                          </span>
                        )}
                        {!item.isVip && !item.isVerified && (
                          <span className="text-[#5B6779]">—</span>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
                {PRIMARY_FILTER_AMENITIES.map((amenity, idx) => (
                  <tr key={amenity} className={idx % 2 === 0 ? 'bg-white' : ''}>
                    <td className="p-3 rounded-s-xl font-bold text-[#5B6779]">
                      {AMENITY_LABELS[amenity][lang]}
                    </td>
                    {items.map((item) => (
                      <td key={item.id} className="p-3">
                        {item.amenities.includes(amenity) ? (
                          <Check className="w-4 h-4 text-[#0A58CA]" />
                        ) : (
                          <Minus className="w-4 h-4 text-[#C6BEB0]" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="p-3" />
                  {items.map((item) => (
                    <td key={item.id} className="p-3 pt-4">
                      <a
                        href={buildWhatsappLink(
                          item.whatsapp || item.phone,
                          t.whatsappPrefill(item.title, formatPrice(item.pricePerNight, lang)),
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#0A58CA] hover:bg-[#084298] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{t.whatsappOwner}</span>
                      </a>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
