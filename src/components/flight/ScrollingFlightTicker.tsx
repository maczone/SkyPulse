'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plane } from 'lucide-react';
import { type FlightInfo, statusLabels } from '@/types/flight';

interface ScrollingFlightTickerProps {
  flights: FlightInfo[];
  className?: string;
}

export function ScrollingFlightTicker({ flights, className }: ScrollingFlightTickerProps) {
  // Only show flights that are actively moving
  const activeFlights = useMemo(() => {
    return flights.filter(f =>
      f.status === 'in_flight' || f.status === 'departed' ||
      f.status === 'delayed' || f.status === 'boarding'
    ).slice(0, 10);
  }, [flights]);

  // No flights to show — render a static placeholder
  const items = useMemo(() => {
    if (activeFlights.length > 0) {
      // Duplicate for seamless loop
      return [...activeFlights, ...activeFlights];
    }
    return [];
  }, [activeFlights]);

  if (activeFlights.length === 0) return null;

  const getStatusColor = (flight: FlightInfo) => {
    switch (flight.status) {
      case 'in_flight': case 'departed': return 'text-teal-500';
      case 'delayed': return 'text-orange-500';
      case 'boarding': return 'text-cyan-500';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusDot = (flight: FlightInfo) => {
    switch (flight.status) {
      case 'in_flight': return 'bg-teal-500';
      case 'delayed': return 'bg-orange-500';
      case 'boarding': return 'bg-cyan-500';
      default: return 'bg-gray-400';
    }
  };

  return (
    <div className={`relative overflow-hidden ${className || ''}`}>
      {/* Fade edges */}
      <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-card/80 to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-card/80 to-transparent z-10 pointer-events-none" />

      {/* Scrolling content */}
      <div className="animate-marquee flex items-center whitespace-nowrap">
        {items.map((flight, i) => (
          <div
            key={`${flight.flightNumber}-${i}`}
            className="inline-flex items-center gap-2 mx-4 py-1"
          >
            {/* Flight number */}
            <span className="text-xs font-semibold text-foreground/70">{flight.flightNumber}</span>
            {/* Arrow */}
            <Plane className="h-3 w-3 text-muted-foreground/40 rotate-90" />
            {/* Route */}
            <span className="text-[10px] text-muted-foreground">
              {flight.departure.code}→{flight.arrival.code}
            </span>
            {/* Status */}
            <span className={`text-[10px] font-medium ${getStatusColor(flight)}`}>
              {statusLabels[flight.status]}
            </span>
            {/* Progress indicator */}
            {flight.progress > 0 && (
              <div className="flex items-center gap-1">
                <div className="h-1 w-8 rounded-full bg-muted/30 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary/60"
                    style={{ width: `${flight.progress}%` }}
                  />
                </div>
              </div>
            )}
            {/* Delay info */}
            {flight.status === 'delayed' && flight.delayMinutes && (
              <span className="text-[10px] text-orange-500">
                +{flight.delayMinutes}min
              </span>
            )}
            {/* Separator dot */}
            <div className={`h-1 w-1 rounded-full ${getStatusDot(flight)}/30`} />
          </div>
        ))}
      </div>
    </div>
  );
}
