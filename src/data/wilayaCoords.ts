// Approximate GPS coordinates for all 58 Algerian wilaya capitals
// Used to compute realistic road distances, travel duration, and fuel estimates.
export const WILAYA_COORDS: Record<string, [number, number]> = {
  '01': [27.8742, -0.2939], // Adrar
  '02': [36.1653, 1.3345], // Chlef
  '03': [33.8000, 2.8651], // Laghouat
  '04': [35.8754, 7.1135], // Oum El Bouaghi
  '05': [35.5559, 6.1741], // Batna
  '06': [36.7509, 5.0567], // Béjaïa
  '07': [34.8449, 5.7248], // Biskra
  '08': [31.6167, -2.2167], // Béchar
  '09': [36.4700, 2.8300], // Blida
  '10': [36.3749, 3.9020], // Bouira
  '11': [22.7850, 5.5228], // Tamanrasset
  '12': [35.4042, 8.1242], // Tébessa
  '13': [34.8783, -1.3150], // Tlemcen
  '14': [35.3710, 1.3170], // Tiaret
  '15': [36.7169, 4.0497], // Tizi Ouzou
  '16': [36.7538, 3.0588], // Alger
  '17': [34.6728, 3.2630], // Djelfa
  '18': [36.8206, 5.7667], // Jijel
  '19': [36.1898, 5.4108], // Sétif
  '20': [34.8303, 0.1517], // Saïda
  '21': [36.8796, 6.9092], // Skikda
  '22': [35.1899, -0.6309], // Sidi Bel Abbès
  '23': [36.9000, 7.7667], // Annaba
  '24': [36.4621, 7.4261], // Guelma
  '25': [36.3650, 6.6147], // Constantine
  '26': [36.2642, 2.7539], // Médéa
  '27': [35.9312, 0.0892], // Mostaganem
  '28': [35.7058, 4.5419], // M'Sila
  '29': [35.3966, 0.1403], // Mascara
  '30': [31.9493, 5.3250], // Ouargla
  '31': [35.6971, -0.6308], // Oran
  '32': [33.6832, 1.0193], // El Bayadh
  '33': [26.4833, 8.4667], // Illizi
  '34': [36.0732, 4.7611], // Bordj Bou Arréridj
  '35': [36.7594, 3.4772], // Boumerdès
  '36': [36.7672, 8.3138], // El Tarf
  '37': [27.6711, -8.1474], // Tindouf
  '38': [35.6072, 1.8108], // Tissemsilt
  '39': [33.3683, 6.8674], // El Oued
  '40': [35.4358, 7.1433], // Khenchela
  '41': [36.2864, 7.9511], // Souk Ahras
  '42': [36.5897, 2.4475], // Tipaza
  '43': [36.4503, 6.2644], // Mila
  '44': [36.2641, 1.9679], // Aïn Defla
  '45': [33.2667, -0.3167], // Naâma
  '46': [35.2975, -1.1404], // Aïn Témouchent
  '47': [32.4909, 3.6735], // Ghardaïa
  '48': [35.7373, 0.5560], // Relizane
  '49': [29.2639, 0.2309], // Timimoun
  '50': [21.3310, 0.9539], // Bordj Badji Mokhtar
  '51': [34.4333, 5.0667], // Ouled Djellal
  '52': [30.1333, -2.1667], // Beni Abbès
  '53': [27.1935, 2.4607], // In Salah
  '54': [19.5667, 5.7667], // In Guezzam
  '55': [33.1053, 6.0579], // Touggourt
  '56': [24.5542, 9.4844], // Djanet
  '57': [33.9506, 5.9242], // El M'Ghair
  '58': [30.5833, 2.8833], // El Meniaa
};

// Official indicative Algerian fuel prices (DZD / liter)
export const FUEL_PRICE_ESSENCE = 45.62;
export const FUEL_PRICE_DIESEL = 29.01;
// Indicative diaspora EUR conversion rate (clearly labeled as approximate)
export const INDICATIVE_EUR_RATE = 145;

export interface TripEstimate {
  distanceKm: number;
  durationHours: number;
  durationMins: number;
  fuelEssenceDzd: number;
  fuelDieselDzd: number;
}

export function estimateTripBetweenWilayas(
  fromCode: string,
  toCode: string,
  consumptionPer100Km = 7.2,
): TripEstimate | null {
  const from = WILAYA_COORDS[fromCode];
  const to = WILAYA_COORDS[toCode];
  if (!from || !to) return null;
  if (fromCode === toCode) {
    return { distanceKm: 15, durationHours: 0, durationMins: 25, fuelEssenceDzd: 50, fuelDieselDzd: 35 };
  }

  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(to[0] - from[0]);
  const dLon = toRad(to[1] - from[1]);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(from[0])) * Math.cos(toRad(to[0])) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightKm = R * c;
  const roadKm = Math.round(straightKm * 1.28);
  const avgSpeedKmh = roadKm > 400 ? 82 : 68;
  const totalMins = Math.round((roadKm / avgSpeedKmh) * 60);
  const liters = (roadKm / 100) * consumptionPer100Km;

  return {
    distanceKm: roadKm,
    durationHours: Math.floor(totalMins / 60),
    durationMins: totalMins % 60,
    fuelEssenceDzd: Math.round((liters * FUEL_PRICE_ESSENCE) / 10) * 10,
    fuelDieselDzd: Math.round((liters * FUEL_PRICE_DIESEL) / 10) * 10,
  };
}

export function formatEuroApprox(dzd: number): string {
  const eur = Math.max(1, Math.round(dzd / INDICATIVE_EUR_RATE));
  return `≈ ${eur} €`;
}
