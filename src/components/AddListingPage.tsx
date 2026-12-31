import { useState } from 'react';
import { Calculator, Camera, CheckCircle2, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { AMENITY_LABELS, COPY, PROPERTY_TYPE_LABELS, formatPrice } from '../data/i18n';
import { PRESET_IMAGES } from '../data/starterListings';
import { AMENITY_KEYS, getWilayaByCode, PROPERTY_TYPES, WILAYAS } from '../data/wilayas';
import { db, generateDocId, handleFirestoreError, OperationType } from '../lib/firebase';
import { compressAndUploadPhoto } from '../lib/imageUpload';
import { isSafeImageUrl, validateListingDraft } from '../lib/validation';
import type { AmenityKey, Language, PropertyType } from '../types';
import { SmartImage } from './SmartImage';

interface AddListingPageProps {
  lang: Language;
  onBackHome: () => void;
}

export function AddListingPage({ lang, onBackHome }: AddListingPageProps) {
  const t = COPY[lang];

  const [title, setTitle] = useState('');
  const [wilayaCode, setWilayaCode] = useState('18');
  const [commune, setCommune] = useState('');
  const [type, setType] = useState<PropertyType>('apartment');
  const [pricePerNight, setPricePerNight] = useState('8000');
  const [rooms, setRooms] = useState('3');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [description, setDescription] = useState('');
  const [familiesOnly, setFamiliesOnly] = useState(true);
  const [amenities, setAmenities] = useState<AmenityKey[]>(['nearSea', 'ac', 'wifi']);
  const [images, setImages] = useState<string[]>([PRESET_IMAGES[1].url]);
  const [imageUrlInput, setImageUrlInput] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');
  const [estNightsPerMonth, setEstNightsPerMonth] = useState(14);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadNotice, setUploadNotice] = useState('');
  const [localPreviews, setLocalPreviews] = useState<string[]>([]);

  const handlePhonePhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 6);
    if (files.length === 0) return;
    setUploadingPhotos(true);
    setUploadNotice('');
    let uploadedCount = 0;
    let fallbackCount = 0;
    for (const file of files) {
      try {
        const res = await compressAndUploadPhoto(file);
        if (res.uploadedUrl) {
          setImages((prev) =>
            prev.length < 6 && !prev.includes(res.uploadedUrl!)
              ? [...prev, res.uploadedUrl!]
              : prev,
          );
          uploadedCount += 1;
        } else {
          setLocalPreviews((prev) => [...prev, res.previewUrl].slice(0, 6));
          fallbackCount += 1;
        }
      } catch {
        fallbackCount += 1;
      }
    }
    if (uploadedCount > 0 && fallbackCount === 0) {
      setUploadNotice(
        lang === 'ar'
          ? `تم ضغط ورفع ${uploadedCount} صور بنجاح.`
          : `${uploadedCount} photo(s) compressée(s) et envoyée(s).`,
      );
    } else if (fallbackCount > 0) {
      setUploadNotice(
        lang === 'ar'
          ? 'تم تجهيز معاينة الصورة من هاتفك! إن لم يُفعَّل تخزين الصور بعد، يمكنك إرسالها لنا في واتساب بعد الإرسال أو لصق رابط https:// مباشرة.'
          : 'Aperçu prêt ! Si le stockage n’est pas activé, vous pourrez nous envoyer les photos par WhatsApp après soumission ou coller un lien https://.',
      );
    }
    setUploadingPhotos(false);
    e.target.value = '';
  };

  const toggleAmenity = (key: AmenityKey) => {
    setAmenities((prev) =>
      prev.includes(key) ? prev.filter((a) => a !== key) : [...prev, key].slice(0, 8),
    );
  };

  const addImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!isSafeImageUrl(trimmed)) {
      setFormError(
        lang === 'ar'
          ? 'يرجى إدخال رابط صورة صالح يبدأ بـ https://'
          : 'Veuillez saisir une URL d’image valide commençant par https://',
      );
      return;
    }
    if (images.length >= 6) return;
    if (!images.includes(trimmed)) {
      setImages((prev) => [...prev, trimmed]);
    }
    setImageUrlInput('');
    setFormError('');
  };

  const togglePresetImage = (url: string) => {
    setImages((prev) => {
      if (prev.includes(url)) {
        return prev.length > 1 ? prev.filter((u) => u !== url) : prev;
      }
      return prev.length < 6 ? [...prev, url] : prev;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const wilaya = getWilayaByCode(wilayaCode);
    const check = validateListingDraft({
      title,
      description,
      wilayaCode,
      wilayaName: wilaya ? wilaya.nameAr : wilayaCode,
      commune,
      type,
      pricePerNight: Number(pricePerNight),
      rooms: Number(rooms),
      familiesOnly,
      amenities,
      phone,
      whatsapp: whatsapp.trim() || phone,
      ownerName,
      images,
    });

    if (!check.valid || !check.sanitized) {
      setFormError(t.validationError);
      return;
    }

    setSubmitting(true);
    const listingId = generateDocId('lst');
    try {
      await setDoc(doc(db, 'listings', listingId), {
        ...check.sanitized,
        status: 'pending',
        isVip: false,
        isVerified: false,
        rating: 0,
        reviewCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `listings/${listingId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setCommune('');
    setPricePerNight('8000');
    setRooms('3');
    setOwnerName('');
    setPhone('');
    setWhatsapp('');
    setDescription('');
    setAmenities(['nearSea', 'ac', 'wifi']);
    setImages([PRESET_IMAGES[1].url]);
    setSubmitted(false);
    setFormError('');
  };

  if (submitted) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#E6EBF0] rounded-3xl p-8 md:p-10 space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#EEF4FF] text-[#0A58CA] flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold font-display text-[#0F172A]">
            {t.submitSuccessTitle}
          </h1>
          <p className="text-sm text-[#5B6779] leading-relaxed">{t.submitSuccessSub}</p>
          <div className="pt-4 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={resetForm}
              className="px-5 py-2.5 rounded-xl bg-[#0A58CA] hover:bg-[#084298] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.submitAnother}
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="px-5 py-2.5 rounded-xl border border-[#E6EBF0] text-[#0F172A] hover:border-[#0A58CA] text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.navHome}
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-4 md:px-6 py-8 md:py-12 pb-24 md:pb-12">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold font-display text-[#0F172A] text-balance">
          {t.addPageTitle}
        </h1>
        <p className="mt-2 text-sm text-[#5B6779] leading-relaxed max-w-2xl">{t.addPageSub}</p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white border border-[#E6EBF0] rounded-2xl p-5 md:p-8 space-y-6"
      >
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-[#B8434D]/30 bg-[#B8434D]/10 px-4 py-3 text-sm font-semibold text-[#8F2A33]"
          >
            {formError}
          </div>
        )}

        {/* Title */}
        <div>
          <label htmlFor="prop-title" className="block text-sm font-bold text-[#0F172A] mb-1.5">
            {t.fieldTitle} *
          </label>
          <input
            id="prop-title"
            type="text"
            required
            minLength={3}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.fieldTitlePh}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] focus:bg-white focus:border-[#0A58CA]"
          />
        </div>

        {/* Wilaya + Commune */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prop-wilaya" className="block text-sm font-bold text-[#0F172A] mb-1.5">
              {t.fieldWilaya} *
            </label>
            <select
              id="prop-wilaya"
              value={wilayaCode}
              onChange={(e) => setWilayaCode(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] focus:bg-white focus:border-[#0A58CA]"
            >
              {WILAYAS.map((w) => (
                <option key={w.code} value={w.code}>
                  {w.code} — {lang === 'ar' ? w.nameAr : w.nameFr}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="prop-commune" className="block text-sm font-bold text-[#0F172A] mb-1.5">
              {t.fieldCommune} *
            </label>
            <input
              id="prop-commune"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={commune}
              onChange={(e) => setCommune(e.target.value)}
              placeholder={t.fieldCommunePh}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] focus:bg-white focus:border-[#0A58CA]"
            />
          </div>
        </div>

        {/* Type + Price + Rooms */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="prop-type" className="block text-sm font-bold text-[#0F172A] mb-1.5">
              {t.fieldType} *
            </label>
            <select
              id="prop-type"
              value={type}
              onChange={(e) => setType(e.target.value as PropertyType)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] focus:bg-white focus:border-[#0A58CA]"
            >
              {PROPERTY_TYPES.map((pt) => (
                <option key={pt} value={pt}>
                  {PROPERTY_TYPE_LABELS[pt][lang]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="prop-price" className="block text-sm font-bold text-[#0F172A] mb-1.5">
              {t.fieldPrice} *
            </label>
            <input
              id="prop-price"
              type="number"
              required
              min={1000}
              max={500000}
              step={500}
              value={pricePerNight}
              onChange={(e) => setPricePerNight(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] tabular-nums focus:bg-white focus:border-[#0A58CA]"
            />
          </div>
          <div>
            <label htmlFor="prop-rooms" className="block text-sm font-bold text-[#0F172A] mb-1.5">
              {t.fieldRooms} *
            </label>
            <input
              id="prop-rooms"
              type="number"
              required
              min={1}
              max={20}
              value={rooms}
              onChange={(e) => setRooms(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] tabular-nums focus:bg-white focus:border-[#0A58CA]"
            />
          </div>
        </div>

        {/* Owner Revenue Estimator */}
        {Number(pricePerNight) >= 1000 && (
          <div className="rounded-2xl bg-[#EEF4FF] border border-[#CBE0E1] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                <Calculator className="w-4 h-4 text-[#0A58CA]" />
                <span>
                  {lang === 'ar' ? 'حاسبة أرباحك المتوقعة كصاحب عقار' : 'Estimation de vos revenus'}
                </span>
              </span>
              <span className="text-xs font-bold text-[#0A58CA] tabular-nums">
                {estNightsPerMonth} {lang === 'ar' ? 'ليلة / شهر' : 'nuits / mois'}
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={28}
              value={estNightsPerMonth}
              onChange={(e) => setEstNightsPerMonth(Number(e.target.value))}
              className="w-full accent-[#0A58CA] cursor-pointer"
            />
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-white border border-[#E6EBF0] rounded-xl p-2.5">
                <p className="text-[11px] text-[#5B6779]">
                  {lang === 'ar' ? 'الدخل الشهري التقديري' : 'Revenu mensuel'}
                </p>
                <p className="text-base font-bold text-[#0F172A] tabular-nums mt-0.5">
                  {formatPrice(Number(pricePerNight) * estNightsPerMonth, lang)} {t.currency}
                </p>
              </div>
              <div className="bg-[#F7F9FB] border border-[#E2E8F0] rounded-xl p-2.5">
                <p className="text-[11px] text-[#0A58CA]">
                  {lang === 'ar' ? 'موسم الصيف (3 أشهر)' : 'Saison d’été (3 mois)'}
                </p>
                <p className="text-base font-bold text-[#0A58CA] tabular-nums mt-0.5">
                  {formatPrice(Number(pricePerNight) * estNightsPerMonth * 3, lang)} {t.currency}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Owner + Phone + WhatsApp */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="prop-owner" className="block text-sm font-bold text-[#0F172A] mb-1.5">
              {t.fieldOwnerName} *
            </label>
            <input
              id="prop-owner"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] focus:bg-white focus:border-[#0A58CA]"
            />
          </div>
          <div>
            <label htmlFor="prop-phone" className="block text-sm font-bold text-[#0F172A] mb-1.5">
              {t.fieldPhone} *
            </label>
            <input
              id="prop-phone"
              type="tel"
              required
              dir="ltr"
              placeholder="0550 00 00 00"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] tabular-nums focus:bg-white focus:border-[#0A58CA]"
            />
          </div>
          <div>
            <label htmlFor="prop-wa" className="block text-sm font-bold text-[#0F172A] mb-1.5">
              {t.fieldWhatsapp}
            </label>
            <input
              id="prop-wa"
              type="tel"
              dir="ltr"
              placeholder="+213 550 00 00 00"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] tabular-nums focus:bg-white focus:border-[#0A58CA]"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="prop-desc" className="block text-sm font-bold text-[#0F172A] mb-1.5">
            {t.fieldDescription} *
          </label>
          <textarea
            id="prop-desc"
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.fieldDescriptionPh}
            className="w-full p-3.5 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] leading-relaxed focus:bg-white focus:border-[#0A58CA]"
          />
        </div>

        {/* Families only switch */}
        <label className="flex items-start gap-3 p-4 rounded-xl border border-[#E2E8F0] bg-[#F7F9FB] cursor-pointer">
          <input
            type="checkbox"
            checked={familiesOnly}
            onChange={(e) => setFamiliesOnly(e.target.checked)}
            className="mt-0.5 w-4.5 h-4.5 accent-[#0A58CA]"
          />
          <div>
            <span className="block text-sm font-bold text-[#0F172A]">{t.fieldFamiliesOnly}</span>
            <span className="block text-xs text-[#0A58CA] mt-0.5">{t.fieldFamiliesOnlySub}</span>
          </div>
        </label>

        {/* Amenities */}
        <div>
          <span className="block text-sm font-bold text-[#0F172A] mb-2.5">{t.fieldAmenities}</span>
          <div className="flex flex-wrap gap-2">
            {AMENITY_KEYS.map((key) => {
              const active = amenities.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleAmenity(key)}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer min-h-[40px] ${
                    active
                      ? 'bg-[#0A58CA] border-[#0A58CA] text-white'
                      : 'bg-white border-[#E6EBF0] text-[#0F172A] hover:border-[#0A58CA]'
                  }`}
                >
                  {AMENITY_LABELS[key][lang]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Images */}
        <div className="space-y-3 pt-2 border-t border-[#E6EBF0]">
          <div>
            <span className="block text-sm font-bold text-[#0F172A]">{t.fieldImages} *</span>
            <span className="block text-xs text-[#5B6779] mt-0.5">{t.fieldImagesHint}</span>
          </div>

          {/* Direct Phone Camera / Gallery Upload */}
          <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#0A58CA]/60 bg-[#F7F9FB] hover:bg-[#F1F5F9] px-4 py-5 text-center cursor-pointer transition-colors">
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploadingPhotos || images.length >= 6}
              onChange={(e) => void handlePhonePhotos(e)}
              className="hidden"
            />
            <Camera className="w-6 h-6 text-[#0A58CA]" />
            <span className="text-xs md:text-sm font-bold text-[#0F172A]">
              {uploadingPhotos
                ? lang === 'ar'
                  ? 'جاري ضغط ورفع الصور...'
                  : 'Compression & envoi...'
                : lang === 'ar'
                  ? 'اختر صوراً مباشرة من هاتفك أو الكاميرا'
                  : 'Choisir des photos depuis votre téléphone'}
            </span>
            <span className="text-[11px] text-[#0A58CA]">
              {lang === 'ar'
                ? 'ضغط تلقائي سريع لتوفير الإنترنت (حتى 6 صور)'
                : 'Compression auto rapide pour mobile (max 6 photos)'}
            </span>
          </label>

          {uploadNotice && (
            <p className="text-xs font-semibold text-[#0A58CA] bg-[#EEF4FF] border border-[#CBE0E1] rounded-xl px-3.5 py-2.5 leading-relaxed">
              {uploadNotice}
            </p>
          )}

          {localPreviews.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {localPreviews.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="relative w-16 h-14 rounded-xl overflow-hidden border border-[#E2E8F0]"
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setLocalPreviews((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove preview"
                    className="absolute top-0.5 end-0.5 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="url"
              dir="ltr"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="https://example.com/photo.jpg"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#E6EBF0] bg-[#F7F9FB] text-sm text-[#0F172A] focus:bg-white focus:border-[#0A58CA]"
            />
            <button
              type="button"
              onClick={addImageUrl}
              className="px-4 min-h-[44px] rounded-xl bg-[#F7F9FB] border border-[#E2E8F0] text-[#0F172A] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#F1F5F9] transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.addImageUrlBtn}</span>
            </button>
          </div>

          {images.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {images.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="relative aspect-[4/3] rounded-xl overflow-hidden border border-[#E6EBF0] group"
                >
                  <SmartImage src={url} alt="" className="w-full h-full object-cover" />
                  {images.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove image"
                      className="absolute top-1 end-1 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-[#5B6779] mb-2 flex items-center gap-1.5">
              <ImagePlus className="w-3.5 h-3.5" />
              <span>{t.presetImagesLabel}</span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PRESET_IMAGES.map((preset) => {
                const selected = images.includes(preset.url);
                return (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => togglePresetImage(preset.url)}
                    className={`flex items-center gap-2 p-1.5 rounded-xl border text-start transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#0A58CA] bg-[#EEF4FF]'
                        : 'border-[#E6EBF0] bg-white hover:border-[#0A58CA]/50'
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt=""
                      className="w-11 h-9 rounded-lg object-cover shrink-0"
                    />
                    <span className="text-[11px] font-semibold text-[#0F172A] line-clamp-2">
                      {lang === 'ar' ? preset.labelAr : preset.labelFr}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[48px] rounded-xl bg-[#0A58CA] hover:bg-[#084298] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
        >
          {submitting ? t.submitting : t.submitListingBtn}
        </button>
      </form>
    </main>
  );
}
