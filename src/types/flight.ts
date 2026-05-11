export interface FlightInfo {
  flightNumber: string;
  airline: string;
  airlineCode: string;
  departure: AirportInfo;
  arrival: AirportInfo;
  scheduledDeparture: string;
  scheduledArrival: string;
  estimatedDeparture?: string;
  estimatedArrival?: string;
  actualDeparture?: string;
  actualArrival?: string;
  status: FlightStatus;
  progress: number; // 0-100
  gate?: string;
  terminal?: string;
  aircraft?: string;
  duration?: string;
  date: string;
  isFavorite?: boolean;
  source?: 'realtime' | 'estimated';
  delayMinutes?: number;
  searchedAt?: number;
}

export interface AirportInfo {
  code: string;
  name: string;
  city: string;
}

export type FlightStatus =
  | 'scheduled'
  | 'boarding'
  | 'departed'
  | 'in_flight'
  | 'arrived'
  | 'landed'
  | 'delayed'
  | 'cancelled'
  | 'diverted'
  | 'unknown';

export interface FlightSearchResult {
  success: boolean;
  flight?: FlightInfo;
  error?: string;
}

export interface TrackedFlightData {
  id?: string;
  flightNumber: string;
  airline: string;
  departure: string;
  arrival: string;
  departureTime?: string;
  arrivalTime?: string;
  status: string;
  date: string;
  note?: string;
}

export const statusLabels: Record<FlightStatus, string> = {
  scheduled: '计划中',
  boarding: '登机中',
  departed: '已起飞',
  in_flight: '飞行中',
  arrived: '已到达',
  landed: '已降落',
  delayed: '延误',
  cancelled: '已取消',
  diverted: '备降',
  unknown: '未知',
};

export const statusColors: Record<FlightStatus, string> = {
  scheduled: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  boarding: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300',
  departed: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
  in_flight: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
  arrived: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  landed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  delayed: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  diverted: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  unknown: 'bg-gray-100 text-gray-700 dark:bg-gray-900/40 dark:text-gray-300',
};

export const statusDotColors: Record<FlightStatus, string> = {
  scheduled: 'bg-blue-500',
  boarding: 'bg-cyan-500',
  departed: 'bg-sky-500',
  in_flight: 'bg-teal-500',
  arrived: 'bg-green-500',
  landed: 'bg-emerald-500',
  delayed: 'bg-orange-500',
  cancelled: 'bg-red-500',
  diverted: 'bg-amber-500',
  unknown: 'bg-gray-500',
};

// Popular airlines for quick search
export const popularFlights = [
  { airline: '中国国航', code: 'CA', flight: 'CA1234', from: 'PEK', to: 'SHA' },
  { airline: '东方航空', code: 'MU', flight: 'MU5101', from: 'PVG', to: 'CAN' },
  { airline: '南方航空', code: 'CZ', flight: 'CZ3101', from: 'CAN', to: 'PEK' },
  { airline: '海南航空', code: 'HU', flight: 'HU7607', from: 'PEK', to: 'SZX' },
  { airline: '厦门航空', code: 'MF', flight: 'MF8111', from: 'XMN', to: 'PEK' },
  { airline: '深圳航空', code: 'ZH', flight: 'ZH9401', from: 'SZX', to: 'PEK' },
];

// ─── Airline Brand Colors ───────────────────────────────────────────────────

export interface AirlineBrand {
  code: string;
  name: string;
  color: string;       // Tailwind bg color class (e.g. "bg-red-600")
  textColor: string;   // Tailwind text color class (e.g. "text-white")
  gradient: {          // Gradient from → to for visual accents
    from: string;      // Tailwind from-* class
    to: string;        // Tailwind to-* class
  };
  country: string;     // ISO 3166-1 alpha-2 country code
}

export const airlineBrands: Record<string, AirlineBrand> = {
  // ── Chinese Mainland Airlines ────────────────────────────────────────────
  CA: {
    code: 'CA',
    name: '中国国航',
    color: 'bg-red-600',
    textColor: 'text-white',
    gradient: { from: 'from-red-500', to: 'to-red-700' },
    country: 'CN',
  },
  MU: {
    code: 'MU',
    name: '东方航空',
    color: 'bg-blue-600',
    textColor: 'text-white',
    gradient: { from: 'from-blue-500', to: 'to-blue-700' },
    country: 'CN',
  },
  CZ: {
    code: 'CZ',
    name: '南方航空',
    color: 'bg-teal-600',
    textColor: 'text-white',
    gradient: { from: 'from-teal-500', to: 'to-teal-700' },
    country: 'CN',
  },
  HU: {
    code: 'HU',
    name: '海南航空',
    color: 'bg-red-500',
    textColor: 'text-white',
    gradient: { from: 'from-orange-500', to: 'to-red-600' },
    country: 'CN',
  },
  '3U': {
    code: '3U',
    name: '四川航空',
    color: 'bg-red-600',
    textColor: 'text-white',
    gradient: { from: 'from-red-600', to: 'to-red-800' },
    country: 'CN',
  },
  MF: {
    code: 'MF',
    name: '厦门航空',
    color: 'bg-blue-600',
    textColor: 'text-white',
    gradient: { from: 'from-blue-600', to: 'to-sky-600' },
    country: 'CN',
  },
  ZH: {
    code: 'ZH',
    name: '深圳航空',
    color: 'bg-blue-500',
    textColor: 'text-white',
    gradient: { from: 'from-blue-500', to: 'to-blue-700' },
    country: 'CN',
  },
  FM: {
    code: 'FM',
    name: '上海航空',
    color: 'bg-blue-700',
    textColor: 'text-white',
    gradient: { from: 'from-violet-600', to: 'to-blue-700' },
    country: 'CN',
  },
  SC: {
    code: 'SC',
    name: '山东航空',
    color: 'bg-blue-500',
    textColor: 'text-white',
    gradient: { from: 'from-blue-500', to: 'to-blue-600' },
    country: 'CN',
  },
  GS: {
    code: 'GS',
    name: '天津航空',
    color: 'bg-teal-500',
    textColor: 'text-white',
    gradient: { from: 'from-teal-400', to: 'to-teal-600' },
    country: 'CN',
  },
  JD: {
    code: 'JD',
    name: '首都航空',
    color: 'bg-green-600',
    textColor: 'text-white',
    gradient: { from: 'from-green-500', to: 'to-green-700' },
    country: 'CN',
  },
  KN: {
    code: 'KN',
    name: '中国联航',
    color: 'bg-purple-600',
    textColor: 'text-white',
    gradient: { from: 'from-purple-500', to: 'to-purple-700' },
    country: 'CN',
  },
  '9C': {
    code: '9C',
    name: '春秋航空',
    color: 'bg-green-500',
    textColor: 'text-white',
    gradient: { from: 'from-green-500', to: 'to-emerald-600' },
    country: 'CN',
  },
  HO: {
    code: 'HO',
    name: '吉祥航空',
    color: 'bg-fuchsia-600',
    textColor: 'text-white',
    gradient: { from: 'from-fuchsia-500', to: 'to-fuchsia-700' },
    country: 'CN',
  },
  EU: {
    code: 'EU',
    name: '成都航空',
    color: 'bg-orange-500',
    textColor: 'text-white',
    gradient: { from: 'from-orange-400', to: 'to-orange-600' },
    country: 'CN',
  },
  TV: {
    code: 'TV',
    name: '西藏航空',
    color: 'bg-orange-600',
    textColor: 'text-white',
    gradient: { from: 'from-orange-500', to: 'to-amber-600' },
    country: 'CN',
  },
  G5: {
    code: 'G5',
    name: '华夏航空',
    color: 'bg-green-600',
    textColor: 'text-white',
    gradient: { from: 'from-green-600', to: 'to-teal-600' },
    country: 'CN',
  },

  // ── Hong Kong / Macau Airlines ───────────────────────────────────────────
  CX: {
    code: 'CX',
    name: '国泰航空',
    color: 'bg-green-600',
    textColor: 'text-white',
    gradient: { from: 'from-green-600', to: 'to-green-800' },
    country: 'HK',
  },
  HX: {
    code: 'HX',
    name: '香港航空',
    color: 'bg-yellow-500',
    textColor: 'text-gray-900',
    gradient: { from: 'from-yellow-400', to: 'to-yellow-600' },
    country: 'HK',
  },

  // ── Southeast Asian Airlines ─────────────────────────────────────────────
  SQ: {
    code: 'SQ',
    name: '新加坡航空',
    color: 'bg-blue-700',
    textColor: 'text-yellow-300',
    gradient: { from: 'from-blue-700', to: 'to-blue-900' },
    country: 'SG',
  },
  TG: {
    code: 'TG',
    name: '泰国航空',
    color: 'bg-purple-700',
    textColor: 'text-yellow-300',
    gradient: { from: 'from-purple-600', to: 'to-purple-800' },
    country: 'TH',
  },

  // ── East Asian Airlines ─────────────────────────────────────────────────
  NH: {
    code: 'NH',
    name: '全日空',
    color: 'bg-blue-500',
    textColor: 'text-white',
    gradient: { from: 'from-blue-500', to: 'to-blue-700' },
    country: 'JP',
  },
  JL: {
    code: 'JL',
    name: '日本航空',
    color: 'bg-red-600',
    textColor: 'text-white',
    gradient: { from: 'from-red-500', to: 'to-red-700' },
    country: 'JP',
  },
  KE: {
    code: 'KE',
    name: '大韩航空',
    color: 'bg-blue-600',
    textColor: 'text-white',
    gradient: { from: 'from-blue-600', to: 'to-blue-800' },
    country: 'KR',
  },
  OZ: {
    code: 'OZ',
    name: '韩亚航空',
    color: 'bg-red-500',
    textColor: 'text-white',
    gradient: { from: 'from-red-500', to: 'to-red-700' },
    country: 'KR',
  },

  // ── American Airlines ───────────────────────────────────────────────────
  UA: {
    code: 'UA',
    name: '美联航',
    color: 'bg-blue-600',
    textColor: 'text-white',
    gradient: { from: 'from-blue-600', to: 'to-blue-800' },
    country: 'US',
  },
  AA: {
    code: 'AA',
    name: '美国航空',
    color: 'bg-blue-700',
    textColor: 'text-white',
    gradient: { from: 'from-blue-700', to: 'to-red-600' },
    country: 'US',
  },
  DL: {
    code: 'DL',
    name: '达美航空',
    color: 'bg-red-600',
    textColor: 'text-white',
    gradient: { from: 'from-red-500', to: 'to-red-700' },
    country: 'US',
  },
};

/**
 * Look up an airline's brand information by its IATA code.
 * Returns undefined if the airline is not in the brand registry.
 */
export function getAirlineBrand(code: string): AirlineBrand | undefined {
  return airlineBrands[code.toUpperCase()];
}
