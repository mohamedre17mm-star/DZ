import type { AmenityKey, PropertyType, Wilaya } from '../types';

export const WILAYAS: Wilaya[] = [
  { code: '01', nameAr: 'أدرار', nameFr: 'Adrar', region: 'sahara' },
  { code: '02', nameAr: 'الشلف', nameFr: 'Chlef', region: 'coast' },
  { code: '03', nameAr: 'الأغواط', nameFr: 'Laghouat', region: 'sahara' },
  { code: '04', nameAr: 'أم البواقي', nameFr: 'Oum El Bouaghi', region: 'highlands' },
  { code: '05', nameAr: 'باتنة', nameFr: 'Batna', region: 'highlands' },
  { code: '06', nameAr: 'بجاية', nameFr: 'Béjaïa', featured: true, region: 'coast' },
  { code: '07', nameAr: 'بسكرة', nameFr: 'Biskra', region: 'sahara' },
  { code: '08', nameAr: 'بشار', nameFr: 'Béchar', region: 'sahara' },
  { code: '09', nameAr: 'البليدة', nameFr: 'Blida', region: 'north' },
  { code: '10', nameAr: 'البويرة', nameFr: 'Bouira', region: 'north' },
  { code: '11', nameAr: 'تمنراست', nameFr: 'Tamanrasset', featured: true, region: 'sahara' },
  { code: '12', nameAr: 'تبسة', nameFr: 'Tébessa', region: 'highlands' },
  { code: '13', nameAr: 'تلمسان', nameFr: 'Tlemcen', region: 'coast' },
  { code: '14', nameAr: 'تيارت', nameFr: 'Tiaret', region: 'highlands' },
  { code: '15', nameAr: 'تيزي وزو', nameFr: 'Tizi Ouzou', region: 'coast' },
  { code: '16', nameAr: 'الجزائر العاصمة', nameFr: 'Alger', featured: true, region: 'coast' },
  { code: '17', nameAr: 'الجلفة', nameFr: 'Djelfa', region: 'highlands' },
  { code: '18', nameAr: 'جيجل', nameFr: 'Jijel', featured: true, region: 'coast' },
  { code: '19', nameAr: 'سطيف', nameFr: 'Sétif', region: 'highlands' },
  { code: '20', nameAr: 'سعيدة', nameFr: 'Saïda', region: 'highlands' },
  { code: '21', nameAr: 'سكيكدة', nameFr: 'Skikda', featured: true, region: 'coast' },
  { code: '22', nameAr: 'سيدي بلعباس', nameFr: 'Sidi Bel Abbès', region: 'north' },
  { code: '23', nameAr: 'عنابة', nameFr: 'Annaba', featured: true, region: 'coast' },
  { code: '24', nameAr: 'قالمة', nameFr: 'Guelma', region: 'north' },
  { code: '25', nameAr: 'قسنطينة', nameFr: 'Constantine', region: 'north' },
  { code: '26', nameAr: 'المدية', nameFr: 'Médéa', region: 'north' },
  { code: '27', nameAr: 'مستغانم', nameFr: 'Mostaganem', region: 'coast' },
  { code: '28', nameAr: 'المسيلة', nameFr: "M'Sila", region: 'highlands' },
  { code: '29', nameAr: 'معسكر', nameFr: 'Mascara', region: 'north' },
  { code: '30', nameAr: 'ورقلة', nameFr: 'Ouargla', region: 'sahara' },
  { code: '31', nameAr: 'وهران', nameFr: 'Oran', featured: true, region: 'coast' },
  { code: '32', nameAr: 'البيض', nameFr: 'El Bayadh', region: 'highlands' },
  { code: '33', nameAr: 'إليزي', nameFr: 'Illizi', region: 'sahara' },
  { code: '34', nameAr: 'برج بوعريريج', nameFr: 'Bordj Bou Arréridj', region: 'highlands' },
  { code: '35', nameAr: 'بومرداس', nameFr: 'Boumerdès', region: 'coast' },
  { code: '36', nameAr: 'الطارف', nameFr: 'El Tarf', region: 'coast' },
  { code: '37', nameAr: 'تندوف', nameFr: 'Tindouf', region: 'sahara' },
  { code: '38', nameAr: 'تيسمسيلت', nameFr: 'Tissemsilt', region: 'highlands' },
  { code: '39', nameAr: 'الوادي', nameFr: 'El Oued', region: 'sahara' },
  { code: '40', nameAr: 'خنشلة', nameFr: 'Khenchela', region: 'highlands' },
  { code: '41', nameAr: 'سوق أهراس', nameFr: 'Souk Ahras', region: 'north' },
  { code: '42', nameAr: 'تيبازة', nameFr: 'Tipaza', featured: true, region: 'coast' },
  { code: '43', nameAr: 'ميلة', nameFr: 'Mila', region: 'north' },
  { code: '44', nameAr: 'عين الدفلى', nameFr: 'Aïn Defla', region: 'north' },
  { code: '45', nameAr: 'النعامة', nameFr: 'Naâma', region: 'highlands' },
  { code: '46', nameAr: 'عين تموشنت', nameFr: 'Aïn Témouchent', region: 'coast' },
  { code: '47', nameAr: 'غرداية', nameFr: 'Ghardaïa', featured: true, region: 'sahara' },
  { code: '48', nameAr: 'غليزان', nameFr: 'Relizane', region: 'north' },
  { code: '49', nameAr: 'تيميمون', nameFr: 'Timimoun', featured: true, region: 'sahara' },
  { code: '50', nameAr: 'برج باجي مختار', nameFr: 'Bordj Badji Mokhtar', region: 'sahara' },
  { code: '51', nameAr: 'أولاد جلال', nameFr: 'Ouled Djellal', region: 'sahara' },
  { code: '52', nameAr: 'بني عباس', nameFr: 'Beni Abbès', region: 'sahara' },
  { code: '53', nameAr: 'عين صالح', nameFr: 'In Salah', region: 'sahara' },
  { code: '54', nameAr: 'عين قزام', nameFr: 'In Guezzam', region: 'sahara' },
  { code: '55', nameAr: 'تقرت', nameFr: 'Touggourt', region: 'sahara' },
  { code: '56', nameAr: 'جانت', nameFr: 'Djanet', region: 'sahara' },
  { code: '57', nameAr: 'المغير', nameFr: "El M'Ghair", region: 'sahara' },
  { code: '58', nameAr: 'المنيعة', nameFr: 'El Meniaa', region: 'sahara' },
];

export const FEATURED_WILAYA_CODES = ['18', '06', '31', '23', '42', '21', '16', '11', '49', '47'];

export const PROPERTY_TYPES: PropertyType[] = [
  'apartment',
  'villa',
  'studio',
  'chalet',
  'guesthouse',
  'hotel',
  'agency',
];

export const AMENITY_KEYS: AmenityKey[] = [
  'nearSea',
  'ac',
  'wifi',
  'parking',
  'pool',
  'kitchen',
  'heating',
  'garden',
];

export const PRIMARY_FILTER_AMENITIES: AmenityKey[] = ['nearSea', 'ac', 'wifi', 'parking', 'pool'];

export function getWilayaByCode(code: string): Wilaya | undefined {
  return WILAYAS.find((w) => w.code === code);
}

export function getWilayaLabel(code: string, lang: 'ar' | 'fr'): string {
  const w = getWilayaByCode(code);
  if (!w) return code;
  return lang === 'ar' ? w.nameAr : w.nameFr;
}
