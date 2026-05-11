'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3, TrendingUp, AlertTriangle, Clock, CheckCircle2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { type FlightInfo, type FlightStatus, statusLabels } from '@/types/flight';

// ─── Types ───────────────────────────────────────────────────────────────────

interface FlightStatisticsProps {
  flights: FlightInfo[];
}

// ─── Status bar color map (solid bg colors for the stacked bar) ─────────────

const STATUS_BAR_COLORS: Record<FlightStatus, string> = {
  scheduled: 'bg-blue-500',
  boarding: 'bg-cyan-500',
  departed: 'bg-sky-500',
  in_flight: 'bg-teal-500',
  arrived: 'bg-green-500',
  landed: 'bg-emerald-500',
  delayed: 'bg-orange-500',
  cancelled: 'bg-red-500',
  diverted: 'bg-amber-500',
  unknown: 'bg-gray-400',
};

// ─── Animated counter hook ──────────────────────────────────────────────────

function useAnimatedValue(target: number, duration = 600): number {
  const [value, setValue] = useState(0);
  const prevTarget = useRef(target);

  useEffect(() => {
    // Only animate when target actually changes
    if (prevTarget.current === target) return;
    prevTarget.current = target;

    const start = value;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(start + (target - start) * eased));
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  }, [target, duration]);

  return value;
}

// ─── Animated number display ────────────────────────────────────────────────

function AnimatedNumber({ value, decimals = 0, suffix = '' }: {
  value: number;
  decimals?: number;
  suffix?: string;
}) {
  const animated = useAnimatedValue(value);

  if (isNaN(value) || value === null) {
    return <span>--</span>;
  }

  const formatted = decimals > 0
    ? animated.toFixed(decimals)
    : String(animated);

  return <span>{formatted}{suffix}</span>;
}

// ─── Status Distribution Bar ────────────────────────────────────────────────

function StatusDistributionBar({ flights }: { flights: FlightInfo[] }) {
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    flights.forEach((f) => {
      const s = f.status;
      counts[s] = (counts[s] || 0) + 1;
    });
    return Object.entries(counts).sort(([, a], [, b]) => b - a) as [FlightStatus, number][];
  }, [flights]);

  const total = flights.length;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs font-medium">状态分布</span>
      </div>

      {/* Stacked bar */}
      <div className="flex h-3 rounded-full overflow-hidden bg-muted/50">
        {statusCounts.map(([status, count]) => {
          const pct = (count / total) * 100;
          return (
            <motion.div
              key={status}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
              className={`${STATUS_BAR_COLORS[status]} relative group/bar-segment`}
              title={`${statusLabels[status]}: ${count} (${pct.toFixed(1)}%)`}
            >
              {pct > 5 && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[8px] font-bold text-white drop-shadow-sm whitespace-nowrap">
                    {pct.toFixed(0)}%
                  </span>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Legend row */}
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {statusCounts.map(([status, count]) => (
          <div key={status} className="flex items-center gap-1">
            <div className={`h-2 w-2 rounded-full ${STATUS_BAR_COLORS[status]}`} />
            <span className="text-[10px] text-muted-foreground">
              {statusLabels[status]} {count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Metric Card ────────────────────────────────────────────────────────────

function MetricCard({
  icon: Icon,
  label,
  value,
  suffix = '',
  decimals = 0,
  colorClass = 'text-foreground',
  borderClass = 'border-t-primary/50',
  delay = 0,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  suffix?: string;
  decimals?: number;
  colorClass?: string;
  borderClass?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className="text-center p-3 rounded-xl bg-muted/40 border border-border/20 border-t-2 transition-all duration-200 hover:scale-[1.04] hover:shadow-md cursor-default"
      style={{ borderTopColor: 'var(--metric-border-color, var(--primary))' }}
    >
      <div className={`text-xl font-bold ${colorClass}`}>
        {isNaN(value) || value === null ? (
          <span>--</span>
        ) : (
          <AnimatedNumber value={value} decimals={decimals} suffix={suffix} />
        )}
      </div>
      <div className="flex items-center justify-center gap-1 mt-0.5">
        <Icon className="h-3 w-3 text-muted-foreground/60" />
        <span className="text-[10px] text-muted-foreground">{label}</span>
      </div>
    </motion.div>
  );
}

// ─── Mini status bar for airline breakdown ──────────────────────────────────

function MiniStatusBar({ flights }: { flights: FlightInfo[] }) {
  const statusCounts = useMemo(() => {
    const counts: Partial<Record<FlightStatus, number>> = {};
    flights.forEach((f) => {
      counts[f.status] = (counts[f.status] || 0) + 1;
    });
    return counts;
  }, [flights]);

  const total = flights.length;

  return (
    <div className="flex h-1.5 rounded-full overflow-hidden bg-muted/50">
      {(Object.entries(statusCounts) as [FlightStatus, number][])
        .sort(([, a], [, b]) => b - a)
        .map(([status, count]) => (
          <motion.div
            key={status}
            initial={{ width: 0 }}
            animate={{ width: `${(count / total) * 100}%` }}
            transition={{ duration: 0.5, ease: 'easeOut', delay: 0.2 }}
            className={STATUS_BAR_COLORS[status]}
          />
        ))}
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export function FlightStatistics({ flights }: FlightStatisticsProps) {
  // ── Computed metrics ──
  const metrics = useMemo(() => {
    if (flights.length === 0) {
      return { onTimeRate: 0, avgDelay: null, inFlightCount: 0, exceptionRate: 0 };
    }

    const total = flights.length;

    // Flights that are "completed" (arrived, landed, diverted) — have an outcome
    const completed = flights.filter(
      (f) => f.status === 'arrived' || f.status === 'landed' || f.status === 'diverted' || f.status === 'delayed' || f.status === 'cancelled'
    );

    // On-time: among completed flights, those that were NOT delayed or cancelled
    const onTime = completed.filter(
      (f) => f.status !== 'delayed' && f.status !== 'cancelled'
    );
    const onTimeRate = completed.length > 0
      ? Math.round((onTime.length / completed.length) * 100)
      : 0;

    // Average delay of delayed flights
    const delayedFlights = flights.filter((f) => f.status === 'delayed' && f.delayMinutes != null && f.delayMinutes > 0);
    const avgDelay = delayedFlights.length > 0
      ? delayedFlights.reduce((sum, f) => sum + (f.delayMinutes ?? 0), 0) / delayedFlights.length
      : null;

    // In-flight count (departed + in_flight)
    const inFlightCount = flights.filter(
      (f) => f.status === 'in_flight' || f.status === 'departed'
    ).length;

    // Exception rate: delayed + cancelled / total
    const exceptionCount = flights.filter(
      (f) => f.status === 'delayed' || f.status === 'cancelled'
    ).length;
    const exceptionRate = Math.round((exceptionCount / total) * 100);

    return { onTimeRate, avgDelay, inFlightCount, exceptionRate };
  }, [flights]);

  // ── Airline breakdown (top 3) ──
  const airlineBreakdown = useMemo(() => {
    const map: Record<string, FlightInfo[]> = {};
    flights.forEach((f) => {
      const key = f.airlineCode;
      if (!map[key]) map[key] = [];
      map[key].push(f);
    });
    return Object.entries(map)
      .sort(([, a], [, b]) => b.length - a.length)
      .slice(0, 3)
      .map(([code, airlineFlights]) => ({
        code,
        name: airlineFlights[0].airline,
        count: airlineFlights.length,
        flights: airlineFlights,
      }));
  }, [flights]);

  return (
    <Card className="border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/[0.03]">
      <CardContent className="pt-5 pb-5">
        {/* Header */}
        <div className="flex items-center gap-2 mb-4">
          <div className="h-2 w-2 rounded-full bg-chart-1 animate-pulse" />
          <span className="text-sm font-medium">航班统计</span>
          <span className="text-[10px] text-muted-foreground/50 ml-auto">
            {flights.length} 个航班
          </span>
        </div>

        {/* Status Distribution Bar */}
        <StatusDistributionBar flights={flights} />

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <MetricCard
            icon={CheckCircle2}
            label="准点率"
            value={metrics.onTimeRate}
            suffix="%"
            colorClass="text-green-600 dark:text-green-400"
            delay={0.05}
          />
          <MetricCard
            icon={Clock}
            label="平均延误"
            value={metrics.avgDelay ?? NaN}
            suffix="min"
            decimals={0}
            colorClass="text-orange-600 dark:text-orange-400"
            delay={0.1}
          />
          <MetricCard
            icon={TrendingUp}
            label="飞行中"
            value={metrics.inFlightCount}
            colorClass="text-teal-600 dark:text-teal-400"
            delay={0.15}
          />
          <MetricCard
            icon={AlertTriangle}
            label="异常率"
            value={metrics.exceptionRate}
            suffix="%"
            colorClass="text-red-600 dark:text-red-400"
            delay={0.2}
          />
        </div>

        {/* Airline Breakdown */}
        {airlineBreakdown.length > 0 && (
          <div className="mt-4 pt-3 border-t border-border/30">
            <div className="flex items-center gap-1.5 mb-2.5">
              <BarChart3 className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs font-medium">航司分布</span>
            </div>
            <div className="space-y-2.5">
              {airlineBreakdown.map((airline, i) => (
                <motion.div
                  key={airline.code}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.25 + i * 0.08 }}
                  className="space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold text-foreground/80 bg-muted/60 px-1.5 py-0.5 rounded font-mono">
                        {airline.code}
                      </span>
                      <span className="text-[10px] text-muted-foreground truncate max-w-[100px]">
                        {airline.name}
                      </span>
                    </div>
                    <span className="text-[10px] font-medium text-muted-foreground">
                      {airline.count} 班
                    </span>
                  </div>
                  <MiniStatusBar flights={airline.flights} />
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
