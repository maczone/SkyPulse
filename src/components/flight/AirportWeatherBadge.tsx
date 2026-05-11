'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wind } from 'lucide-react';

interface WeatherInfo {
  temp: number;
  condition: string;
  wind?: string;
  icon: string;
}

interface AirportWeatherBadgeProps {
  airportCode: string;
  airportCity: string;
  compact?: boolean;
}

export function AirportWeatherBadge({ airportCode, airportCity, compact = false }: AirportWeatherBadgeProps) {
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchWeather() {
      setLoading(true);
      setError(false);
      try {
        const res = await fetch(`/api/flights/weather?code=${encodeURIComponent(airportCode)}`);
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        if (!cancelled) {
          if (data.success && data.weather) {
            setWeather(data.weather);
          } else {
            setError(true);
          }
        }
      } catch {
        if (!cancelled) {
          setError(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchWeather();

    return () => {
      cancelled = true;
    };
  }, [airportCode]);

  // Loading skeleton
  if (loading) {
    if (compact) {
      return (
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted/30 text-xs text-muted-foreground"
        >
          <span className="h-3.5 w-3.5 rounded-full bg-muted/60 animate-pulse" />
          <span className="text-[10px]">...</span>
        </motion.span>
      );
    }
    return (
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-lg bg-muted/30 p-3 min-w-[140px]"
      >
        <div className="flex items-center gap-2 mb-1">
          <span className="h-5 w-5 rounded-full bg-muted/60 animate-pulse" />
          <span className="h-4 w-16 rounded bg-muted/60 animate-pulse" />
        </div>
        <div className="h-3 w-12 rounded bg-muted/40 animate-pulse" />
      </motion.div>
    );
  }

  // Error or no data - show nothing gracefully
  if (error || !weather) return null;

  // Compact mode - pill badge
  if (compact) {
    return (
      <AnimatePresence>
        <motion.span
          key={airportCode}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-muted/30 text-xs text-foreground border border-border/20"
          title={`${airportCity} ${airportCode} · ${weather.condition} ${weather.temp}°C${weather.wind ? ` · ${weather.wind}` : ''}`}
        >
          <span className="text-sm leading-none">{weather.icon}</span>
          <span className="font-medium tabular-nums">{`${weather.temp}°C`}</span>
        </motion.span>
      </AnimatePresence>
    );
  }

  // Full mode - card
  return (
    <AnimatePresence>
      <motion.div
        key={airportCode}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 6 }}
        transition={{ type: 'spring', stiffness: 350, damping: 28 }}
        className="rounded-lg bg-muted/30 p-3 border border-border/20 min-w-[150px]"
      >
        <div className="flex items-center gap-2 mb-1.5">
          <motion.span
            className="text-2xl leading-none"
            initial={{ scale: 0 }}
            animate={{ scale: 1, rotate: [0, -10, 10, -5, 5, 0] }}
            transition={{ scale: { delay: 0.15, type: 'spring', stiffness: 400 }, rotate: { delay: 0.4, duration: 0.5 } }}
          >
            {weather.icon}
          </motion.span>
          <div>
            <div className="text-lg font-bold tabular-nums leading-tight">{`${weather.temp}°C`}</div>
            <div className="text-[10px] text-muted-foreground leading-tight">{airportCity}</div>
          </div>
        </div>

        <div className="text-xs text-muted-foreground mb-1.5">{weather.condition}</div>

        {weather.wind && (
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground/70">
            <Wind className="h-3 w-3" />
            <span>{weather.wind}</span>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
