export interface Airport {
  code: string;
  city: string;
  country: string;
  name: string;
  latitude: number;
  longitude: number;
}

export const airports: Airport[] = [
  {
    code: 'SZX',
    city: 'Shenzhen',
    country: 'China',
    name: "Shenzhen Bao'an International",
    latitude: 22.6393,
    longitude: 113.8107,
  },
  {
    code: 'CAN',
    city: 'Guangzhou',
    country: 'China',
    name: 'Guangzhou Baiyun International',
    latitude: 23.3924,
    longitude: 113.2988,
  },
  {
    code: 'HKG',
    city: 'Hong Kong',
    country: 'China',
    name: 'Hong Kong International',
    latitude: 22.308,
    longitude: 113.9185,
  },
  {
    code: 'PEK',
    city: 'Beijing',
    country: 'China',
    name: 'Beijing Capital International',
    latitude: 40.0799,
    longitude: 116.6031,
  },
  {
    code: 'PVG',
    city: 'Shanghai',
    country: 'China',
    name: 'Shanghai Pudong International',
    latitude: 31.1443,
    longitude: 121.8083,
  },
  {
    code: 'NRT',
    city: 'Tokyo',
    country: 'Japan',
    name: 'Narita International',
    latitude: 35.772,
    longitude: 140.3929,
  },
  {
    code: 'HND',
    city: 'Tokyo',
    country: 'Japan',
    name: 'Tokyo Haneda International',
    latitude: 35.5494,
    longitude: 139.7798,
  },
  {
    code: 'SIN',
    city: 'Singapore',
    country: 'Singapore',
    name: 'Singapore Changi',
    latitude: 1.3644,
    longitude: 103.9915,
  },
  {
    code: 'BKK',
    city: 'Bangkok',
    country: 'Thailand',
    name: 'Suvarnabhumi International',
    latitude: 13.69,
    longitude: 100.7501,
  },
  {
    code: 'ICN',
    city: 'Seoul',
    country: 'South Korea',
    name: 'Incheon International',
    latitude: 37.4602,
    longitude: 126.4407,
  },
];

export function airportLabel(airport: Airport): string {
  return `${airport.city} (${airport.code})`;
}

export function findAirport(code: string): Airport | undefined {
  return airports.find(a => a.code.toUpperCase() === code.toUpperCase());
}

/**
 * Calculates great-circle distance between two points in kilometers using Haversine formula
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth's radius in km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export interface NearestAirportResult {
  airport: Airport;
  distanceKm: number;
}

/**
 * Finds the nearest airport to the given coordinates
 */
export function findNearestAirport(
  latitude: number,
  longitude: number,
  airportList: Airport[] = airports,
): NearestAirportResult | null {
  if (!airportList || airportList.length === 0) {
    return null;
  }

  let nearest = airportList[0];
  let minDistance = calculateDistanceKm(
    latitude,
    longitude,
    nearest.latitude,
    nearest.longitude,
  );

  for (let i = 1; i < airportList.length; i++) {
    const candidate = airportList[i];
    const distance = calculateDistanceKm(
      latitude,
      longitude,
      candidate.latitude,
      candidate.longitude,
    );
    if (distance < minDistance) {
      minDistance = distance;
      nearest = candidate;
    }
  }

  return { airport: nearest, distanceKm: minDistance };
}
