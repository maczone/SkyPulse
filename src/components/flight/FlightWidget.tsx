'use client';

import React, { useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';
import type { FlightInfo } from '@/types/flight';
import { statusLabels, statusDotColors, getAirlineBrand } from '@/types/flight';
import { FlightProgress } from './FlightProgress';
import { FlightShareButton } from './FlightShareButton';
import AirlineLogo from './AirlineLogo';

interface FlightWidgetProps {
  flight: FlightInfo;
  onExpand?: () => void;
  onRemove?: () => void;
  isCompact?: boolean;
}

// ─── Time External Store (useSyncExternalStore) ─────────────────────────────
let _cachedTimeISO = '';

function subscribeToTime(cb: () => void) {
  // Defer the initial callback to avoid triggering re-render during hydration
  const id = setInterval(cb, 1000);
  const raf = requestAnimationFrame(() => {
    requestAnimationFrame(cb);
  });
  return () => {
    clearInterval(id);
    cancelAnimationFrame(raf);
  };
}

function getTimeSnapshot(): string {
  const iso = new Date().toISOString();
  if (iso !== _cachedTimeISO) _cachedTimeISO = iso;
  return _cachedTimeISO;
}

const SERVER_TIME_SNAPSHOT = '';

export function FlightWidget({ flight, onExpand, onRemove, isCompact = false }: FlightWidgetProps) {
  const brand = getAirlineBrand(flight.airlineCode);
  const countryFlags: Record<string, string> = { CN: '🇨🇳', HK: '🇭🇰', SG: '🇸🇬', TH: '🇹🇭', JP: '🇯🇵', KR: '🇰🇷', US: '🇺🇸' };
  const timeISO = useSyncExternalStore(subscribeToTime, getTimeSnapshot, () => SERVER_TIME_SNAPSHOT);
  const currentTime = timeISO ? new Date(timeISO) : null;

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '--:--';
    try {
      return new Date(dateStr).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '--:--';
    }
  };

  const statusLabel = statusLabels[flight.status] || '未知';
  const dotColor = statusDotColors[flight.status] || statusDotColors.unknown;
  const isInFlight = flight.status === 'in_flight' || flight.status === 'departed';
  const isComplete = flight.status === 'arrived' || flight.status === 'landed';

  // Calculate time remaining
  const getTimeRemaining = () => {
    if (!currentTime || isComplete || !flight.scheduledArrival) return null;
    try {
      const arrTime = new Date(flight.scheduledArrival).getTime();
      const diff = arrTime - currentTime.getTime();
      if (diff <= 0) return null;
      const hours = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      return `${hours}h ${mins}m`;
    } catch {
      return null;
    }
  };

  const timeRemaining = getTimeRemaining();

  // Background gradient based on status
  const bgGradient = {
    scheduled: 'from-blue-500/5 via-transparent to-blue-500/5',
    boarding: 'from-cyan-500/5 via-transparent to-cyan-500/5',
    departed: 'from-sky-500/5 via-transparent to-sky-500/5',
    in_flight: 'from-teal-500/8 via-transparent to-teal-500/8',
    arrived: 'from-green-500/5 via-transparent to-green-500/5',
    landed: 'from-emerald-500/5 via-transparent to-emerald-500/5',
    delayed: 'from-orange-500/5 via-transparent to-orange-500/5',
    cancelled: 'from-red-500/5 via-transparent to-red-500/5',
    diverted: 'from-amber-500/5 via-transparent to-amber-500/5',
    unknown: 'from-gray-500/5 via-transparent to-gray-500/5',
  }[flight.status];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      className={`group/flight relative overflow-hidden rounded-2xl border border-border/40 bg-gradient-to-br ${bgGradient} backdrop-blur-xl shadow-lg`}
      onClick={onExpand}
    >
      {/* Subtle animated background for in-flight */}
      {isInFlight && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-primary/3 via-transparent to-primary/3"
          animate={{
            backgroundPosition: ['0% 0%', '100% 0%', '0% 0%'],
          }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        />
      )}

      <div className="relative p-4">
        {/* Share button overlay */}
        <div className="absolute top-2.5 right-2.5 opacity-0 group-hover/flight:opacity-100 transition-opacity z-10" onClick={(e) => e.stopPropagation()}>
          <FlightShareButton flight={flight} />
        </div>

        {/* Widget Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <AirlineLogo code={flight.airlineCode} size="sm" />
            <div>
              <div className="text-sm font-semibold">{flight.flightNumber}</div>
              <span className="text-[10px] text-muted-foreground">{brand ? `${countryFlags[brand.country] || ''} ${flight.airline}` : flight.airline}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <div className={`h-2 w-2 rounded-full ${dotColor} ${isInFlight ? 'animate-pulse' : ''}`} />
            <span className="text-[11px] font-medium text-muted-foreground">{statusLabel}</span>
          </div>
        </div>

        {/* Main Route */}
        <div className="flex items-center justify-between mb-2">
          <div className="text-center">
            <div className="text-xl font-bold tracking-tight">{flight.departure.code}</div>
            <div className="text-[10px] text-muted-foreground">{flight.departure.city}</div>
          </div>
          <div className="flex-1 mx-3">
            <FlightProgress status={flight.status} progress={flight.progress} />
          </div>
          <div className="text-center">
            <div className="text-xl font-bold tracking-tight">{flight.arrival.code}</div>
            <div className="text-[10px] text-muted-foreground">{flight.arrival.city}</div>
          </div>
        </div>

        {/* Time Info */}
        <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2 pt-2 border-t border-border/20">
          <span>起飞 {formatTime(flight.scheduledDeparture)}</span>
          <span>到达 {formatTime(flight.scheduledArrival)}</span>
          {timeRemaining && (
            <span className="text-primary font-medium">剩余 {timeRemaining}</span>
          )}
          {!timeRemaining && isComplete && (
            <span className="text-green-500 font-medium">已到达</span>
          )}
        </div>

        {/* Current Time */}
        <div className="text-center mt-2">
          <span className="text-[10px] text-muted-foreground/60 font-mono">
            {currentTime ? currentTime.toLocaleTimeString('zh-CN') : '--:--:--'}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
