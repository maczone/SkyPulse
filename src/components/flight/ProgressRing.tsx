'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface ProgressRingProps {
  progress: number; // 0-100
  size?: number;     // SVG size in px
  strokeWidth?: number;
  color?: string;
  bgColor?: string;
  showLabel?: boolean;
  label?: string;
  className?: string;
  animated?: boolean;
}

export function ProgressRing({
  progress,
  size = 48,
  strokeWidth = 4,
  color = 'oklch(0.55 0.15 165)',
  bgColor = 'oklch(0.5 0 0 / 10%)',
  showLabel = false,
  label,
  className,
  animated = true,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const normalizedProgress = Math.min(100, Math.max(0, progress));
  const offset = circumference - (normalizedProgress / 100) * circumference;

  return (
    <div className={`relative inline-flex items-center justify-center ${className || ''}`}>
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={bgColor}
          strokeWidth={strokeWidth}
        />
        {/* Progress ring */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={animated ? { strokeDashoffset: circumference } : undefined}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
      </svg>
      {/* Center label */}
      {(showLabel || label) && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-bold" style={{ color }}>
            {label || `${Math.round(normalizedProgress)}%`}
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Compact flight progress ring with status color theming
 */
interface FlightProgressRingProps {
  status: string;
  progress: number;
  size?: number;
  className?: string;
}

export function FlightProgressRing({ status, progress, size = 40, className }: FlightProgressRingProps) {
  const statusColorMap: Record<string, string> = {
    scheduled: 'oklch(0.55 0.15 260)',
    boarding: 'oklch(0.55 0.15 200)',
    departed: 'oklch(0.55 0.15 230)',
    in_flight: 'oklch(0.6 0.18 165)',
    arrived: 'oklch(0.6 0.2 145)',
    landed: 'oklch(0.6 0.18 155)',
    delayed: 'oklch(0.65 0.2 50)',
    cancelled: 'oklch(0.6 0.2 25)',
    diverted: 'oklch(0.65 0.18 85)',
    unknown: 'oklch(0.5 0 0)',
  };

  const color = statusColorMap[status] || statusColorMap.unknown;
  const isInFlight = status === 'in_flight' || status === 'departed';
  const isComplete = status === 'arrived' || status === 'landed';

  return (
    <div className={`relative inline-flex items-center justify-center ${className || ''}`}>
      <ProgressRing
        progress={isComplete ? 100 : progress}
        size={size}
        strokeWidth={3}
        color={color}
        animated
      />
      {/* Center plane icon */}
      <div className="absolute inset-0 flex items-center justify-center">
        {isInFlight ? (
          <motion.div
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <svg width={size * 0.35} height={size * 0.35} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: 'rotate(45deg)' }}>
              <path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
            </svg>
          </motion.div>
        ) : isComplete ? (
          <svg width={size * 0.3} height={size * 0.3} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        ) : (
          <svg width={size * 0.28} height={size * 0.28} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        )}
      </div>
    </div>
  );
}
