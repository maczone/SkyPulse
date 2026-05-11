'use client';

import { type LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import {
  Clock,
  DoorOpen,
  PlaneTakeoff,
  Plane,
  PlaneLanding,
  AlertTriangle,
  XCircle,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';
import {
  type FlightStatus,
  statusLabels,
  statusColors,
  statusDotColors,
} from '@/types/flight';
import { cn } from '@/lib/utils';

// ─── Icon mapping per status ────────────────────────────────────────────────
const statusIcons: Record<FlightStatus, LucideIcon> = {
  scheduled: Clock,
  boarding: DoorOpen,
  departed: PlaneTakeoff,
  in_flight: Plane,
  arrived: PlaneLanding,
  landed: PlaneLanding,
  delayed: AlertTriangle,
  cancelled: XCircle,
  diverted: RotateCcw,
  unknown: HelpCircle,
};

// ─── Size configs ───────────────────────────────────────────────────────────
const sizeConfig = {
  sm: {
    wrapper: 'h-5 px-1.5',
    text: 'text-[10px]',
    dot: 'w-1.5 h-1.5',
    icon: 'w-3 h-3',
    gap: 'gap-1',
  },
  md: {
    wrapper: 'h-6 px-2',
    text: 'text-xs',
    dot: 'w-2 h-2',
    icon: 'w-3.5 h-3.5',
    gap: 'gap-1.5',
  },
  lg: {
    wrapper: 'h-7 px-2.5',
    text: 'text-sm',
    dot: 'w-2.5 h-2.5',
    icon: 'w-4 h-4',
    gap: 'gap-2',
  },
} as const;

// ─── Statuses eligible for pulsing dot animation ────────────────────────────
const animatedStatuses: FlightStatus[] = ['in_flight', 'delayed', 'boarding'];

// ─── Component ──────────────────────────────────────────────────────────────

interface FlightStatusBadgeProps {
  status: FlightStatus;
  size?: 'sm' | 'md' | 'lg';
  showDot?: boolean;
  animated?: boolean;
  className?: string;
}

export default function FlightStatusBadge({
  status,
  size = 'md',
  showDot = true,
  animated = false,
  className,
}: FlightStatusBadgeProps) {
  const config = sizeConfig[size];
  const Icon = statusIcons[status];
  const shouldPulse = animated && animatedStatuses.includes(status);

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium whitespace-nowrap select-none',
        statusColors[status],
        config.wrapper,
        config.gap,
        className,
      )}
    >
      {/* Animated / static dot */}
      {showDot && (
        <span className="relative flex items-center justify-center">
          {shouldPulse && (
            <motion.span
              className={cn('absolute rounded-full', statusDotColors[status], config.dot)}
              animate={{ scale: [1, 1.8, 1], opacity: [0.6, 0, 0.6] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          <span
            className={cn(
              'relative rounded-full',
              statusDotColors[status],
              config.dot,
            )}
          />
        </span>
      )}

      {/* Status icon with entry animation */}
      <motion.span
        initial={{ opacity: 0, x: -4 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
      >
        <Icon className={config.icon} />
      </motion.span>

      {/* Status label */}
      <span className={config.text}>{statusLabels[status]}</span>
    </span>
  );
}
