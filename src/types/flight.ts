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
