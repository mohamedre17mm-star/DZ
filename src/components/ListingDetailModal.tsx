import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  CalendarDays,
  Car,
  Check,
  Compass,
  Copy,
  Crown,
  Flag,
  Flame,
  Fuel,
  Heart,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  PhoneCall,
  Scale,
  Share2,
  Snowflake,
  Star,
  Trees,
  UtensilsCrossed,
  Waves,
  Wifi,
  X,
} from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { AMENITY_LABELS, COPY, PROPERTY_TYPE_LABELS, formatPrice } from '../data/i18n';
import { TOURISM_SPOTS } from '../data/tourism';
import { estimateTripBetweenWilayas, formatEuroApprox } from '../data/wilayaCoords';
import { WILAYAS, getWilayaLabel } from '../data/wilayas';
import { db, generateDocId, handleFirestoreError, OperationType } from '../lib/firebase';
import { buildTelLink, buildWhatsappLink, isNewListing } from '../lib/validation';
import type { AmenityKey, Language, Listing, ReportReason, Review } from '../types';
import { SmartImage } from './SmartImage';

interface ListingDetailModalProps {
  listing: Listing;
  lang: Language;
  isFavorite: boolean;
  isCompared?: boolean;
  showEuro?: boolean;
  wilayaAvgPrice?: number;
  onToggleFavorite: (id: string) => void;
  onToggleCompare?: (id: string) => void;
  onToggleEuro?: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const AMENITY_ICONS: Record<AmenityKey, typeof Wifi> = {
  nearSea: Waves,
  ac: Snowflake,
  wifi: Wifi,
  parking: Car,
  pool: Waves,
  kitchen: UtensilsCrossed,
  heating: Flame,
  garden: Trees,
};

export function ListingDetailModal({
  listing,
  lang,
  isFavorite,
  isCompared = false,
  showEuro = false,
  wilayaAvgPrice,
  onToggleFavorite,
  onToggleCompare,
  onToggleEuro,
  onClose,
  onNotify,
}: ListingDetailModalProps) {
  const t = COPY[lang];
  const [activeImage, setActiveImage] = useState(0);
  const [copied, setCopied] = useState(false);
  const [phoneCopied, setPhoneCopied] = useState(false);
  const [checkIn, setCheckIn] = useState('');
  const [nights, setNights] = useState(2);
  const [fromWilaya, setFromWilaya] = useState(() => (listing.wilayaCode === '16' ? '31' : '16'));
  const [localEuro, setLocalEuro] = useState(showEuro);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('wrong_price');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  const euroVisible = onToggleEuro ? showEuro : localEuro;
  const handleToggleEuro = () => {
    if (onToggleEuro) {
      onToggleEuro();
    } else {
      setLocalEuro((prev) => !prev);
    }
  };

  useEffect(() => {
    setActiveImage(0);
    setCheckIn('');
    setNights(2);
    setFromWilaya(listing.wilayaCode === '16' ? '31' : '16');
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [listing.id, listing.wilayaCode, onClose]);

  useEffect(() => {
    if (listing.isStarterPreview) {
      setReviews([]);
      return;
    }
    let mounted = true;
    const loadReviews = async () => {
      setReviewsLoading(true);
      const path = `listings/${listing.id}/reviews`;
      try {
        const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(20));
        const snap = await getDocs(q);
        if (mounted) {
          setReviews(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Review, 'id'>),
            })),
          );
        }
      } catch {
        // Non-blocking on detail view if offline or empty
      } finally {
        if (mounted) setReviewsLoading(false);
      }
    };
    void loadReviews();
    return () => {
      mounted = false;
    };
  }, [listing.id, listing.isStarterPreview]);

  const wilayaLabel = getWilayaLabel(listing.wilayaCode, lang);
  const discount = listing.discountPercent && listing.discountPercent > 0 ? listing.discountPercent : 0;
  const effectivePrice =
    discount > 0
      ? Math.round((listing.pricePerNight * (100 - discount)) / 100)
      : listing.pricePerNight;
  const priceText = formatPrice(effectivePrice, lang);
  const estimatedTotal = effectivePrice * nights;
  const totalText = formatPrice(estimatedTotal, lang);

  const upcomingDays = useMemo(() => {
    const bookedSet = new Set(listing.bookedDates ?? []);
    return Array.from({ length: 14 }, (_, idx) => {
      const d = new Date(Date.now() + idx * 86400000);
      const iso = d.toISOString().slice(0, 10);
      return {
        iso,
        dayNum: d.getDate(),
        monthShort: d.toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-FR', { month: 'short' }),
        booked: bookedSet.has(iso),
      };
    });
  }, [listing.bookedDates, lang]);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReport(true);
    const reportId = generateDocId('rep');
    try {
      await setDoc(doc(db, 'reports', reportId), {
        listingId: listing.id.slice(0, 128),
        listingTitle: listing.title.slice(0, 120),
        reason: reportReason,
        details: reportDetails.trim().slice(0, 400),
        status: 'open',
        createdAt: serverTimestamp(),
      });
      setReportSent(true);
      setReportDetails('');
      onNotify(
        lang === 'ar'
          ? 'شكراً لك، وصلنا البلاغ وسيتم مراجعته'
          : 'Merci, votre signalement a été envoyé',
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `reports/${reportId}`);
    } finally {
      setSubmittingReport(false);
    }
  };

  const tripEstimate = useMemo(
    () => estimateTripBetweenWilayas(fromWilaya, listing.wilayaCode),
    [fromWilaya, listing.wilayaCode],
  );
  const nearbySpots = useMemo(
    () => TOURISM_SPOTS.filter((spot) => spot.wilayaCode === listing.wilayaCode).slice(0, 2),
    [listing.wilayaCode],
  );
  const priceDiffPct =
    wilayaAvgPrice && wilayaAvgPrice > 0
      ? Math.round(((effectivePrice - wilayaAvgPrice) / wilayaAvgPrice) * 100)
      : null;

  const richWhatsappMessage =
    lang === 'ar'
      ? `${t.whatsappPrefill(listing.title, priceText)}\n• مدة الإقامة المقترحة: ${nights} ${nights === 1 ? 'ليلة' : 'ليالي'}${checkIn ? `\n• تاريخ الدخول: ${checkIn}` : ''}\n• التكلفة التقديرية: ${totalText} دج`
      : `${t.whatsappPrefill(listing.title, priceText)}\n• Durée souhaitée : ${nights} ${nights === 1 ? 'nuit' : 'nuits'}${checkIn ? `\n• Arrivée : ${checkIn}` : ''}\n• Total estimé : ${totalText} DA`;

  const whatsappUrl = buildWhatsappLink(listing.whatsapp || listing.phone, richWhatsappMessage);
  const telUrl = buildTelLink(listing.phone);

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(listing.phone);
      setPhoneCopied(true);
      onNotify(lang === 'ar' ? 'تم نسخ رقم الهاتف' : 'Numéro copié');
      setTimeout(() => setPhoneCopied(false), 1800);
    } catch {
      onNotify(listing.phone);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?listing=${encodeURIComponent(listing.id)}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: listing.title,
          text: `${listing.title} — ${priceText} ${t.currency}${t.perNight}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onNotify(t.linkCopied);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify(shareUrl);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (listing.isStarterPreview) return;
    const cleanName = authorName.trim();
    const cleanComment = comment.trim();
    if (cleanName.length < 2 || cleanComment.length < 5) return;

    setSubmittingReview(true);
    const reviewId = generateDocId('rev');
    const path = `listings/${listing.id}/reviews`;
    try {
      await setDoc(doc(db, path, reviewId), {
        authorName: cleanName.slice(0, 60),
        rating: Math.max(1, Math.min(5, Math.round(rating))),
        comment: cleanComment.slice(0, 600),
        createdAt: serverTimestamp(),
      });
      setReviews((prev) => [
        { id: reviewId, authorName: cleanName, rating, comment: cleanComment, createdAt: new Date() },
        ...prev,
      ]);
      setAuthorName('');
      setComment('');
      setRating(5);
      onNotify(t.reviewSent);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `${path}/${reviewId}`);
    } finally {
      setSubmittingReview(false);
    }
  };

  const computedAvg =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : listing.rating;

  const isFresh = isNewListing(listing);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={listing.title}
    >
      <div className="min-h-full flex items-start md:items-center justify-center p-0 md:p-6">
        <div className="w-full max-w-4xl bg-[#F7F9FB] md:rounded-3xl border border-[#E6EBF0] shadow-2xl overflow-hidden animate-fade-up">
          {/* Top action bar */}
          <div className="sticky top-0 z-10 h-14 px-4 md:px-6 bg-[#F7F9FB]/95 backdrop-blur-md border-b border-[#E6EBF0] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F172A] hover:text-[#0A58CA] min-h-[40px] cursor-pointer"
            >
              <X className="w-5 h-5" />
              <span>{t.back}</span>
            </button>
            <div className="flex items-center gap-2">
              {onToggleCompare && (
                <button
                  type="button"
                  onClick={() => onToggleCompare(listing.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold min-h-[40px] cursor-pointer transition-colors ${
                    isCompared
                      ? 'border-[#0A58CA] bg-[#0A58CA] text-white'
                      : 'border-[#E6EBF0] bg-white text-[#0F172A] hover:border-[#0A58CA]'
                  }`}
                >
                  <Scale className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {lang === 'ar' ? 'مقارنة' : 'Comparer'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleFavorite(listing.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold min-h-[40px] cursor-pointer transition-colors ${
                  isFavorite
                    ? 'border-[#B8434D]/30 bg-[#B8434D]/10 text-[#9B323C]'
                    : 'border-[#E6EBF0] bg-white text-[#0F172A] hover:border-[#0A58CA]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                <span className="hidden sm:inline">{t.navFavorites}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleShare()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6EBF0] bg-white text-xs font-semibold text-[#0F172A] hover:border-[#0A58CA] min-h-[40px] cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-[#0A58CA]" /> : <Share2 className="w-4 h-4" />}
                <span className="hidden sm:inline">{t.share}</span>
              </button>
            </div>
          </div>

          <div className="p-4 md:p-6 space-y-6 pb-28 md:pb-8">
            {/* Gallery */}
            <div className="space-y-3">
              <div className="relative aspect-[16/10] md:aspect-[16/9] rounded-2xl overflow-hidden bg-[#EEF4FF] border border-[#E6EBF0]">
                <SmartImage
                  src={listing.images[activeImage] ?? listing.images[0]}
                  alt={listing.title}
                  fallbackTitle={listing.title}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
              {listing.images.length > 1 && (
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                  {listing.images.map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveImage(idx)}
                      className={`relative w-20 h-14 md:w-24 md:h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                        idx === activeImage
                          ? 'border-[#0A58CA] opacity-100'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <SmartImage src={img} alt={`${listing.title} ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Header summary + Direct Contact CTA column */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6779]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0A58CA]">
                      <MapPin className="w-3.5 h-3.5" />
                      {wilayaLabel} — {listing.commune}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{PROPERTY_TYPE_LABELS[listing.type][lang]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {listing.rooms} {listing.rooms === 1 ? t.roomSingle : t.roomsUnit}
                    </span>
                    {listing.familiesOnly && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#0A58CA]">{t.badgeFamily}</span>
                      </>
                    )}
                  </div>

                  <h1 className="text-2xl md:text-3xl font-bold font-display text-[#0F172A] leading-tight text-balance">
                    {listing.title}
                  </h1>

                  <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                    {listing.isVip && (
                      <span className="inline-flex items-center gap-1 text-[#0A58CA]">
                        <Crown className="w-4 h-4 text-[#0A58CA]" />
                        {t.badgeVip}
                      </span>
                    )}
                    {listing.isVerified && (
                      <span className="inline-flex items-center gap-1 text-[#0A58CA]">
                        <BadgeCheck className="w-4 h-4" />
                        {t.badgeVerified}
                      </span>
                    )}
                    {listing.phoneVerified && (
                      <span className="inline-flex items-center gap-1 text-[#0A58CA]">
                        <PhoneCall className="w-3.5 h-3.5" />
                        {lang === 'ar' ? 'هاتف مؤكد' : 'Tél. confirmé'}
                      </span>
                    )}
                    {isFresh && <span className="text-[#0A58CA]">{t.badgeNew}</span>}
                    {computedAvg > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#0F172A] tabular-nums">
                        <Star className="w-4 h-4 fill-[#93C5FD] text-[#0A58CA]" />
                        {computedAvg.toFixed(1)}
                        <span className="text-[#5B6779] font-normal">
                          ({reviews.length || listing.reviewCount})
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div className="pt-4 border-t border-[#E6EBF0]">
                  <h2 className="text-base font-bold font-display text-[#0F172A] mb-2">
                    {t.descriptionTitle}
                  </h2>
                  <p className="text-sm text-[#5B6779] leading-7 whitespace-pre-line">
                    {listing.description}
                  </p>
                </div>

                {/* Amenities */}
                {listing.amenities.length > 0 && (
                  <div className="pt-4 border-t border-[#E6EBF0]">
                    <h2 className="text-base font-bold font-display text-[#0F172A] mb-3">
                      {t.amenitiesTitle}
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {listing.amenities.map((key) => {
                        const Icon = AMENITY_ICONS[key] ?? Check;
                        return (
                          <div
                            key={key}
                            className="flex items-center gap-2.5 text-sm text-[#0F172A] py-1.5"
                          >
                            <Icon className="w-4.5 h-4.5 text-[#0A58CA] shrink-0" />
                            <span>{AMENITY_LABELS[key][lang]}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Exclusive Algerian Road Distance & Fuel Cost Calculator */}
                <div className="bg-white border border-[#E6EBF0] rounded-2xl p-4 md:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Navigation className="w-4 h-4 text-[#0A58CA]" />
                      <h2 className="text-sm font-bold text-[#0F172A]">
                        {lang === 'ar'
                          ? 'حاسبة المسافة وتكلفة الوقود من ولايتك'
                          : 'Distance & budget carburant depuis votre wilaya'}
                      </h2>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <label
                      htmlFor="detail-from-wilaya"
                      className="text-xs font-semibold text-[#5B6779] shrink-0"
                    >
                      {lang === 'ar' ? 'ولاية الانطلاق:' : 'Départ :'}
                    </label>
                    <select
                      id="detail-from-wilaya"
                      value={fromWilaya}
                      onChange={(e) => setFromWilaya(e.target.value)}
                      className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-xs font-semibold text-[#0F172A]"
                    >
                      {WILAYAS.map((w) => (
                        <option key={w.code} value={w.code}>
                          {w.code} — {lang === 'ar' ? w.nameAr : w.nameFr}
                        </option>
                      ))}
                    </select>
                  </div>

                  {tripEstimate && (
                    <div className="grid grid-cols-3 gap-2.5 pt-1">
                      <div className="rounded-xl bg-[#F7F9FB] border border-[#E6EBF0] p-3 text-center">
                        <p className="text-[11px] text-[#5B6779]">
                          {lang === 'ar' ? 'المسافة (تقريبية)' : 'Distance'}
                        </p>
                        <p className="text-sm md:text-base font-bold text-[#0F172A] tabular-nums mt-0.5">
                          {tripEstimate.distanceKm} {lang === 'ar' ? 'كم' : 'km'}
                        </p>
                        <p className="text-[10px] text-[#5B6779] tabular-nums mt-0.5">
                          {tripEstimate.durationHours > 0
                            ? `${tripEstimate.durationHours}${lang === 'ar' ? 'س' : 'h'} ${tripEstimate.durationMins}${lang === 'ar' ? 'د' : 'min'}`
                            : `${tripEstimate.durationMins} ${lang === 'ar' ? 'دقيقة' : 'min'}`}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#F7F9FB] border border-[#E2E8F0] p-3 text-center">
                        <p className="text-[11px] text-[#0A58CA] inline-flex items-center justify-center gap-1">
                          <Fuel className="w-3 h-3" />
                          <span>{lang === 'ar' ? 'بنزين' : 'Essence'}</span>
                        </p>
                        <p className="text-sm md:text-base font-bold text-[#0A58CA] tabular-nums mt-0.5">
                          {formatPrice(tripEstimate.fuelEssenceDzd, lang)} {t.currency}
                        </p>
                        <p className="text-[10px] text-[#0A58CA]/80 mt-0.5">
                          {lang === 'ar' ? 'ذهاباً فقط' : 'Aller simple'}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#EEF4FF] border border-[#CBE0E1] p-3 text-center">
                        <p className="text-[11px] text-[#0A58CA] inline-flex items-center justify-center gap-1">
                          <Fuel className="w-3 h-3" />
                          <span>{lang === 'ar' ? 'مازوت' : 'Gasoil'}</span>
                        </p>
                        <p className="text-sm md:text-base font-bold text-[#0F172A] tabular-nums mt-0.5">
                          {formatPrice(tripEstimate.fuelDieselDzd, lang)} {t.currency}
                        </p>
                        <p className="text-[10px] text-[#0A58CA]/80 mt-0.5">
                          {lang === 'ar' ? 'ذهاباً فقط' : 'Aller simple'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Nearby Tourism Attractions in Same Wilaya */}
                {nearbySpots.length > 0 && (
                  <div className="bg-[#F7F9FB] border border-[#E2E8F0] rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0A58CA]">
                      <Compass className="w-4 h-4 text-[#0A58CA]" />
                      <span>
                        {lang === 'ar'
                          ? `معالم قريبة تستحق الزيارة في ${wilayaLabel}`
                          : `À découvrir à ${wilayaLabel}`}
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {nearbySpots.map((spot) => (
                        <div key={spot.id} className="bg-white border border-[#E6EBF0] rounded-xl p-3">
                          <p className="text-xs font-bold text-[#0F172A]">
                            {lang === 'ar' ? spot.nameAr : spot.nameFr}
                          </p>
                          <p className="text-[11px] text-[#5B6779] mt-0.5 leading-relaxed">
                            {lang === 'ar' ? spot.subtitleAr : spot.subtitleFr}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky booking/contact summary card */}
              <aside className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#5B6779] mb-1">
                      {t.locationLabel}: {wilayaLabel}
                    </p>
                    <div className="flex flex-wrap items-baseline gap-1.5 tabular-nums">
                      {discount > 0 && (
                        <span className="text-sm text-[#8B8478] line-through">
                          {formatPrice(listing.pricePerNight, lang)}
                        </span>
                      )}
                      <span className="text-3xl font-bold text-[#0F172A]">{priceText}</span>
                      <span className="text-sm font-bold text-[#0A58CA]">{t.currency}</span>
                      <span className="text-sm text-[#5B6779]">{t.perNight}</span>
                      {discount > 0 && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#BE123C] text-white">
                          -{discount}%
                        </span>
                      )}
                    </div>
                    {euroVisible && (
                      <p className="text-xs font-semibold text-[#0A58CA] tabular-nums mt-0.5">
                        {formatEuroApprox(effectivePrice)}{' '}
                        <span className="font-normal text-[#5B6779]">
                          ({lang === 'ar' ? 'سعر تقريبي للمغتربين' : 'indicatif'})
                        </span>
                      </p>
                    )}
                    {priceDiffPct !== null && Math.abs(priceDiffPct) >= 5 && (
                      <p
                        className={`text-[11px] font-bold mt-1 ${
                          priceDiffPct < 0 ? 'text-[#0A58CA]' : 'text-[#0A58CA]'
                        }`}
                      >
                        {priceDiffPct < 0
                          ? lang === 'ar'
                            ? `أقل بـ ${Math.abs(priceDiffPct)}% من متوسط الولاية`
                            : `${Math.abs(priceDiffPct)}% sous la moyenne locale`
                          : lang === 'ar'
                            ? `فئة مميزة (+${priceDiffPct}% عن المتوسط)`
                            : `Gamme supérieure (+${priceDiffPct}%)`}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleEuro}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold shrink-0 cursor-pointer transition-colors ${
                      euroVisible
                        ? 'bg-[#F7F9FB] border-[#0A58CA] text-[#0A58CA]'
                        : 'bg-[#F7F9FB] border-[#E6EBF0] text-[#5B6779] hover:border-[#0A58CA]'
                    }`}
                  >
                    {euroVisible ? 'EUR ✓' : 'دج / EUR'}
                  </button>
                </div>

                <div className="pt-3 border-t border-[#E6EBF0] space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="detail-checkin" className="block text-[11px] font-semibold text-[#5B6779] mb-1">
                        {lang === 'ar' ? 'تاريخ الدخول (اختياري)' : 'Arrivée (optionnel)'}
                      </label>
                      <input
                        id="detail-checkin"
                        type="date"
                        value={checkIn}
                        onChange={(e) => setCheckIn(e.target.value)}
                        className="w-full min-h-[40px] px-2.5 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-xs text-[#0F172A]"
                      />
                    </div>
                    <div>
                      <label htmlFor="detail-nights" className="block text-[11px] font-semibold text-[#5B6779] mb-1">
                        {lang === 'ar' ? 'عدد الليالي' : 'Nombre de nuits'}
                      </label>
                      <div className="flex items-center justify-between min-h-[40px] px-1 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB]">
                        <button
                          type="button"
                          onClick={() => setNights((n) => Math.max(1, n - 1))}
                          className="w-8 h-8 rounded-lg hover:bg-white font-bold text-[#0F172A] cursor-pointer"
                          aria-label="Decrease nights"
                        >
                          -
                        </button>
                        <span className="text-sm font-bold tabular-nums text-[#0F172A]">{nights}</span>
                        <button
                          type="button"
                          onClick={() => setNights((n) => Math.min(30, n + 1))}
                          className="w-8 h-8 rounded-lg hover:bg-white font-bold text-[#0F172A] cursor-pointer"
                          aria-label="Increase nights"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-[#F7F9FB] border border-[#E2E8F0] px-3.5 py-2.5 text-sm">
                    <span className="text-[#0A58CA] text-xs font-semibold">
                      {lang === 'ar' ? 'التكلفة التقديرية' : 'Total estimé'}
                    </span>
                    <div className="text-end tabular-nums">
                      <span className="font-bold text-[#0F172A]">
                        {totalText} {t.currency}
                      </span>
                      {euroVisible && (
                        <span className="block text-[11px] font-semibold text-[#0A58CA]">
                          {formatEuroApprox(estimatedTotal)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E6EBF0] text-sm text-[#5B6779]">
                  <span>{t.ownerLabel}: </span>
                  <strong className="text-[#0F172A]">{listing.ownerName}</strong>
                </div>

                <div className="space-y-2.5">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#0A58CA] hover:bg-[#084298] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>{t.whatsappOwner}</span>
                  </a>
                  <div className="flex gap-2">
                    <a
                      href={telUrl}
                      className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-[#F7F9FB] border border-[#0A58CA] text-[#0F172A] hover:bg-[#EEF4FF] text-sm font-bold flex items-center justify-center gap-2 transition-colors tabular-nums"
                    >
                      <Phone className="w-4.5 h-4.5" />
                      <span dir="ltr">{listing.phone}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyPhone()}
                      aria-label={lang === 'ar' ? 'نسخ رقم الهاتف' : 'Copier le numéro'}
                      className="min-w-[48px] min-h-[48px] rounded-xl bg-[#F7F9FB] border border-[#E6EBF0] hover:border-[#0A58CA] text-[#0F172A] flex items-center justify-center cursor-pointer transition-colors"
                    >
                      {phoneCopied ? (
                        <Check className="w-4.5 h-4.5 text-[#0A58CA]" />
                      ) : (
                        <Copy className="w-4.5 h-4.5" />
                      )}
                    </button>
                  </div>
                </div>
                {/* Simple 14-day Availability Calendar */}
                <div className="pt-3 border-t border-[#E6EBF0] space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A]">
                      <CalendarDays className="w-3.5 h-3.5 text-[#0A58CA]" />
                      <span>{lang === 'ar' ? 'التوفّر (14 يوماً القادمة)' : 'Disponibilité (14 j)'}</span>
                    </span>
                    <span className="text-[#5B6779]">
                      {lang === 'ar' ? 'أحمر = محجوز' : 'Rouge = pris'}
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {upcomingDays.map((d) => (
                      <div
                        key={d.iso}
                        title={`${d.iso} ${d.booked ? (lang === 'ar' ? '(محجوز)' : '(réservé)') : (lang === 'ar' ? '(متاح)' : '(libre)')}`}
                        className={`rounded-lg py-1.5 text-center border text-[11px] tabular-nums ${
                          d.booked
                            ? 'bg-[#E11D48]/12 border-[#E11D48]/35 text-[#8F2A33] line-through font-bold'
                            : 'bg-[#EEF4FF] border-[#CBE0E1] text-[#0F172A] font-semibold'
                        }`}
                      >
                        <span className="block leading-none">{d.dayNum}</span>
                        <span className="block text-[9px] opacity-75 mt-0.5 leading-none truncate px-0.5">
                          {d.monthShort}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Discreet Report Listing button & inline form */}
                <div className="pt-2 border-t border-[#E6EBF0]">
                  {reportSent ? (
                    <p className="text-xs font-semibold text-[#0A58CA]">
                      {lang === 'ar' ? 'تم استلام بلاغك بنجاح.' : 'Signalement enregistré.'}
                    </p>
                  ) : !showReport ? (
                    <button
                      type="button"
                      onClick={() => setShowReport(true)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5B6779] hover:text-[#9B323C] cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ar' ? 'بلّغ عن إعلان مشبوه أو سعر خاطئ' : 'Signaler cette annonce'}
                      </span>
                    </button>
                  ) : (
                    <form
                      onSubmit={(e) => void handleSubmitReport(e)}
                      className="bg-[#F7F9FB] border border-[#E6EBF0] rounded-xl p-3 space-y-2.5 animate-fade-up"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0F172A]">
                          {lang === 'ar' ? 'سبب التبليغ' : 'Motif du signalement'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowReport(false)}
                          className="text-[#5B6779] cursor-pointer"
                          aria-label={t.close}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <select
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value as ReportReason)}
                        className="w-full min-h-[38px] px-2.5 rounded-lg border border-[#E6EBF0] bg-white text-xs text-[#0F172A]"
                      >
                        <option value="wrong_price">
                          {lang === 'ar' ? 'سعر خاطئ أو غير حقيقي' : 'Prix incorrect'}
                        </option>
                        <option value="fake_scam">
                          {lang === 'ar' ? 'إعلان وهمي أو محاولة احتيال' : 'Annonce suspecte / arnaque'}
                        </option>
                        <option value="bad_phone">
                          {lang === 'ar' ? 'رقم الهاتف لا يعمل' : 'Numéro injoignable'}
                        </option>
                        <option value="mismatch">
                          {lang === 'ar' ? 'الصور لا تطابق الواقع' : 'Photos non conformes'}
                        </option>
                        <option value="other">{lang === 'ar' ? 'سبب آخر' : 'Autre'}</option>
                      </select>
                      <textarea
                        rows={2}
                        maxLength={400}
                        value={reportDetails}
                        onChange={(e) => setReportDetails(e.target.value)}
                        placeholder={
                          lang === 'ar' ? 'تفاصيل إضافية (اختياري)...' : 'Précisions (optionnel)...'
                        }
                        className="w-full p-2.5 rounded-lg border border-[#E6EBF0] bg-white text-xs text-[#0F172A]"
                      />
                      <button
                        type="submit"
                        disabled={submittingReport}
                        className="w-full min-h-[36px] rounded-lg bg-[#9B323C] hover:bg-[#822831] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {submittingReport
                          ? t.submitting
                          : lang === 'ar'
                            ? 'إرسال البلاغ للإدارة'
                            : 'Envoyer le signalement'}
                      </button>
                    </form>
                  )}
                </div>
              </aside>
            </div>

            {/* Reviews Section */}
            <section className="pt-6 border-t border-[#E6EBF0] space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold font-display text-[#0F172A]">{t.reviewsTitle}</h2>
                {reviews.length > 0 && (
                  <span className="text-xs font-semibold text-[#5B6779] tabular-nums">
                    {reviews.length}
                  </span>
                )}
              </div>

              {listing.isStarterPreview ? (
                <p className="text-sm text-[#0A58CA] bg-[#F7F9FB] border border-[#E2E8F0] rounded-xl p-4">
                  {t.reviewPreviewHint}
                </p>
              ) : (
                <>
                  {/* Submit review form */}
                  <form
                    onSubmit={(e) => void handleSubmitReview(e)}
                    className="bg-white border border-[#E6EBF0] rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-sm font-bold text-[#0F172A]">{t.addReviewTitle}</span>
                      <div className="flex items-center gap-1" role="group" aria-label="Rating">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            className="p-1 cursor-pointer"
                            aria-label={`${star} stars`}
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= rating
                                  ? 'fill-[#93C5FD] text-[#0A58CA]'
                                  : 'text-[#D6CFC2]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder={t.yourName}
                      className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] focus:bg-white focus:border-[#0A58CA]"
                    />
                    <textarea
                      required
                      minLength={5}
                      maxLength={600}
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder={t.reviewPlaceholder}
                      className="w-full p-3.5 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] focus:bg-white focus:border-[#0A58CA]"
                    />
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#0A58CA] disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      {submittingReview ? t.submitting : t.submitReview}
                    </button>
                  </form>

                  {/* Review list */}
                  {reviewsLoading ? (
                    <p className="text-sm text-[#5B6779]">...</p>
                  ) : reviews.length === 0 ? (
                    <p className="text-sm text-[#5B6779]">{t.noReviewsYet}</p>
                  ) : (
                    <div className="divide-y divide-[#E6EBF0]">
                      {reviews.map((rev) => (
                        <div key={rev.id} className="py-4 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#0F172A]">{rev.authorName}</span>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A58CA] tabular-nums">
                              <Star className="w-3.5 h-3.5 fill-[#93C5FD] text-[#0A58CA]" />
                              {rev.rating}.0
                            </span>
                          </div>
                          <p className="text-sm text-[#5B6779] leading-relaxed">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>

          {/* Mobile sticky bottom contact bar */}
          <div className="md:hidden fixed bottom-0 inset-x-0 z-20 p-3 bg-[#F7F9FB]/95 backdrop-blur-md border-t border-[#E6EBF0] flex gap-2.5 pb-safe">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[46px] rounded-xl bg-[#0A58CA] text-white text-sm font-bold flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4.5 h-4.5" />
              <span>{t.whatsappOwner}</span>
            </a>
            <a
              href={telUrl}
              className="flex-1 min-h-[46px] rounded-xl bg-white border border-[#0A58CA] text-[#0F172A] text-sm font-bold flex items-center justify-center gap-2"
            >
              <Phone className="w-4.5 h-4.5" />
              <span>{t.callOwner}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
