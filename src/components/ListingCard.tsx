import { BadgeCheck, Crown, Heart, Scale, Star } from 'lucide-react';
import { COPY, PROPERTY_TYPE_LABELS, formatPrice } from '../data/i18n';
import { formatEuroApprox } from '../data/wilayaCoords';
import { getWilayaLabel } from '../data/wilayas';
import type { Language, Listing } from '../types';
import { SmartImage } from './SmartImage';

interface ListingCardProps {
  listing: Listing;
  lang: Language;
  isFavorite: boolean;
  isCompared?: boolean;
  showEuro?: boolean;
  onToggleFavorite: (id: string) => void;
  onToggleCompare?: (id: string) => void;
  onSelect: (listing: Listing) => void;
}

export function ListingCard({
  listing,
  lang,
  isFavorite,
  isCompared = false,
  showEuro = false,
  onToggleFavorite,
  onToggleCompare,
  onSelect,
}: ListingCardProps) {
  const t = COPY[lang];
  const wilayaLabel = getWilayaLabel(listing.wilayaCode, lang);
  const typeLabel = PROPERTY_TYPE_LABELS[listing.type]?.[lang] ?? listing.type;
  const discount =
    listing.discountPercent && listing.discountPercent > 0 ? listing.discountPercent : 0;
  const effectivePrice =
    discount > 0
      ? Math.round((listing.pricePerNight * (100 - discount)) / 100)
      : listing.pricePerNight;

  return (
    <article className="group flex flex-col">
      {/* Borderless crisp photo container */}
      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#F7F9FB]">
        <button
          type="button"
          onClick={() => onSelect(listing)}
          className="w-full h-full block cursor-pointer text-start"
          aria-label={listing.title}
        >
          <SmartImage
            src={listing.images[0]}
            alt={listing.title}
            fallbackTitle={listing.title}
            tone={
              listing.type === 'guesthouse' || listing.wilayaCode === '49' || listing.wilayaCode === '11'
                ? 'sand'
                : 'sea'
            }
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/35 to-transparent pointer-events-none" />
        </button>

        {/* Single clean corner label */}
        {discount > 0 ? (
          <span className="absolute top-3 start-3 px-2.5 py-1 rounded-lg bg-[#BE123C] text-white text-[11px] font-bold tabular-nums pointer-events-none">
            -{discount}%
          </span>
        ) : listing.isVip ? (
          <span className="absolute top-3 start-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/95 text-[#92400E] text-[11px] font-bold pointer-events-none shadow-xs">
            <Crown className="w-3.5 h-3.5" />
            <span>VIP</span>
          </span>
        ) : null}

        {/* Minimal icon actions */}
        <div className="absolute top-2.5 end-2.5 flex items-center gap-1.5">
          {onToggleCompare && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompare(listing.id);
              }}
              aria-label={lang === 'ar' ? 'إضافة للمقارنة' : 'Comparer'}
              className={`w-8 h-8 rounded-full backdrop-blur-xs flex items-center justify-center transition-colors cursor-pointer ${
                isCompared
                  ? 'bg-[#0A58CA] text-white'
                  : 'bg-white/88 hover:bg-white text-[#0F172A]'
              }`}
            >
              <Scale className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(listing.id);
            }}
            aria-label={isFavorite ? t.removed : t.saved}
            className="w-8 h-8 rounded-full bg-white/88 hover:bg-white backdrop-blur-xs flex items-center justify-center text-[#0F172A] transition-colors cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 ${
                isFavorite ? 'fill-[#BE123C] text-[#BE123C]' : 'text-[#0F172A]'
              }`}
              strokeWidth={1.9}
            />
          </button>
        </div>
      </div>

      {/* Zero-pill ultra-clean text hierarchy */}
      <button
        type="button"
        onClick={() => onSelect(listing)}
        className="pt-3 text-start cursor-pointer flex-1 flex flex-col justify-between gap-1"
      >
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#5B6779] truncate">
              <strong className="font-semibold text-[#0F172A]">{wilayaLabel}</strong>
              {' · '}
              {listing.commune}
            </span>
            {listing.rating > 0 && (
              <span className="inline-flex items-center gap-1 text-[#0F172A] font-semibold tabular-nums shrink-0">
                <Star className="w-3.5 h-3.5 fill-[#0F172A] text-[#0F172A]" />
                {listing.rating.toFixed(1)}
              </span>
            )}
          </div>

          <h3 className="mt-1 text-[15px] font-semibold text-[#0F172A] leading-snug line-clamp-1 group-hover:text-[#0A58CA] transition-colors">
            {listing.title}
          </h3>

          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#64748B] truncate">
            <span>{typeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {listing.rooms} {listing.rooms === 1 ? t.roomSingle : t.roomsUnit}
            </span>
            {listing.familiesOnly && (
              <>
                <span aria-hidden="true">·</span>
                <span>{t.badgeFamily}</span>
              </>
            )}
            {(listing.isVerified || listing.phoneVerified) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-0.5 text-[#0A58CA] font-medium">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  <span>{t.badgeVerified}</span>
                </span>
              </>
            )}
          </div>
        </div>

        <div className="pt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
          <div className="flex items-baseline gap-1.5">
            {discount > 0 && (
              <span className="text-xs text-[#94A3B8] line-through">
                {formatPrice(listing.pricePerNight, lang)}
              </span>
            )}
            <span className="text-[15px] font-bold text-[#0F172A]">
              {formatPrice(effectivePrice, lang)} {t.currency}
            </span>
            <span className="text-xs text-[#64748B]">{t.perNight}</span>
          </div>
          {showEuro && (
            <span className="text-xs text-[#5B6779] shrink-0">
              {formatEuroApprox(effectivePrice)}
            </span>
          )}
        </div>
      </button>
    </article>
  );
}
