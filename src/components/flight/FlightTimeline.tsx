'use client';

import React, { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, Plane, AlertTriangle, CheckCircle2,
  ArrowUpCircle, ArrowDownCircle, XCircle, RotateCcw,
  Trash2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { statusLabels } from '@/types/flight';
import type { FlightStatus } from '@/types/flight';

// ─── Types ───────────────────────────────────────────────────────────────────

export type EventType =
  | 'searched'
  | 'refreshed'
  | 'status_change'
  | 'delayed'
  | 'cancelled'
  | 'arrived';

export interface TimelineEvent {
  id: string;
  type: EventType;
  flightNumber: string;
  description: string;
  timestamp: number;
  details?: Record<string, string>;
}

const MAX_EVENTS = 50;

// ─── Event Emitter (cross-component communication) ──────────────────────────

type Listener = () => void;

class TimelineEmitter {
  private events: TimelineEvent[] = Object.freeze([] as TimelineEvent[]);
  private listeners: Set<Listener> = new Set();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  getSnapshot(): TimelineEvent[] {
    return this.events;
  }

  addEvent(event: Omit<TimelineEvent, 'id' | 'timestamp'>): void {
    const newEvent: TimelineEvent = {
      ...event,
      id: `${event.type}-${event.flightNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
    };
    this.events = [newEvent, ...this.events].slice(0, MAX_EVENTS);
    this.emit();
  }

  addSearchedEvent(flightNumber: string): void {
    this.addEvent({
      type: 'searched',
      flightNumber,
      description: `查询了 ${flightNumber}`,
    });
  }

  addRefreshedEvent(flightNumber: string): void {
    this.addEvent({
      type: 'refreshed',
      flightNumber,
      description: `刷新了 ${flightNumber} 状态`,
    });
  }

  addStatusChangeEvent(flightNumber: string, oldStatus: FlightStatus, newStatus: FlightStatus): void {
    const oldLabel = statusLabels[oldStatus] ?? oldStatus;
    const newLabel = statusLabels[newStatus] ?? newStatus;
    this.addEvent({
      type: 'status_change',
      flightNumber,
      description: `${flightNumber} 状态变更: ${oldLabel} → ${newLabel}`,
      details: { oldStatus, newStatus },
    });
  }

  addDelayedEvent(flightNumber: string, delayMinutes?: number): void {
    const delayStr = delayMinutes ? ` (${delayMinutes}分钟)` : '';
    this.addEvent({
      type: 'delayed',
      flightNumber,
      description: `${flightNumber} 发生延误${delayStr}`,
      details: delayMinutes ? { delayMinutes: String(delayMinutes) } : undefined,
    });
  }

  addCancelledEvent(flightNumber: string): void {
    this.addEvent({
      type: 'cancelled',
      flightNumber,
      description: `${flightNumber} 已取消`,
    });
  }

  addArrivedEvent(flightNumber: string): void {
    this.addEvent({
      type: 'arrived',
      flightNumber,
      description: `${flightNumber} 已到达`,
    });
  }

  clear(): void {
    this.events = [];
    this.emit();
  }
}

// Singleton instance
export const timelineEmitter = new TimelineEmitter();

// Cached server snapshot to avoid infinite loop in useSyncExternalStore
const SERVER_SNAPSHOT: TimelineEvent[] = [];
Object.freeze(SERVER_SNAPSHOT);

// Module-level stable callbacks for useSyncExternalStore
const subscribeTimeline = (cb: Listener) => timelineEmitter.subscribe(cb);
const getTimelineSnapshot = () => timelineEmitter.getSnapshot();
const getTimelineServerSnapshot = () => SERVER_SNAPSHOT;

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useFlightTimeline() {
  const events = useSyncExternalStore(
    subscribeTimeline,
    getTimelineSnapshot,
    getTimelineServerSnapshot
  );

  const addSearched = useCallback((flightNumber: string) => {
    timelineEmitter.addSearchedEvent(flightNumber);
  }, []);

  const addRefreshed = useCallback((flightNumber: string) => {
    timelineEmitter.addRefreshedEvent(flightNumber);
  }, []);

  const addStatusChange = useCallback((flightNumber: string, oldStatus: FlightStatus, newStatus: FlightStatus) => {
    timelineEmitter.addStatusChangeEvent(flightNumber, oldStatus, newStatus);
  }, []);

  const addDelayed = useCallback((flightNumber: string, delayMinutes?: number) => {
    timelineEmitter.addDelayedEvent(flightNumber, delayMinutes);
  }, []);

  const addCancelled = useCallback((flightNumber: string) => {
    timelineEmitter.addCancelledEvent(flightNumber);
  }, []);

  const addArrived = useCallback((flightNumber: string) => {
    timelineEmitter.addArrivedEvent(flightNumber);
  }, []);

  const clear = useCallback(() => {
    timelineEmitter.clear();
  }, []);

  return {
    events,
    addSearched,
    addRefreshed,
    addStatusChange,
    addDelayed,
    addCancelled,
    addArrived,
    clear,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (seconds < 10) return '刚刚';
  if (seconds < 60) return `${seconds}秒前`;
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  return new Date(timestamp).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function getEventConfig(type: EventType) {
  switch (type) {
    case 'searched':
      return {
        icon: Plane,
        color: 'text-primary',
        dotColor: 'bg-primary',
        badgeVariant: 'default' as const,
      };
    case 'refreshed':
      return {
        icon: RotateCcw,
        color: 'text-muted-foreground',
        dotColor: 'bg-muted-foreground',
        badgeVariant: 'secondary' as const,
      };
    case 'status_change':
      return {
        icon: ArrowUpCircle,
        color: 'text-teal-500',
        dotColor: 'bg-teal-500',
        badgeVariant: 'outline' as const,
      };
    case 'delayed':
      return {
        icon: AlertTriangle,
        color: 'text-orange-500',
        dotColor: 'bg-orange-500',
        badgeVariant: 'outline' as const,
      };
    case 'cancelled':
      return {
        icon: XCircle,
        color: 'text-red-500',
        dotColor: 'bg-red-500',
        badgeVariant: 'destructive' as const,
      };
    case 'arrived':
      return {
        icon: CheckCircle2,
        color: 'text-green-500',
        dotColor: 'bg-green-500',
        badgeVariant: 'outline' as const,
      };
    default:
      return {
        icon: Clock,
        color: 'text-muted-foreground',
        dotColor: 'bg-muted-foreground',
        badgeVariant: 'secondary' as const,
      };
  }
}

// ─── Timeline Entry ──────────────────────────────────────────────────────────

function TimelineEntry({ event, isLatest }: { event: TimelineEvent; isLatest: boolean }) {
  const config = getEventConfig(event.type);
  const Icon = config.icon;

  return (
    <motion.div
      layout
      initial={isLatest ? { opacity: 0, x: -12, scale: 0.95 } : false}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 12, scale: 0.95, transition: { duration: 0.15 } }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="relative flex gap-3 group"
    >
      {/* Timeline line & dot */}
      <div className="flex flex-col items-center shrink-0 w-5 pt-1">
        <div className={`h-2.5 w-2.5 rounded-full ${config.dotColor} ring-2 ring-background z-10 shrink-0 transition-transform group-hover:scale-125`} />
        {isLatest && (
          <motion.div
            className="w-px flex-1 bg-border/40 mt-1"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.3, delay: 0.15 }}
            style={{ transformOrigin: 'top' }}
          />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 pb-3">
        <div className="flex items-start gap-2">
          <Icon className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${config.color}`} />
          <div className="flex-1 min-w-0">
            <p className="text-xs leading-relaxed text-foreground/80 break-words">
              {event.description}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <Badge variant={config.badgeVariant} className="text-[10px] px-1.5 py-0 h-4 font-mono">
                {event.flightNumber}
              </Badge>
              <span className="text-[10px] text-muted-foreground/60 flex items-center gap-0.5">
                <Clock className="h-2.5 w-2.5" />
                {formatRelativeTime(event.timestamp)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Auto-scroll Refresher ───────────────────────────────────────────────────

function useAutoScroll(events: TimelineEvent[]) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(events.length);

  useEffect(() => {
    if (events.length > prevCountRef.current && containerRef.current) {
      // New events added — smooth scroll to top (newest is first)
      containerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    prevCountRef.current = events.length;
  }, [events.length]);

  return containerRef;
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function FlightTimeline() {
  const { events, clear } = useFlightTimeline();
  const containerRef = useAutoScroll(events);
  const hasEvents = events.length > 0;

  return (
    <Card className="border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/[0.03]">
      <CardContent className="pt-5 pb-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            <span className="text-sm font-medium">航班动态</span>
            {hasEvents && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                {events.length}
              </Badge>
            )}
          </div>
        </div>

        {/* Timeline content */}
        {hasEvents ? (
          <>
            <div
              ref={containerRef}
              className="max-h-80 overflow-y-auto pr-1 custom-scrollbar"
            >
              <AnimatePresence initial={false}>
                {events.map((event, index) => (
                  <TimelineEntry
                    key={event.id}
                    event={event}
                    isLatest={index === 0}
                  />
                ))}
              </AnimatePresence>
            </div>

            {/* Clear button */}
            <div className="mt-3 pt-2 border-t border-border/30">
              <Button
                variant="ghost"
                size="sm"
                className="w-full h-7 text-[11px] text-muted-foreground hover:text-destructive"
                onClick={clear}
              >
                <Trash2 className="h-3 w-3 mr-1" />
                清除记录
              </Button>
            </div>
          </>
        ) : (
          /* Empty state */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="flex flex-col items-center justify-center py-8 text-center"
          >
            <div className="relative">
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ArrowDownCircle className="h-10 w-10 text-muted-foreground/15" />
              </motion.div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground/40">
              暂无航班动态记录
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground/25">
              搜索或刷新航班后将在此显示
            </p>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}
