'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Plane } from 'lucide-react';
import type { FlightStatus } from '@/types/flight';

interface FlightProgressProps {
  status: FlightStatus;
  progress: number;
}

export function FlightProgress({ status, progress }: FlightProgressProps) {
  const isInFlight = status === 'in_flight' || status === 'departed';
  const isComplete = status === 'arrived' || status === 'landed';
  const isCancelled = status === 'cancelled';

  if (isCancelled) {
    return (
      <div className="flex items-center justify-center gap-1">
        <div className="h-[1px] flex-1 bg-muted/50" />
        <span className="text-xs text-red-500 font-medium">已取消</span>
        <div className="h-[1px] flex-1 bg-muted/50" />
      </div>
    );
  }

  return (
    <div className="relative w-full">
      {/* Background track */}
      <div className="relative h-6 flex items-center">
        {/* Dashed line */}
        <div className="absolute left-0 right-0 h-[2px] bg-muted/40" />

        {/* Progress fill */}
        <motion.div
          className="absolute left-0 h-[2px] bg-gradient-to-r from-primary/60 via-primary to-primary/60"
          initial={{ width: '0%' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1.5, ease: 'easeInOut' }}
        />

        {/* Departure dot */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 z-10">
          <div className={`h-2.5 w-2.5 rounded-full ${isComplete ? 'bg-green-500' : progress > 0 ? 'bg-primary' : 'bg-muted-foreground/50'} border-2 border-background`} />
        </div>

        {/* Plane icon (animated) */}
        {isInFlight && (
          <motion.div
            className="absolute top-1/2 -translate-y-1/2 z-20"
            initial={{ left: `${Math.max(progress, 5)}%` }}
            animate={{ left: `${progress}%` }}
            transition={{ duration: 2, ease: 'linear' }}
          >
            <div className="relative -translate-x-1/2">
              <Plane className="h-4 w-4 text-primary fill-primary/20 rotate-90" />
              <div className="absolute inset-0 bg-primary/20 blur-md rounded-full scale-150" />
            </div>
          </motion.div>
        )}

        {/* Arrival dot */}
        <div className="absolute right-0 top-1/2 -translate-y-1/2 z-10">
          <div className={`h-2.5 w-2.5 rounded-full ${isComplete ? 'bg-green-500' : 'bg-muted-foreground/30'} border-2 border-background`} />
        </div>

        {/* Trail dots for in-flight */}
        {isInFlight && (
          <div className="absolute inset-0 flex items-center">
            {[20, 40, 60, 80].map((pct) => (
              <div
                key={pct}
                className={`absolute h-1 w-1 rounded-full transition-opacity duration-500 ${
                  pct <= progress - 10 ? 'bg-primary/30' : 'bg-transparent'
                }`}
                style={{ left: `${pct}%` }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
