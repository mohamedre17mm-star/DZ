import type { AmenityKey, Listing, PropertyType } from '../types';
import { AMENITY_KEYS, PROPERTY_TYPES } from '../data/wilayas';

export const WILAYA_CODE_REGEX = /^(0[1-9]|[1-4][0-9]|5[0-8])$/;
export const PHONE_REGEX = /^[0-9+\s-]{8,20}$/;

export function isSafeImageUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length < 10 || trimmed.length > 500) return false;
  if (trimmed.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface ListingDraft {
  title: string;
  description: string;
  wilayaCode: string;
  wilayaName: string;
  commune: string;
  type: PropertyType;
  pricePerNight: number;
  rooms: number;
  familiesOnly: boolean;
  amenities: AmenityKey[];
  phone: string;
  whatsapp: string;
  ownerName: string;
  images: string[];
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  sanitized?: ListingDraft;
}

export function validateListingDraft(draft: ListingDraft): ValidationResult {
  const errors: string[] = [];

  const title = draft.title.trim();
  if (title.length < 3 || title.length > 120) errors.push('title');

  const description = draft.description.trim();
  if (description.length < 10 || description.length > 2000) errors.push('description');

  const wilayaCode = draft.wilayaCode.trim();
  if (!WILAYA_CODE_REGEX.test(wilayaCode)) errors.push('wilayaCode');

  const wilayaName = draft.wilayaName.trim();
  if (wilayaName.length < 2 || wilayaName.length > 60) errors.push('wilayaName');

  const commune = draft.commune.trim();
  if (commune.length < 2 || commune.length > 80) errors.push('commune');

  if (!PROPERTY_TYPES.includes(draft.type)) errors.push('type');

  const pricePerNight = Math.round(Number(draft.pricePerNight));
  if (!Number.isFinite(pricePerNight) || pricePerNight < 1000 || pricePerNight > 500000) {
    errors.push('pricePerNight');
  }

  const rooms = Math.round(Number(draft.rooms));
  if (!Number.isFinite(rooms) || rooms < 1 || rooms > 20) errors.push('rooms');

  const phone = draft.phone.trim();
  if (!PHONE_REGEX.test(phone)) errors.push('phone');

  const whatsapp = (draft.whatsapp.trim() || phone).trim();
  if (!PHONE_REGEX.test(whatsapp)) errors.push('whatsapp');

  const ownerName = draft.ownerName.trim();
  if (ownerName.length < 2 || ownerName.length > 80) errors.push('ownerName');

  const amenities = draft.amenities
    .filter((a): a is AmenityKey => AMENITY_KEYS.includes(a))
    .slice(0, 8);

  const images = draft.images
    .map((u) => u.trim())
    .filter((u) => isSafeImageUrl(u))
    .slice(0, 6);

  if (images.length < 1) errors.push('images');

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    sanitized: {
      title,
      description,
      wilayaCode,
      wilayaName,
      commune,
      type: draft.type,
      pricePerNight,
      rooms,
      familiesOnly: Boolean(draft.familiesOnly),
      amenities,
      phone,
      whatsapp,
      ownerName,
      images,
    },
  };
}

export function normalizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    return `213${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsappLink(rawPhone: string, message: string): string {
  const digits = normalizeWhatsappNumber(rawPhone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildTelLink(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[^0-9+]/g, '');
  return `tel:${cleaned}`;
}

export function isNewListing(listing: Listing): boolean {
  if (!listing.createdAt) return false;
  let ms = 0;
  if (listing.createdAt instanceof Date) {
    ms = listing.createdAt.getTime();
  } else if (typeof listing.createdAt === 'object' && 'seconds' in listing.createdAt) {
    ms = listing.createdAt.seconds * 1000;
  }
  if (!ms) return false;
  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  return Date.now() - ms < sevenDays;
}
