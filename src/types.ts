export type Language = 'ar' | 'fr';

export type PropertyType =
  | 'apartment'
  | 'villa'
  | 'studio'
  | 'chalet'
  | 'guesthouse'
  | 'hotel'
  | 'agency';

export type AmenityKey =
  | 'nearSea'
  | 'ac'
  | 'wifi'
  | 'parking'
  | 'pool'
  | 'kitchen'
  | 'heating'
  | 'garden';

export type ListingStatus = 'pending' | 'approved' | 'rejected';

export interface Listing {
  id: string;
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
  status: ListingStatus;
  isVip: boolean;
  isVerified: boolean;
  phoneVerified?: boolean;
  discountPercent?: number;
  bookedDates?: string[];
  rating: number;
  reviewCount: number;
  createdAt?: { seconds: number; nanoseconds: number } | Date | null;
  updatedAt?: { seconds: number; nanoseconds: number } | Date | null;
  isStarterPreview?: boolean;
}

export type ReportReason =
  | 'wrong_price'
  | 'fake_scam'
  | 'bad_phone'
  | 'mismatch'
  | 'other';

export interface ListingReport {
  id: string;
  listingId: string;
  listingTitle: string;
  reason: ReportReason;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt?: { seconds: number; nanoseconds: number } | Date | null;
}

export interface Review {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: { seconds: number; nanoseconds: number } | Date | null;
}

export interface Wilaya {
  code: string;
  nameAr: string;
  nameFr: string;
  featured?: boolean;
  region: 'coast' | 'north' | 'highlands' | 'sahara';
}

export interface SearchFilters {
  wilayaCode: string;
  type: PropertyType | '';
  maxPrice: number | '';
  minRooms: number | '';
  familiesFilter: 'all' | 'families' | 'everyone';
  amenities: AmenityKey[];
  discountsOnly?: boolean;
  query: string;
}

export type TourismCategory = 'beach' | 'family' | 'sahara' | 'thermal';

export interface TourismSpot {
  id: string;
  category: TourismCategory;
  wilayaCode: string;
  nameAr: string;
  nameFr: string;
  subtitleAr: string;
  subtitleFr: string;
  descriptionAr: string;
  descriptionFr: string;
  bestSeasonAr: string;
  bestSeasonFr: string;
  highlightsAr: string[];
  highlightsFr: string[];
  image?: string;
  accentTone: 'sea' | 'sand' | 'pine' | 'thermal';
}

export type RouteView = 'home' | 'favorites' | 'add' | 'guide' | 'vip' | 'manage';
